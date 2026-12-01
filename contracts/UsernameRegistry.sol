// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

/// @title UsernameRegistry
/// @notice An application-specific, on-chain username registry for this dApp's Sepolia
///         deployment. Lets a wallet register a short human-readable name (e.g. "alice") that
///         the frontend can resolve to an address before sending an ERC-20 transfer.
/// @dev This is NOT ENS: it performs no subdomain resolution, no reverse-registrar delegation,
///      and is scoped entirely to this contract's own storage. It is a minimal, self-contained
///      1:1 name <-> address mapping.
///
///      Design constraints:
///      - No owner, admin, allowlist, upgrade mechanism, or privileged function of any kind.
///        Every state-changing function is scoped to `msg.sender`; there is no way for one
///        wallet to register, change, or release another wallet's username.
///      - No ETH is accepted or held; no function is `payable`.
///      - Internal lookups key on `keccak256(bytes(username))` rather than the raw string, to
///        keep storage/comparison cheap; the normalized string itself is kept in a reverse
///        mapping for display and UI use.
///      - State-changing functions validate all inputs and revert with custom errors before
///        writing any storage (checks-effects-interactions), even though this contract makes no
///        external calls and so has no reentrancy surface.
///      - Read functions (`resolveUsername`, `getUsername`) never revert for a "not found"
///        case; they return the zero address / empty string sentinel instead, so the frontend
///        can treat "not registered" as a normal, cheap-to-check result rather than an error.
///
///      This contract is UNAUDITED and intended for Sepolia testnet use only as part of a
///      thesis project. Do not deploy to mainnet or use it to protect anything of value.
contract UsernameRegistry {
  /// @notice Minimum allowed username length, in bytes (ASCII, so also in characters).
  uint256 public constant MIN_USERNAME_LENGTH = 3;

  /// @notice Maximum allowed username length, in bytes (ASCII, so also in characters).
  uint256 public constant MAX_USERNAME_LENGTH = 20;

  /// @dev keccak256(bytes(normalizedUsername)) => owning address. address(0) means unregistered.
  mapping(bytes32 => address) private _resolveByHash;

  /// @dev owning address => normalized username. Empty string means the address owns none.
  mapping(address => string) private _usernameByAddress;

  /// @notice Emitted when `account` successfully registers `username`.
  event UsernameRegistered(address indexed account, bytes32 indexed usernameHash, string username);

  /// @notice Emitted when `account` replaces its username with `newUsername`.
  event UsernameChanged(
    address indexed account,
    bytes32 indexed oldUsernameHash,
    bytes32 indexed newUsernameHash,
    string newUsername
  );

  /// @notice Emitted when `account` releases `username`, freeing it for anyone to register.
  event UsernameReleased(address indexed account, bytes32 indexed usernameHash, string username);

  /// @notice `username` is not between MIN_USERNAME_LENGTH and MAX_USERNAME_LENGTH bytes long.
  error UsernameInvalidLength(uint256 length);

  /// @notice `username` contains a byte that is not `a-z`, `0-9`, or `_`.
  error UsernameInvalidCharacter(bytes1 invalidCharacter, uint256 index);

  /// @notice `username` is already owned by another address.
  error UsernameAlreadyTaken(string username);

  /// @notice `account` already owns a username; call `changeUsername` or `releaseUsername` first.
  error AccountAlreadyHasUsername(address account, string existingUsername);

  /// @notice `account` does not currently own a username.
  error AccountHasNoUsername(address account);

  /// @notice Registers `username` for the caller.
  /// @dev Reverts with `AccountAlreadyHasUsername` if the caller already owns a username,
  ///      with `UsernameInvalidLength` / `UsernameInvalidCharacter` if `username` fails
  ///      validation, or with `UsernameAlreadyTaken` if it is already owned by another address.
  /// @param username The desired username, lowercase ASCII only, without a leading at-sign.
  function register(string calldata username) external {
    string memory existingUsername = _usernameByAddress[msg.sender];
    if (bytes(existingUsername).length != 0) {
      revert AccountAlreadyHasUsername(msg.sender, existingUsername);
    }

    _validateUsername(username);

    bytes32 usernameHash = keccak256(bytes(username));
    if (_resolveByHash[usernameHash] != address(0)) {
      revert UsernameAlreadyTaken(username);
    }

    _resolveByHash[usernameHash] = msg.sender;
    _usernameByAddress[msg.sender] = username;

    emit UsernameRegistered(msg.sender, usernameHash, username);
  }

  /// @notice Replaces the caller's current username with `newUsername`.
  /// @dev Reverts with `AccountHasNoUsername` if the caller owns no username yet, with
  ///      `UsernameInvalidLength` / `UsernameInvalidCharacter` if `newUsername` fails
  ///      validation, or with `UsernameAlreadyTaken` if it is already owned by another address
  ///      (this includes the caller's own current username, which is a no-op input). The old
  ///      forward mapping is removed before the new one is written.
  /// @param newUsername The desired new username, lowercase ASCII only, without a leading
  ///        at-sign.
  function changeUsername(string calldata newUsername) external {
    string memory currentUsername = _usernameByAddress[msg.sender];
    if (bytes(currentUsername).length == 0) {
      revert AccountHasNoUsername(msg.sender);
    }

    _validateUsername(newUsername);

    bytes32 newUsernameHash = keccak256(bytes(newUsername));
    if (_resolveByHash[newUsernameHash] != address(0)) {
      revert UsernameAlreadyTaken(newUsername);
    }

    bytes32 oldUsernameHash = keccak256(bytes(currentUsername));

    delete _resolveByHash[oldUsernameHash];
    _resolveByHash[newUsernameHash] = msg.sender;
    _usernameByAddress[msg.sender] = newUsername;

    emit UsernameChanged(msg.sender, oldUsernameHash, newUsernameHash, newUsername);
  }

  /// @notice Releases the caller's username, clearing both the forward and reverse mapping so
  ///         any address (including a different one) can register it again.
  /// @dev Reverts with `AccountHasNoUsername` if the caller owns no username.
  function releaseUsername() external {
    string memory currentUsername = _usernameByAddress[msg.sender];
    if (bytes(currentUsername).length == 0) {
      revert AccountHasNoUsername(msg.sender);
    }

    bytes32 usernameHash = keccak256(bytes(currentUsername));

    delete _resolveByHash[usernameHash];
    delete _usernameByAddress[msg.sender];

    emit UsernameReleased(msg.sender, usernameHash, currentUsername);
  }

  /// @notice Resolves `username` to the address that currently owns it.
  /// @dev Does not revert for an unregistered username; returns `address(0)` instead so callers
  ///      can treat "not found" as an ordinary result. `username` is hashed as given, so any
  ///      caller-side at-sign prefix must be stripped before calling, since only the normalized
  ///      (no prefix) form is ever stored.
  /// @param username The normalized username to resolve, without a leading at-sign.
  /// @return account The owning address, or `address(0)` if `username` is not registered.
  function resolveUsername(string calldata username) external view returns (address account) {
    return _resolveByHash[keccak256(bytes(username))];
  }

  /// @notice Returns the username currently owned by `account`.
  /// @dev Does not revert if `account` owns no username; returns an empty string instead.
  /// @param account The address to look up.
  /// @return username The normalized username, or `""` if `account` owns none.
  function getUsername(address account) external view returns (string memory username) {
    return _usernameByAddress[account];
  }

  /// @dev Reverts with `UsernameInvalidLength` or `UsernameInvalidCharacter` unless `username`
  ///      is between MIN_USERNAME_LENGTH and MAX_USERNAME_LENGTH bytes long and consists only
  ///      of lowercase ASCII letters (`a-z`), digits (`0-9`), and underscore (`_`). This
  ///      excludes uppercase letters, whitespace, the at-sign, dots, hyphens, and all
  ///      non-ASCII/Unicode input, since Solidity has no reliable case-folding or Unicode
  ///      normalization and accepting look-alike characters would make usernames spoofable.
  function _validateUsername(string calldata username) private pure {
    bytes memory usernameBytes = bytes(username);
    uint256 length = usernameBytes.length;
    if (length < MIN_USERNAME_LENGTH || length > MAX_USERNAME_LENGTH) {
      revert UsernameInvalidLength(length);
    }

    for (uint256 i = 0; i < length; ++i) {
      bytes1 char = usernameBytes[i];
      bool isLowercaseLetter = char >= 0x61 && char <= 0x7A; // a-z
      bool isDigit = char >= 0x30 && char <= 0x39; // 0-9
      bool isUnderscore = char == 0x5F; // _
      if (!isLowercaseLetter && !isDigit && !isUnderscore) {
        revert UsernameInvalidCharacter(char, i);
      }
    }
  }
}

