import { 
  RegExpMatcher, 
  englishDataset, 
  englishRecommendedTransformers 
} from 'obscenity';

const english = englishDataset.build();
const matcher = new RegExpMatcher({
  ...english,
  ...englishRecommendedTransformers,
  // Everyday words like "hanggang", "tanggapin", "pinangga" and "mangga" would read as a slur
  whitelistedTerms: [...(english.whitelistedTerms ?? []), 'angga', 'ongga', 'ungga'],
});

// Tagalog and Bisaya. Words that are also names or everyday words elsewhere (Pepe, Titi, gaga, puke)
// are left out on purpose: reports catch those.
const FILIPINO_ANYWHERE = /tangina|tang ina|tangna|kingina|taena mo|hindot|kantot|kantut|tarantado|punyeta|pakyu|pak yu/;
const FILIPINO_WORDS = /(?<![\p{L}])(puta|putang|gago|gagong|gagu|ulol|pokpok|kupal|burat|jakol|iyot|iyutan|puki|pukinangina|bayag)(?![\p{L}])/u;

/** Undoes common disguises: accents, digits or symbols inside a word, dots between letters, and stretched letters. */
function simplify(text: string): string {
  const swaps: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '@': 'a', '!': 'i', $: 's' };
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/(?<=\p{L})[0134@!$](?=\p{L})/gu, (character) => swaps[character])
    .replace(/(\p{L})[*._]+(?=\p{L})/gu, '$1')
    .replace(/(\p{L})\1+/gu, '$1');
}

/** True when the text passes the English and Filipino profanity filters. */
export function isClean(text: string): boolean {
  const simple = simplify(text);
  return !matcher.hasMatch(text) && !FILIPINO_ANYWHERE.test(simple) && !FILIPINO_WORDS.test(simple);
}

/** Drops control characters (Postgres rejects NUL), trims, and collapses whitespace. */
export function normalizeText(text: string): string {
  return text.replace(/[\p{Cc}\s]+/gu, ' ').trim();
}

/**
 * Normalizes text: trims, collapses internal spaces, and checks for profanity.
 * Returns the normalized text if clean, or throws an error if profane.
 */
export function validateAndNormalize(text: string, label: string): string {
  const normalized = normalizeText(text);
  
  if (!normalized) {
    throw new Error(`${label} cannot be empty.`);
  }

  if (!isClean(normalized)) {
    throw new Error(`${label} contains inappropriate language.`);
  }

  return normalized;
}

/** Clips must come from KLIPY, the only source the app offers. */
export function isKlipyUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (url.hostname === 'klipy.com' || url.hostname.endsWith('.klipy.com'));
  } catch {
    return false;
  }
}

export function generateRecipientKey(name: string): string {
  return normalizeText(name).toLowerCase();
}
