import { PublicKey } from "@solana/web3.js";
import { createHash } from "node:crypto";
import { load } from "./_provider";

/** Usage: pnpm add:operator <relayerPubkey> <organizationId> */
async function main() {
  const [signer, orgId] = process.argv.slice(2);
  if (!signer || !orgId) throw new Error("usage: add-operator <relayerPubkey> <organizationId>");
  const { provider, program } = load();
  const org = createHash("sha256").update(orgId).digest();
  const sig = await program.methods
    .addOperator([...org])
    .accounts({ signer: new PublicKey(signer), authority: provider.wallet.publicKey })
    .rpc();
  console.log("operator added:", sig);
}
void main();
