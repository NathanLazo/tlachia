import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().url(),
    AUTH_SECRET: process.env.NODE_ENV === "production" ? z.string().min(32) : z.string().optional(),
    SOLANA_RPC_URL: z.string().url().default("https://api.devnet.solana.com"),
    SOLANA_RELAYER_SECRET: z.string().optional(),
    CRON_SECRET: z.string().optional(),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
    NEXT_PUBLIC_SOLANA_CLUSTER: z.enum(["localnet", "devnet", "mainnet-beta"]).default("devnet"),
    NEXT_PUBLIC_TLACHIA_PROGRAM_ID: z.string().min(32).default("7mxpgPt41BSKNHoHPMVPcbftWewkYQYKY1YDJozuZtZ7"),
  },
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    SOLANA_RPC_URL: process.env.SOLANA_RPC_URL,
    SOLANA_RELAYER_SECRET: process.env.SOLANA_RELAYER_SECRET,
    CRON_SECRET: process.env.CRON_SECRET,
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SOLANA_CLUSTER: process.env.NEXT_PUBLIC_SOLANA_CLUSTER,
    NEXT_PUBLIC_TLACHIA_PROGRAM_ID: process.env.NEXT_PUBLIC_TLACHIA_PROGRAM_ID,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
