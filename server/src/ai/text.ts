/**
 * Текстова обробка для пошуку: токенізація + легкий стемер
 * для української та російської морфології.
 */

const STOP_WORDS = new Set([
  'для', 'або', 'але', 'так', 'якщо', 'коли', 'щоб', 'цей', 'ця', 'це', 'ці',
  'той', 'та', 'те', 'ті', 'які', 'який', 'яка', 'яке', 'усі', 'всі', 'його',
  'вона', 'вони', 'воно', 'бути', 'було', 'буде', 'може', 'можна', 'треба',
  'дуже', 'також', 'лише', 'тільки', 'після', 'перед', 'через', 'між', 'над',
  'під', 'при', 'про', 'без', 'від', 'до', 'на', 'не', 'ні', 'чи', 'що', 'як',
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

// Довші суфікси перевіряються першими — це дає стабільнішу основу.
const SUFFIXES = [
  'уваннями', 'ування', 'ювання', 'еннями', 'ення', 'ання', 'аннями',
  'ість', 'ості', 'істю', 'остей', 'остям',
  'ями', 'ами', 'ові', 'еві', 'ому', 'ему', 'ими', 'іми', 'ого', 'его',
  'их', 'іх', 'ої', 'ій', 'ий', 'ій', 'ая', 'яя', 'ые', 'ие',
  'ах', 'ях', 'ів', 'ев', 'ов', 'ей', 'ой', 'ам', 'ям', 'ом', 'ем',
  'ою', 'ею', 'ти', 'ть', 'ся', 'сь', 'ий', 'а', 'я', 'и', 'і', 'у', 'ю', 'о', 'е', 'ь',
];

export function stem(token: string): string {
  if (token.length <= 4) return token;

  for (const suffix of SUFFIXES) {
    if (token.length - suffix.length >= 4 && token.endsWith(suffix)) {
      return token.slice(0, token.length - suffix.length);
    }
  }

  return token;
}

export function stemTokens(text: string): string[] {
  return tokenize(text).map(stem);
}

export function termFrequency(tokens: string[]): Map<string, number> {
  const frequencies = new Map<string, number>();
  for (const token of tokens) {
    frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
  }
  return frequencies;
}