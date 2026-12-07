import * as anchor from "@coral-xyz/anchor";
import type { Program } from "@coral-xyz/anchor";
import { expect } from "chai";
import { createHash } from "node:crypto";
import type { Tlachia } from "../target/types/tlachia";

const sha = (...parts: Buffer[]) => createHash("sha256").update(Buffer.concat(parts)).digest();
const genesis = (tag: Buffer) => sha(Buffer.from("tlachia/genesis"), tag);

describe("tlachia", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.Tlachia as Program<Tlachia>;
  const authority = provider.wallet;
  const relayer = anchor.web3.Keypair.generate();
  const org = sha(Buffer.from("org-ranch"));
  const tag = sha(Buffer.from("2600123458"));

  const [registry] = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("registry")], program.programId);
  const [operator] = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("operator"), relayer.publicKey.toBuffer()], program.programId);
  const [asset] = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("asset"), tag], program.programId);

  before(async () => {
    const sig = await provider.connection.requestAirdrop(relayer.publicKey, 2 * anchor.web3.LAMPORTS_PER_SOL);
    await provider.connection.confirmTransaction(sig, "confirmed");
  });

  it("initializes the registry and authorizes an operator", async () => {
    await program.methods.initialize().accounts({ authority: authority.publicKey }).rpc();
    await program.methods.addOperator([...org]).accounts({ signer: relayer.publicKey, authority: authority.publicKey }).rpc();
    const op = await program.account.operator.fetch(operator);
    expect(op.active).to.equal(true);
    expect(op.signer.toBase58()).to.equal(relayer.publicKey.toBase58());
  });

  it("registers an asset with the genesis head", async () => {
    await program.methods.registerAsset([...tag], [...org]).accounts({ signer: relayer.publicKey }).signers([relayer]).rpc();
    const a = await program.account.asset.fetch(asset);
    expect(Buffer.from(a.head)).to.deep.equal(genesis(tag));
    expect(a.eventCount.toNumber()).to.equal(0);
  });

  it("appends events and folds the hash chain like the web app", async () => {
    const events = [sha(Buffer.from("e0")), sha(Buffer.from("e1")), sha(Buffer.from("e2"))];
    let head = genesis(tag);
    for (const [i, e] of events.entries()) {
      await program.methods
        .appendEvent(new anchor.BN(i), [...e], 1, [...org])
        .accounts({ asset, signer: relayer.publicKey })
        .signers([relayer])
        .rpc();
      head = sha(head, e);
    }
    const a = await program.account.asset.fetch(asset);
    expect(a.eventCount.toNumber()).to.equal(3);
    expect(Buffer.from(a.head)).to.deep.equal(head);
  });

  it("rejects an out-of-order (replayed) index", async () => {
    try {
      await program.methods.appendEvent(new anchor.BN(1), [...sha(Buffer.from("x"))], 1, [...org]).accounts({ asset, signer: relayer.publicKey }).signers([relayer]).rpc();
      expect.fail("should have thrown");
    } catch (e) {
      expect(String(e)).to.match(/IndexMismatch/);
    }
  });

  it("forbids moving back after slaughter and closes on sale", async () => {
    await program.methods.appendEvent(new anchor.BN(3), [...sha(Buffer.from("slaughter"))], 3, [...org]).accounts({ asset, signer: relayer.publicKey }).signers([relayer]).rpc();
    try {
      await program.methods.appendEvent(new anchor.BN(4), [...sha(Buffer.from("back"))], 1, [...org]).accounts({ asset, signer: relayer.publicKey }).signers([relayer]).rpc();
      expect.fail("should have thrown");
    } catch (e) {
      expect(String(e)).to.match(/StageRegression/);
    }
    await program.methods.appendEvent(new anchor.BN(4), [...sha(Buffer.from("sale"))], 6, [...org]).accounts({ asset, signer: relayer.publicKey }).signers([relayer]).rpc();
    try {
      await program.methods.appendEvent(new anchor.BN(5), [...sha(Buffer.from("after"))], 6, [...org]).accounts({ asset, signer: relayer.publicKey }).signers([relayer]).rpc();
      expect.fail("should have thrown");
    } catch (e) {
      expect(String(e)).to.match(/AssetClosed/);
    }
  });

  it("blocks a suspended operator", async () => {
    await program.methods.setOperatorActive(false).accounts({ operator, authority: authority.publicKey }).rpc();
    try {
      await program.methods.registerAsset([...sha(Buffer.from("other"))], [...org]).accounts({ signer: relayer.publicKey }).signers([relayer]).rpc();
      expect.fail("should have thrown");
    } catch (e) {
      expect(String(e)).to.match(/OperatorInactive/);
    }
  });
});
