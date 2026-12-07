/** Ear tags are compared and hashed in a single canonical form. */
export function normalizeEarTag(raw: string): string {
  return raw.trim().toUpperCase().replace(/[\s-]+/g, "");
}

/** SINIIGA (MX): 10 digits. Other registries: 6–20 alphanumerics. */
export const EAR_TAG_PATTERN = /^[A-Z0-9]{6,20}$/;
