/** Alphabet without ambiguous characters (no 0/O/1/I/L). */
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/**
 * Generates a 6-character room code from the unambiguous alphabet.
 *
 * @example
 * generateRoomCode(); // e.g. "K7T2XW"
 */
export function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

/**
 * Normalizes user-entered codes: trims, uppercases and maps obvious
 * confusions (0→O is impossible since O is excluded; map O→0's class
 * neighbours out). Only length check matters for lookup.
 *
 * @example
 * normalizeRoomCode("  k7t2xw "); // "K7T2XW"
 */
export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^23456789A-Z]/g, "")
    .slice(0, 6);
}
