import "server-only";
import bs58 from "bs58";
import { Connection, Keypair, PublicKey, Transaction, sendAndConfirmTransaction, type TransactionInstruction } from "@solana/web3.js";
import { env } from "~/env";
import { decodeAsset, pda, type OnChainAsset } from "./program";

let cached: { connection: Connection; signer: Keypair | null } | null = null;

function client() {
  if (!cached) {
    const secret = env.SOLANA_RELAYER_SECRET;
    cached = {
      connection: new Connection(env.SOLANA_RPC_URL, "confirmed"),
      signer: secret ? Keypair.fromSecretKey(bs58.decode(secret)) : null,
    };
  }
  return cached;
}

export const chainEnabled = () => client().signer !== null;

export async function readAsset(tagHash: string): Promise<OnChainAsset | null> {
  const address = pda.asset(tagHash);
  const info = await client().connection.getAccountInfo(address, "confirmed");
  return info ? decodeAsset(address, info.data) : null;
}

export async function send(build: (signer: PublicKey) => TransactionInstruction[]) {
  const { connection, signer } = client();
  if (!signer) throw new Error("Relayer not configured");
  const tx = new Transaction().add(...build(signer.publicKey));
  const signature = await sendAndConfirmTransaction(connection, tx, [signer], { commitment: "confirmed" });
  const status = await connection.getSignatureStatus(signature);
  return { signature, slot: status.value?.slot ?? null };
}
