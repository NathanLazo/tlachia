/**
 * Isomorphic hashing (Web Crypto) — identical in Node 20+, the browser and
 * the Solana program (`genesis_head`, `chain_head` in blockchain/programs).
 *
 *   tagHash  = sha256(utf8(earTag))
 *   genesis  = sha256(utf8("tlachia/genesis") || tagHash)
 *   event    = sha256(utf8(canonicalJson(eventEnvelope)))
 *   head'    = sha256(head || event)
 */

export const GENESIS_DOMAIN = "tlachia/genesis";
export const HASH_VERSION = 1;

const enc = new TextEncoder();

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function fromHex(hex: string): Uint8Array {
  if (!/^[0-9a-f]{64}$/.test(hex)) throw new Error("Expected 32-byte hex");
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function sha256(...parts: Uint8Array[]): Promise<Uint8Array> {
  const len = parts.reduce((n, p) => n + p.length, 0);
  const buf = new Uint8Array(len);
  let o = 0;
  for (const p of parts) {
    buf.set(p, o);
    o += p.length;
  }
  return new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
}

/** Stable JSON: sorted keys, no whitespace, undefined dropped. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
}

export async function hashText(text: string): Promise<string> {
  return toHex(await sha256(enc.encode(text)));
}

export async function tagHashOf(earTag: string): Promise<string> {
  return hashText(earTag);
}

export async function orgHashOf(organizationId: string): Promise<string> {
  return hashText(organizationId);
}

export async function genesisHead(tagHash: string): Promise<string> {
  return toHex(await sha256(enc.encode(GENESIS_DOMAIN), fromHex(tagHash)));
}

export async function chainHead(prevHead: string, eventHash: string): Promise<string> {
  return toHex(await sha256(fromHex(prevHead), fromHex(eventHash)));
}

export type EventEnvelope = {
  tagHash: string;
  index: number;
  type: string;
  stage: string;
  nextStage: string;
  occurredAt: string;
  organizationId: string;
  custodianOrgId: string;
  payload: Record<string, unknown>;
};

export async function eventHashOf(envelope: EventEnvelope): Promise<string> {
  return hashText(canonicalJson({ v: HASH_VERSION, ...envelope }));
}

/** Replays a chain and returns the final head. Used by public verification. */
export async function replayChain(tagHash: string, eventHashes: readonly string[]): Promise<string> {
  let head = await genesisHead(tagHash);
  for (const h of eventHashes) head = await chainHead(head, h);
  return head;
}
