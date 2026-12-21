/**
 * Normalizes whitespace while preserving Tamil Unicode characters (\u0B80-\u0BFF),
 * punctuation, and paragraph boundaries needed for sentence-aware chunking.
 */
export function cleanText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
