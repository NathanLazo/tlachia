import "server-only";
import bs58 from "bs58";
import { Connection, Keypair, type PublicKey, Transaction, sendAndConfirmTransaction, type TransactionInstruction } from "@solana/web3.js";
import { env } from "~/env";
import { decodeAsset, pda, type OnChainAsset } from "./program";

type Client = { connection: Connection; signer: Keypair | null };
let cached: Promise<Client> | null = null;

/** Keypair import is async in web3.js v3; memoize the promise, not the value. */
function client(): Promise<Client> {
  cached ??= (async () => {
    const secret = env.SOLANA_RELAYER_SECRET;
    return {
      connection: new Connection(env.SOLANA_RPC_URL, "confirmed"),
      signer: secret ? await Keypair.fromSecretKey(bs58.decode(secret)) : null,
    };
  })();
  return cached;
}

export const chainEnabled = () => Boolean(env.SOLANA_RELAYER_SECRET);

export async function readAsset(tagHash: string): Promise<OnChainAsset | null> {
  const address = await pda.asset(tagHash);
  const info = await (await client()).connection.getAccountInfo(address, "confirmed");
  return info ? decodeAsset(address, info.data) : null;
}

export async function send(build: (signer: PublicKey) => Promise<TransactionInstruction[]>) {
  const { connection, signer } = await client();
  if (!signer) throw new Error("Relayer not configured");
  const tx = new Transaction().add(...(await build(signer.publicKey)));
  const signature = await sendAndConfirmTransaction(connection, tx, [signer], { commitment: "confirmed" });
  const status = await connection.getSignatureStatus(signature);
  return { signature, slot: status.value?.slot ?? null };
}
