/**
 * Normalizes Web Speech API (`en-IN`) transcripts for interior design & dimension prompts.
 * Handles English number words, Hindi/Hinglish numbers, and common phonetic misrecognitions
 * (e.g. "barah by chaudah" / "Babai Choudhar" -> "12 x 14").
 */

const NUMBER_WORDS: Record<string, number> = {
  // English 1-30 + tens
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,

  // Hindi / Hinglish & common en-IN phonetic variants
  ek: 1,
  do: 2,
  teen: 3, tin: 3,
  char: 4, chaar: 4,
  paanch: 5, panch: 5,
  chhe: 6, che: 6, chhah: 6,
  saat: 7, sat: 7,
  aath: 8, ath: 8,
  nau: 9, no: 9,
  das: 10, dass: 10,
  gyarah: 11, gyara: 11,
  barah: 12, bara: 12, baarah: 12, babai: 12, barai: 12, baba: 12,
  terah: 13, tera: 13,
  chaudah: 14, chauda: 14, choudah: 14, chouda: 14, choudhar: 14, chaudhar: 14, choudhary: 14, chaudhary: 14, choda: 14, chawda: 14,
  pandrah: 15, pandra: 15,
  solah: 16, sola: 16,
  satrah: 17, satra: 17,
  atharah: 18, athara: 18,
  unnis: 19, unnees: 19,
  bees: 20, bis: 20,
  ikkees: 21, ikkis: 21,
  baais: 22, bais: 22,
  pachees: 25, pachis: 25,
  tees: 30, tis: 30,
  chalis: 40, chaalis: 40,
  pachaas: 50, pachas: 50,
};

const NUMBER_TOKEN_PATTERN = Object.keys(NUMBER_WORDS).join('|');

// Matches "<num1> [by|into|cross|x|×] <num2>" where num1/num2 can be digits or number words.
// Also handles cases where "by" was dropped in misrecognition (e.g., "babai choudhar").
const DIMENSION_PAIR_REGEX = new RegExp(
  `\\b(\\d+(?:\\.\\d+)?|${NUMBER_TOKEN_PATTERN})\\s*(?:by|buy|bai|into|cross|x|×)\\s*(\\d+(?:\\.\\d+)?|${NUMBER_TOKEN_PATTERN})\\b`,
  'gi'
);

const MISHEARD_PAIR_REGEX = new RegExp(
  `\\b(baba|babai|barai|barah|bara|baarah|das|dass|aath|chaudah|chauda|choudhar|chaudhar|choda|chawda|pandrah|solah|bees)\\s+(choudhar|chaudhar|choudhary|chaudhary|chaudah|chauda|choudah|choda|chawda|barah|bara|aath|das|pandrah|solah|bees)\\b`,
  'gi'
);

function parseNumberToken(token: string): string {
  const lower = token.toLowerCase();
  if (lower in NUMBER_WORDS) {
    return String(NUMBER_WORDS[lower]);
  }
  return token;
}

export function normalizeVoiceTranscript(raw: string): string {
  let text = raw.trim();
  if (!text) return '';

  // 1. Replace explicit "<num> by/into/cross <num>" pairs with "<num> x <num>"
  text = text.replace(DIMENSION_PAIR_REGEX, (_, a: string, b: string) => {
    return `${parseNumberToken(a)} x ${parseNumberToken(b)}`;
  });

  // 2. Replace adjacent misheard Hindi dimension pairs like "Babai Choudhar" -> "12 x 14"
  text = text.replace(MISHEARD_PAIR_REGEX, (_, a: string, b: string) => {
    return `${parseNumberToken(a)} x ${parseNumberToken(b)}`;
  });

  // 3. Normalize common unit & interior design phonetic terms
  text = text
    .replace(/\b(feet|foot|fit)\b/gi, 'ft')
    .replace(/\b(meters?|metres?|miter)\b/gi, 'm')
    .replace(/\b(marbel|marbal)\b/gi, 'marble')
    .replace(/\b(tails|taile)\b/gi, 'tiles')
    .replace(/\b(kamod|kamode)\b/gi, 'commode');

  return text.replace(/\s+/g, ' ').trim();
}
