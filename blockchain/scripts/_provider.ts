import * as anchor from "@coral-xyz/anchor";
import type { Program } from "@coral-xyz/anchor";
import type { Tlachia } from "../target/types/tlachia";
import idl from "../target/idl/tlachia.json";

/** Uses ANCHOR_PROVIDER_URL + ANCHOR_WALLET (the registry authority). */
export function load() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = new anchor.Program(idl as Tlachia, provider) as Program<Tlachia>;
  return { provider, program };
}
