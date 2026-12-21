import { cleanText } from './textCleaner.js';

export interface TextChunk {
  index: number;
  title: string;
  text: string;
}

export interface ChunkOptions {
  targetSize?: number;
  maxSize?: number;
  overlap?: number;
}

/**
 * Splits text into ~500-800 char chunks along paragraph and sentence boundaries
 * with ~10-15% overlap, keeping document title metadata attached.
 */
export function chunkText(title: string, rawText: string, options: ChunkOptions = {}): TextChunk[] {
  const targetSize = options.targetSize ?? 650;
  const maxSize = options.maxSize ?? 800;
  const overlap = options.overlap ?? 80;

  const cleaned = cleanText(rawText);
  if (!cleaned) return [];

  if (cleaned.length <= maxSize) {
    return [{ index: 0, title, text: cleaned }];
  }

  // Split first by paragraph, then break oversized paragraphs by sentence boundaries.
  const units: string[] = [];
  for (const para of cleaned.split('\n\n')) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    if (trimmed.length <= targetSize) {
      units.push(trimmed);
      continue;
    }
    const sentences = trimmed.split(/(?<=[.!?।])\s+/);
    for (const sentence of sentences) {
      const s = sentence.trim();
      if (!s) continue;
      if (s.length <= maxSize) {
        units.push(s);
      } else {
        for (let i = 0; i < s.length; i += targetSize - overlap) {
          units.push(s.slice(i, i + targetSize).trim());
        }
      }
    }
  }

  const chunks: TextChunk[] = [];
  let current = '';

  for (const unit of units) {
    const candidate = current ? `${current}\n${unit}` : unit;
    if (candidate.length <= maxSize) {
      current = candidate;
    } else {
      if (current) {
        chunks.push({ index: chunks.length, title, text: current.trim() });
        const tail = current.slice(Math.max(0, current.length - overlap)).trim();
        current = tail ? `${tail} ${unit}` : unit;
        if (current.length > maxSize) {
          current = unit.slice(0, maxSize);
        }
      } else {
        chunks.push({ index: chunks.length, title, text: unit.slice(0, maxSize) });
        current = '';
      }
    }
  }

  if (current.trim().length > 0) {
    chunks.push({ index: chunks.length, title, text: current.trim() });
  }

  return chunks;
}
