import zlib from 'node:zlib';

/**
 * Мінімальний витяг тексту з PDF без зовнішніх залежностей.
 * Працює для більшості "цифрових" PDF (не сканів): розпаковує FlateDecode-потоки
 * і збирає рядки з операторів Tj / TJ.
 */
export function extractPdfText(buffer: Buffer): string {
  const chunks: string[] = [];
  const raw = buffer.toString('latin1');
  const streamRegex = /stream\r?\n?([\s\S]*?)endstream/g;

  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(raw)) !== null) {
    const streamData = Buffer.from(match[1], 'latin1');
    let decoded: string;

    try {
      decoded = zlib.inflateSync(streamData).toString('latin1');
    } catch {
      decoded = streamData.toString('latin1');
    }

    chunks.push(collectTextOperators(decoded));
  }

  return chunks
    .join('\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function collectTextOperators(content: string): string {
  const parts: string[] = [];
  const textRegex = /\((?:\\.|[^\\()])*\)\s*Tj|\[(?:[^\][]|\\.)*\]\s*TJ/g;

  const matches = content.match(textRegex) ?? [];
  for (const fragment of matches) {
    const literals = fragment.match(/\((?:\\.|[^\\()])*\)/g) ?? [];
    const line = literals
      .map((literal) => unescapePdfString(literal.slice(1, -1)))
      .join('');
    if (line.trim()) parts.push(line);
  }

  return parts.join(' ');
}

function unescapePdfString(value: string): string {
  return value
    .replace(/\\([nrtbf()\\])/g, (_all, char: string) => {
      const map: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' };
      return map[char] ?? char;
    })
    .replace(/\\([0-7]{1,3})/g, (_all, octal: string) => String.fromCharCode(parseInt(octal, 8)));
}