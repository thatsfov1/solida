import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { getAddress, keccak256, toBytes, zeroAddress } from "viem";

describe("UsernameRegistry", async function () {
  const { viem, networkHelpers } = await network.create();

  async function deployRegistry() {
    const [, alice, bob] = await viem.getWalletClients();
    const registry = await viem.deployContract("UsernameRegistry");
    return { registry, alice, bob };
  }

  function usernameHash(username: string) {
    return keccak256(toBytes(username));
  }

  describe("register", async function () {
    it("registers a username for the caller", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });

      assert.equal(await registry.read.getUsername([alice.account.address]), "alice");
    });

    it("resolves the registered username to the owning address", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });

      assert.equal(
        await registry.read.resolveUsername(["alice"]),
        getAddress(alice.account.address),
      );
    });

    it("returns the registered username for the owning address", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });

      assert.equal(await registry.read.getUsername([alice.account.address]), "alice");
    });

    it("emits UsernameRegistered with the account, username hash, and username", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await viem.assertions.emitWithArgs(
        registry.write.register(["alice"], { account: alice.account }),
        registry,
        "UsernameRegistered",
        [getAddress(alice.account.address), usernameHash("alice"), "alice"],
      );
    });

    it("rejects a username already owned by another wallet", async function () {
      const { registry, alice, bob } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["shared"], { account: alice.account });

      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.register(["shared"], { account: bob.account }),
        registry,
        "UsernameAlreadyTaken",
        ["shared"],
      );

      // The original owner's registration must be untouched by the failed attempt.
      assert.equal(
        await registry.read.resolveUsername(["shared"]),
        getAddress(alice.account.address),
      );
    });

    it("rejects a second registration from a wallet that already owns a username", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });

      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.register(["alice2"], { account: alice.account }),
        registry,
        "AccountAlreadyHasUsername",
        [getAddress(alice.account.address), "alice"],
      );

      // The wallet's original username must still be intact.
      assert.equal(await registry.read.getUsername([alice.account.address]), "alice");
    });

    it("rejects a username shorter than the minimum length", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.register(["ab"], { account: alice.account }),
        registry,
        "UsernameInvalidLength",
        [2n],
      );
    });

    it("rejects a username longer than the maximum length", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);
      const tooLong = "a".repeat(21);

      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.register([tooLong], { account: alice.account }),
        registry,
        "UsernameInvalidLength",
        [21n],
      );
    });

    it("accepts usernames at the minimum and maximum length boundaries", async function () {
      const { registry, alice, bob } = await networkHelpers.loadFixture(deployRegistry);
      const shortest = "abc";
      const longest = "a".repeat(20);

      await registry.write.register([shortest], { account: alice.account });
      await registry.write.register([longest], { account: bob.account });

      assert.equal(await registry.read.getUsername([alice.account.address]), shortest);
      assert.equal(await registry.read.getUsername([bob.account.address]), longest);
    });

    it("rejects uppercase letters", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.register(["Alice"], { account: alice.account }),
        registry,
        "UsernameInvalidCharacter",
        ["0x41", 0n],
      );
    });

    it("rejects a leading at-sign, so '@alice' can never be the stored username", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.register(["@alice"], { account: alice.account }),
        registry,
        "UsernameInvalidCharacter",
        ["0x40", 0n],
      );

      // No partial state: the address owns nothing and the raw string never resolves.
      assert.equal(await registry.read.getUsername([alice.account.address]), "");
      assert.equal(await registry.read.resolveUsername(["@alice"]), zeroAddress);
    });

    it("rejects whitespace", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await viem.assertions.revertWithCustomError(
        registry.write.register(["al ice"], { account: alice.account }),
        registry,
        "UsernameInvalidCharacter",
      );
    });

    it("rejects dots and hyphens", async function () {
      const { registry, alice, bob } = await networkHelpers.loadFixture(deployRegistry);

      await viem.assertions.revertWithCustomError(
        registry.write.register(["al.ice"], { account: alice.account }),
        registry,
        "UsernameInvalidCharacter",
      );
      await viem.assertions.revertWithCustomError(
        registry.write.register(["al-ice"], { account: bob.account }),
        registry,
        "UsernameInvalidCharacter",
      );
    });

    it("rejects non-ASCII/Unicode input", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await viem.assertions.revertWithCustomError(
        registry.write.register(["alïce"], { account: alice.account }),
        registry,
        "UsernameInvalidCharacter",
      );
    });

    it("accepts digits and underscores", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice_92"], { account: alice.account });

      assert.equal(await registry.read.getUsername([alice.account.address]), "alice_92");
    });
  });

  describe("changeUsername", async function () {
    it("removes the old forward mapping and sets the new one", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });
      await registry.write.changeUsername(["alice2"], { account: alice.account });

      assert.equal(await registry.read.resolveUsername(["alice"]), zeroAddress);
      assert.equal(
        await registry.read.resolveUsername(["alice2"]),
        getAddress(alice.account.address),
      );
      assert.equal(await registry.read.getUsername([alice.account.address]), "alice2");
    });

    it("emits UsernameChanged with the account, old hash, new hash, and new username", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });

      await viem.assertions.emitWithArgs(
        registry.write.changeUsername(["alice2"], { account: alice.account }),
        registry,
        "UsernameChanged",
        [
          getAddress(alice.account.address),
          usernameHash("alice"),
          usernameHash("alice2"),
          "alice2",
        ],
      );
    });

    it("frees the old username for another wallet to register", async function () {
      const { registry, alice, bob } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });
      await registry.write.changeUsername(["alice2"], { account: alice.account });
      await registry.write.register(["alice"], { account: bob.account });

      assert.equal(await registry.read.getUsername([bob.account.address]), "alice");
    });

    it("rejects changing to a username already owned by another wallet", async function () {
      const { registry, alice, bob } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });
      await registry.write.register(["bob"], { account: bob.account });

      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.changeUsername(["bob"], { account: alice.account }),
        registry,
        "UsernameAlreadyTaken",
        ["bob"],
      );

      // Both original registrations must be untouched.
      assert.equal(await registry.read.getUsername([alice.account.address]), "alice");
      assert.equal(await registry.read.getUsername([bob.account.address]), "bob");
    });

    it("rejects an invalid new username and leaves the current one intact", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });

      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.changeUsername(["Alice2"], { account: alice.account }),
        registry,
        "UsernameInvalidCharacter",
        ["0x41", 0n],
      );

      assert.equal(await registry.read.getUsername([alice.account.address]), "alice");
      assert.equal(
        await registry.read.resolveUsername(["alice"]),
        getAddress(alice.account.address),
      );
    });

    it("reverts when the caller owns no username, so no wallet can change another's", async function () {
      const { registry, alice, bob } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });

      // Bob owns nothing, so the only wallet that could ever be affected by this
      // call is Bob's own (empty) entry - there is no address parameter that
      // could target Alice's username instead.
      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.changeUsername(["bob"], { account: bob.account }),
        registry,
        "AccountHasNoUsername",
        [getAddress(bob.account.address)],
      );

      assert.equal(await registry.read.getUsername([alice.account.address]), "alice");
    });

    it("only affects the caller's own username, never another wallet's", async function () {
      const { registry, alice, bob } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });
      await registry.write.register(["bob"], { account: bob.account });

      await registry.write.changeUsername(["bobby"], { account: bob.account });

      assert.equal(await registry.read.getUsername([alice.account.address]), "alice");
      assert.equal(
        await registry.read.resolveUsername(["alice"]),
        getAddress(alice.account.address),
      );
    });
  });

  describe("releaseUsername", async function () {
    it("clears both the forward and reverse mapping", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });
      await registry.write.releaseUsername({ account: alice.account });

      assert.equal(await registry.read.resolveUsername(["alice"]), zeroAddress);
      assert.equal(await registry.read.getUsername([alice.account.address]), "");
    });

    it("emits UsernameReleased with the account, username hash, and username", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });

      await viem.assertions.emitWithArgs(
        registry.write.releaseUsername({ account: alice.account }),
        registry,
        "UsernameReleased",
        [getAddress(alice.account.address), usernameHash("alice"), "alice"],
      );
    });

    it("allows another wallet to register the released username", async function () {
      const { registry, alice, bob } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });
      await registry.write.releaseUsername({ account: alice.account });
      await registry.write.register(["alice"], { account: bob.account });

      assert.equal(
        await registry.read.resolveUsername(["alice"]),
        getAddress(bob.account.address),
      );
      assert.equal(await registry.read.getUsername([bob.account.address]), "alice");
      assert.equal(await registry.read.getUsername([alice.account.address]), "");
    });

    it("reverts when the caller owns no username, so no wallet can release another's", async function () {
      const { registry, alice, bob } = await networkHelpers.loadFixture(deployRegistry);

      await registry.write.register(["alice"], { account: alice.account });

      await viem.assertions.revertWithCustomErrorWithArgs(
        registry.write.releaseUsername({ account: bob.account }),
        registry,
        "AccountHasNoUsername",
        [getAddress(bob.account.address)],
      );

      // Alice's registration is completely unaffected by Bob's failed call.
      assert.equal(await registry.read.getUsername([alice.account.address]), "alice");
      assert.equal(
        await registry.read.resolveUsername(["alice"]),
        getAddress(alice.account.address),
      );
    });
  });

  describe("unresolved lookups", async function () {
    it("resolveUsername returns the zero address for an unregistered username", async function () {
      const { registry } = await networkHelpers.loadFixture(deployRegistry);

      assert.equal(await registry.read.resolveUsername(["nobody"]), zeroAddress);
    });

    it("getUsername returns an empty string for an address that owns no username", async function () {
      const { registry, alice } = await networkHelpers.loadFixture(deployRegistry);

      assert.equal(await registry.read.getUsername([alice.account.address]), "");
    });
  });
});
