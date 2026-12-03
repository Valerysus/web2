import fs from 'node:fs/promises';
import { extractPdfText } from '../lib/pdf-text.js';

/** Витягує текст із завантаженого файлу для подальшого використання в ШІ. */
export async function extractText(filePath: string, mimeType: string): Promise<string | null> {
  try {
    const buffer = await fs.readFile(filePath);

    if (mimeType === 'application/pdf') {
      const text = extractPdfText(buffer);
      return text.length > 20 ? text.slice(0, 200_000) : null;
    }

    return buffer.toString('utf8').slice(0, 200_000);
  } catch (error) {
    console.warn('[upload] Не вдалося прочитати файл:', (error as Error).message);
    return null;
  }
}