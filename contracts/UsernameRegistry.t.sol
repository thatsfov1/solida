// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {UsernameRegistry} from "./UsernameRegistry.sol";
import {Test} from "forge-std/Test.sol";

contract UsernameRegistryTest is Test {
  UsernameRegistry registry;

  address alice = address(0xA11CE);
  address bob = address(0xB0B);

  function setUp() public {
    registry = new UsernameRegistry();
  }

  function test_RegisterStoresForwardAndReverseMapping() public {
    vm.prank(alice);
    registry.register("alice");

    assertEq(registry.resolveUsername("alice"), alice);
    assertEq(registry.getUsername(alice), "alice");
  }

  function test_RegisterRevertsIfCallerAlreadyHasUsername() public {
    vm.startPrank(alice);
    registry.register("alice");

    vm.expectRevert(
      abi.encodeWithSelector(UsernameRegistry.AccountAlreadyHasUsername.selector, alice, "alice")
    );
    registry.register("alice2");
    vm.stopPrank();
  }

  function test_RegisterRevertsIfUsernameAlreadyTaken() public {
    vm.prank(alice);
    registry.register("shared");

    vm.prank(bob);
    vm.expectRevert(
      abi.encodeWithSelector(UsernameRegistry.UsernameAlreadyTaken.selector, "shared")
    );
    registry.register("shared");
  }

  function test_RegisterRevertsOnTooShortUsername() public {
    vm.prank(alice);
    vm.expectRevert(abi.encodeWithSelector(UsernameRegistry.UsernameInvalidLength.selector, 2));
    registry.register("ab");
  }

  function test_RegisterRevertsOnTooLongUsername() public {
    vm.prank(alice);
    vm.expectRevert(abi.encodeWithSelector(UsernameRegistry.UsernameInvalidLength.selector, 21));
    registry.register("a12345678901234567890");
  }

  function test_RegisterRevertsOnUppercaseCharacter() public {
    vm.prank(alice);
    vm.expectRevert(
      abi.encodeWithSelector(UsernameRegistry.UsernameInvalidCharacter.selector, bytes1("A"), 0)
    );
    registry.register("Alice");
  }

  function test_RegisterRevertsOnAtSignPrefix() public {
    vm.prank(alice);
    vm.expectRevert(
      abi.encodeWithSelector(UsernameRegistry.UsernameInvalidCharacter.selector, bytes1("@"), 0)
    );
    registry.register("@alice");
  }

  function test_ChangeUsernameUpdatesBothMappings() public {
    vm.startPrank(alice);
    registry.register("alice");
    registry.changeUsername("alice2");
    vm.stopPrank();

    assertEq(registry.resolveUsername("alice"), address(0));
    assertEq(registry.resolveUsername("alice2"), alice);
    assertEq(registry.getUsername(alice), "alice2");
  }

  function test_ChangeUsernameRevertsIfCallerHasNoUsername() public {
    vm.prank(alice);
    vm.expectRevert(
      abi.encodeWithSelector(UsernameRegistry.AccountHasNoUsername.selector, alice)
    );
    registry.changeUsername("alice");
  }

  function test_ReleaseUsernameClearsBothMappings() public {
    vm.startPrank(alice);
    registry.register("alice");
    registry.releaseUsername();
    vm.stopPrank();

    assertEq(registry.resolveUsername("alice"), address(0));
    assertEq(registry.getUsername(alice), "");
  }

  function test_ReleasedUsernameCanBeRegisteredByAnotherWallet() public {
    vm.prank(alice);
    registry.register("alice");

    vm.prank(alice);
    registry.releaseUsername();

    vm.prank(bob);
    registry.register("alice");

    assertEq(registry.resolveUsername("alice"), bob);
    assertEq(registry.getUsername(bob), "alice");
    assertEq(registry.getUsername(alice), "");
  }

  function test_ResolveUnregisteredUsernameReturnsZeroAddress() public view {
    assertEq(registry.resolveUsername("nobody"), address(0));
  }

  function test_GetUsernameForAccountWithoutOneReturnsEmptyString() public view {
    assertEq(registry.getUsername(alice), "");
  }

  function test_RegisterEmitsUsernameRegistered() public {
    bytes32 usernameHash = keccak256(bytes("alice"));

    vm.expectEmit(true, true, false, true);
    emit UsernameRegistry.UsernameRegistered(alice, usernameHash, "alice");

    vm.prank(alice);
    registry.register("alice");
  }

  function test_ChangeUsernameEmitsUsernameChanged() public {
    vm.startPrank(alice);
    registry.register("alice");

    bytes32 oldUsernameHash = keccak256(bytes("alice"));
    bytes32 newUsernameHash = keccak256(bytes("alice2"));

    vm.expectEmit(true, true, true, true);
    emit UsernameRegistry.UsernameChanged(alice, oldUsernameHash, newUsernameHash, "alice2");

    registry.changeUsername("alice2");
    vm.stopPrank();
  }

  function test_ReleaseUsernameEmitsUsernameReleased() public {
    vm.startPrank(alice);
    registry.register("alice");

    bytes32 usernameHash = keccak256(bytes("alice"));

    vm.expectEmit(true, true, false, true);
    emit UsernameRegistry.UsernameReleased(alice, usernameHash, "alice");

    registry.releaseUsername();
    vm.stopPrank();
  }

  function test_ChangeUsernameRevertsIfNewUsernameAlreadyTakenByAnotherWallet() public {
    vm.prank(alice);
    registry.register("alice");
    vm.prank(bob);
    registry.register("bob");

    vm.prank(alice);
    vm.expectRevert(abi.encodeWithSelector(UsernameRegistry.UsernameAlreadyTaken.selector, "bob"));
    registry.changeUsername("bob");

    // Both original registrations must be untouched by the failed attempt.
    assertEq(registry.getUsername(alice), "alice");
    assertEq(registry.getUsername(bob), "bob");
  }

  function test_ReleaseUsernameRevertsIfCallerHasNoUsername() public {
    vm.prank(alice);
    vm.expectRevert(abi.encodeWithSelector(UsernameRegistry.AccountHasNoUsername.selector, alice));
    registry.releaseUsername();
  }
}
