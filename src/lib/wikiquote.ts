// Finds a movie's page on Wikiquote and turns its wikitext into short, sendable lines.

const API = 'https://en.wikiquote.org/w/api.php';
const MIN_LENGTH = 18;
const MAX_LENGTH = 200; // same limit as a custom quote
const MAX_QUOTES = 30;
const MIN_POINTS = 2; // keeps ordinary dialogue out unless it says something

export interface WikiQuote {
  text: string;
  character: string;
}

export interface WikiResult {
  title: string | null;
  quotes: WikiQuote[];
}

interface WikiPage {
  title: string;
  missing?: boolean;
  description?: string;
  revisions?: { slots: { main: { content: string } } }[];
}

const SKIPPED_SECTIONS =
  /^(cast|taglines?|external links|see also|references|notes|about|quotes about|lyrics|songs?|soundtrack|crew|reviews?|critical|production|quotes$)/i;
const GENERIC_SECTIONS = /^(dialogues?|others?|other characters|exchanges|unsorted|multiple characters|narration)$/i;

const ENTITIES: Record<string, string> = { nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', mdash: '—', ndash: '–', hellip: '…' };

/** Wikitext to plain text, without links, templates, references or stage directions. */
export function cleanWikitext(wikitext: string): string {
  let text = wikitext
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/gi, '')
    .replace(/\{\{\s*w\s*\|(?:[^{}|]*\|)?([^{}|]*)\}\}/gi, '$1')
    .replace(/<br\s*\/?>/gi, ' ');
  for (let previous = ''; previous !== text; ) {
    previous = text;
    text = text.replace(/\{\{[^{}]*\}\}/g, '');
  }
  return text
    .replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, '')
    .replace(/\[\[(?:[^[\]|]*\|)?([^[\]|]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/\S+\s*([^\]]*)\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/'{2,}/g, '')
    .replace(/\[[^\]]*\]/g, ' ') // [stage directions]
    .replace(/\((?:to|beat|pause|sighs?|laugh\w*|cry\w*|sob\w*|whisper\w*|shout\w*|smil\w*|looks?|looking|turns?|voiceover|narrating)\b[^)]*\)/gi, ' ')
    .replace(/&(\w+);/g, (match, name: string) => ENTITIES[name] ?? match)
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .trim()
    .replace(/^["“]([^"“”]*)["”]$/, '$1')
    .replace(/^([^"“”]*)["”]$/, '$1') // closing quote without an opening one
    .trim();
}

/** Higher means more likely to be a line someone would send. */
function score(text: string, isMonologue: boolean, isBold: boolean): number {
  let points = (isMonologue ? 2 : 0) + (isBold ? 3 : 0);
  if (/\b(you|your|you're|we|us)\b/i.test(text)) points += 1;
  const feeling = text.match(/\b(love|loved|heart|life|live|dreams?|remember|always|never|forever|home|together|miss|happy|world|promise|believe|hope|stay)\b/gi);
  points += Math.min(new Set(feeling?.map((word) => word.toLowerCase())).size, 3) * 1.5;
  if (text.length >= 35 && text.length <= 140) points += 1;
  if (text.endsWith('?')) points -= 1;
  if (/\d{2,}|https?:/.test(text)) points -= 2;
  if (/\b[A-Z]{4,}\b|!!|\?!|^(um|uh|er|okay|ok|hey|oh|well|yeah|yes|no)\b/.test(text) || /^(um|uh|er|okay|ok|hey|oh|yeah)\b/i.test(text)) points -= 3;
  if (/(\.\.|[-–—,])$/.test(text)) points -= 2; // cut off mid-thought
  return points;
}

export function parseQuotes(wikitext: string): WikiQuote[] {
  const found: (WikiQuote & { points: number; order: number })[] = [];
  const seen = new Set<string>();
  let section = '';
  let skipping = true; // nothing before the first heading is a quote

  const add = (raw: string, character: string, isMonologue: boolean) => {
    const text = cleanWikitext(raw);
    const key = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    if (text.length < MIN_LENGTH || text.length > MAX_LENGTH || text.split(' ').length < 4) return;
    if (seen.has(key) || /[{}|[\]]|==/.test(text)) return;
    seen.add(key);
    const isBold = isMonologue && /'''[^']/.test(raw);
    found.push({ text, character: character.slice(0, 50), points: score(text, isMonologue, isBold), order: found.length });
  };

  // References and links hold colons, which would look like "Speaker: line" below
  const simplified = wikitext
    .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/gi, '')
    .replace(/\[\[(?:[^[\]|]*\|)?([^[\]|]*)\]\]/g, '$1');

  for (const line of simplified.split('\n')) {
    const heading = line.match(/^(={2,4})\s*(.*?)\s*\1\s*$/);
    if (heading) {
      section = cleanWikitext(heading[2]);
      // Sub-headings inside a skipped section stay skipped
      if (heading[1].length === 2 || !skipping) skipping = SKIPPED_SECTIONS.test(section);
      continue;
    }
    if (skipping) continue;

    const spoken = line.match(/^[:*]+\s*'''(.+?)'''\s*(?:''[^']*''\s*|\[[^\]]*\]\s*|\([^)]*\)\s*)?:?\s*(.+)$/);
    if (spoken && (/:\s*$/.test(spoken[1]) || /'''[^:]{0,60}:/.test(line))) {
      add(spoken[2].replace(/^:\s*/, ''), cleanWikitext(spoken[1]).replace(/:$/, ''), false);
      continue;
    }
    const bullet = line.match(/^\*(?![*:#])\s*(.+)$/);
    if (bullet) add(bullet[1], GENERIC_SECTIONS.test(section) ? '' : section, true);
  }

  return found
    .filter((quote) => quote.points >= MIN_POINTS)
    .sort((a, b) => b.points - a.points || a.order - b.order)
    .slice(0, MAX_QUOTES)
    .map(({ text, character }) => ({ text, character }));
}

async function query(params: Record<string, string>): Promise<{ pages?: WikiPage[]; search?: { title: string }[] }> {
  const url = `${API}?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', ...params })}`;
  // Wikimedia asks automated clients to say who they are; set WIKIQUOTE_CONTACT to a URL or email
  const contact = process.env.WIKIQUOTE_CONTACT;
  const response = await fetch(url, {
    headers: { 'user-agent': `MovieQuoteLookup/1.0${contact ? ` (${contact})` : ''}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    const retryAfter = Number(response.headers.get('retry-after')) || (response.status === 429 ? 10 : 0);
    throw Object.assign(new Error(`Wikiquote returned ${response.status}`), { retryAfter });
  }
  return (await response.json()).query ?? {};
}

/** The page must be about a film from the right year, not a book, a doll or a remake. */
export function isRightFilm(page: WikiPage, year: number): boolean {
  const content = page.revisions?.[0]?.slots.main.content;
  if (page.missing || !content) return false;
  const years = [year - 1, year, year + 1].join('|');
  const describes = new RegExp(`\\b(${years})\\b[^.]{0,80}\\b(film|movie)\\b|\\b(film|movie)\\b[^.]{0,80}\\b(${years})\\b`, 'i');
  return describes.test(page.description ?? '') || describes.test(cleanWikitext(content.slice(0, 1200)));
}

const PAGE_PROPS = { prop: 'revisions|description', rvprop: 'content', rvslots: 'main', redirects: '1' };

/** Throws when Wikiquote can't be reached, so a failure is never mistaken for "no quotes". */
export async function findWikiQuotes(movieTitle: string, year: number): Promise<WikiResult> {
  const title = movieTitle.replace(/[|#<>[\]{}]/g, ' ').trim();
  const names = [`${title} (${year} film)`, `${title} (film)`, title];
  const direct = (await query({ titles: names.join('|'), ...PAGE_PROPS })).pages ?? [];
  let page = direct.find((candidate) => isRightFilm(candidate, year));

  if (!page) {
    const hits = (await query({ list: 'search', srsearch: `intitle:"${title.replace(/"/g, '')}"`, srlimit: '5' })).search ?? [];
    const others = hits.map((hit) => hit.title).filter((name) => !direct.some((known) => known.title === name));
    if (others.length > 0) {
      page = (await query({ titles: others.join('|'), ...PAGE_PROPS })).pages?.find((candidate) => isRightFilm(candidate, year));
    }
  }

  if (!page) return { title: null, quotes: [] };
  return { title: page.title, quotes: parseQuotes(page.revisions![0].slots.main.content) };
}
