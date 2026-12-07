import "server-only";
import { createHash } from "node:crypto";
import { PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import { fromHex, toHex } from "~/lib/trace/hash";
import { env } from "~/env";

/**
 * Hand-rolled Anchor client for `blockchain/programs/tlachia`.
 * Fixed-size args make Borsh trivial, so no IDL/codegen is needed at runtime.
 */

export const programId = () => new PublicKey(env.NEXT_PUBLIC_TLACHIA_PROGRAM_ID);

const discriminator = (kind: "global" | "account", name: string) =>
  createHash("sha256").update(`${kind}:${name}`).digest().subarray(0, 8);

const IX = {
  registerAsset: discriminator("global", "register_asset"),
  appendEvent: discriminator("global", "append_event"),
};
const ASSET_DISCRIMINATOR = discriminator("account", "Asset");

const derive = async (seeds: Uint8Array[]) => (await PublicKey.findProgramAddress(seeds, programId()))[0];
const utf8 = (s: string) => new TextEncoder().encode(s);

/** PDA derivation is async in web3.js v3 (WebCrypto). */
export const pda = {
  registry: () => derive([utf8("registry")]),
  operator: (signer: PublicKey) => derive([utf8("operator"), signer.toBytes()]),
  asset: (tagHashHex: string) => derive([utf8("asset"), fromHex(tagHashHex)]),
};

export async function registerAssetIx(signer: PublicKey, tagHashHex: string, custodianHex: string) {
  const data = Buffer.concat([IX.registerAsset, Buffer.from(fromHex(tagHashHex)), Buffer.from(fromHex(custodianHex))]);
  return new TransactionInstruction({
    programId: programId(),
    data,
    keys: [
      { pubkey: await pda.registry(), isSigner: false, isWritable: true },
      { pubkey: await pda.operator(signer), isSigner: false, isWritable: false },
      { pubkey: await pda.asset(tagHashHex), isSigner: false, isWritable: true },
      { pubkey: signer, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
  });
}

export async function appendEventIx(
  signer: PublicKey,
  args: { tagHash: string; index: number; eventHash: string; nextStage: number; custodian: string },
) {
  const index = Buffer.alloc(8);
  index.writeBigUInt64LE(BigInt(args.index));
  const data = Buffer.concat([
    IX.appendEvent,
    index,
    Buffer.from(fromHex(args.eventHash)),
    Buffer.from([args.nextStage]),
    Buffer.from(fromHex(args.custodian)),
  ]);
  return new TransactionInstruction({
    programId: programId(),
    data,
    keys: [
      { pubkey: await pda.registry(), isSigner: false, isWritable: false },
      { pubkey: await pda.operator(signer), isSigner: false, isWritable: false },
      { pubkey: await pda.asset(args.tagHash), isSigner: false, isWritable: true },
      { pubkey: signer, isSigner: true, isWritable: false },
    ],
  });
}

export type OnChainAsset = {
  address: string;
  tagHash: string;
  custodian: string;
  head: string;
  eventCount: number;
  stage: number;
  createdAt: number;
  updatedAt: number;
  lastOperator: string;
};

/** Layout: disc(8) registry(32) tag_hash(32) custodian(32) head(32) event_count(u64) stage(u8) created(i64) updated(i64) last_operator(32) bump(u8) */
export function decodeAsset(address: PublicKey, bytes: Uint8Array): OnChainAsset | null {
  const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (data.length < 8 + 32 * 4 + 8 + 1 + 8 + 8 + 32 + 1) return null;
  if (!data.subarray(0, 8).equals(ASSET_DISCRIMINATOR)) return null;
  let o = 8 + 32;
  const take = (n: number) => {
    const s = data.subarray(o, o + n);
    o += n;
    return s;
  };
  const tagHash = toHex(take(32));
  const custodian = toHex(take(32));
  const head = toHex(take(32));
  const eventCount = Number(data.readBigUInt64LE(o));
  o += 8;
  const stage = data.readUInt8(o);
  o += 1;
  const createdAt = Number(data.readBigInt64LE(o));
  o += 8;
  const updatedAt = Number(data.readBigInt64LE(o));
  o += 8;
  const lastOperator = new PublicKey(take(32)).toBase58();
  return { address: address.toBase58(), tagHash, custodian, head, eventCount, stage, createdAt, updatedAt, lastOperator };
}

export function explorerTxUrl(signature: string) {
  const c = env.NEXT_PUBLIC_SOLANA_CLUSTER;
  return `https://explorer.solana.com/tx/${signature}${c === "mainnet-beta" ? "" : `?cluster=${c === "localnet" ? "custom" : c}`}`;
}
