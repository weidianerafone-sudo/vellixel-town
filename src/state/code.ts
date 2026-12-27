/** Letters and digits that nobody mixes up: of 0 O, 1 I L, 2 Z, 5 S, 8 B and U V none is here. */
const LETTERS = "ACDEFGHJKMNPQRTWXY34679";
const LENGTH = 10;

/** A new code. About 41 million million are possible, so nobody finds one by trying. */
export function newCode(): string {
  let code = "";
  while (code.length < LENGTH)
    // Bytes past the last full round would make some letters more likely.
    for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 253 && code.length < LENGTH) code += LETTERS[b % 23];
  return code;
}

/** A code as somebody typed it, or null when it cannot be one. */
export function readCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return code.length === LENGTH && [...code].every((c) => LETTERS.includes(c)) ? code : null;
}

export const showCode = (code: string) => `${code.slice(0, 5)}-${code.slice(5)}`;
