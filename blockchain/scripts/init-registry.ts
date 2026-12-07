import { load } from "./_provider";

async function main() {
  const { provider, program } = load();
  const sig = await program.methods.initialize().accounts({ authority: provider.wallet.publicKey }).rpc();
  console.log("registry initialized:", sig);
}
void main();
