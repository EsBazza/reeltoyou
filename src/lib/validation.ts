import { 
  RegExpMatcher, 
  englishDataset, 
  englishRecommendedTransformers 
} from 'obscenity';

const matcher = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});

/** True when the text passes the profanity filter. */
export function isClean(text: string): boolean {
  return !matcher.hasMatch(text);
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
