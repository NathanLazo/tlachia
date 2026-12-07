import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";

/** Prints a fresh relayer keypair. Store the secret only in SOLANA_RELAYER_SECRET (server env). */
const kp = Keypair.generate();
console.log("pubkey:", kp.publicKey.toBase58());
console.log("SOLANA_RELAYER_SECRET=" + bs58.encode(kp.secretKey));
