import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { hashDeleteKey } from '@/lib/delete-key';
import { insertEntry } from '@/lib/entries';
import { getCuratedQuotes } from '@/lib/quotes';
import { allowRequest } from '@/lib/ratelimit';
import { getMovie, getStills, getTMDBImageUrl, type Movie } from '@/lib/tmdb';
import { generateRecipientKey, isKlipyUrl, normalizeText, validateAndNormalize } from '@/lib/validation';

const MAX_CUSTOM_QUOTE = 200;

const createSchema = z.object({
  recipient_name: z.string().min(1).max(50),
  tmdb_id: z.number().int().positive(),
  quote_text: z.string().min(1).max(500),
  character_name: z.string().max(50).optional(),
  dedication: z.string().max(200).optional(),
  still_path: z.string().max(100).optional(),
  gif_url: z.string().max(500).refine(isKlipyUrl).optional().or(z.literal('')),
  has_sound: z.boolean().optional(),
});

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

/** The chosen still if it belongs to this movie, otherwise the movie's main one. */
async function pickStill(movie: Movie, path?: string): Promise<string | null> {
  if (!path || path === movie.backdrop_path) return movie.backdrop_path;
  const stills = await getStills(movie.id).catch((): string[] => []);
  return stills.includes(path) ? path : movie.backdrop_path;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const result = createSchema.safeParse(body);
    if (!result.success) return badRequest('Invalid input data');
    const data = result.data;

    // Our own curated quotes skip the length and profanity checks
    const curated = getCuratedQuotes(data.tmdb_id).find((quote) => quote.text === data.quote_text);
    if (!curated && data.quote_text.length > MAX_CUSTOM_QUOTE) {
      return badRequest(`Quotes can be up to ${MAX_CUSTOM_QUOTE} characters.`);
    }

    let recipient: string;
    let quote: string;
    let character: string | null;
    let dedication: string | null;
    try {
      recipient = validateAndNormalize(data.recipient_name, 'Recipient name');
      quote = curated?.text ?? validateAndNormalize(data.quote_text, 'Quote');
      character =
        curated?.character ??
        (normalizeText(data.character_name ?? '') ? validateAndNormalize(data.character_name!, 'Character name') : null);
      dedication = normalizeText(data.dedication ?? '') ? validateAndNormalize(data.dedication!, 'Dedication') : null;
    } catch (validationError) {
      return badRequest(validationError instanceof Error ? validationError.message : 'Validation failed');
    }

    if (!(await allowRequest(request, 'create', 3, 600))) {
      return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }

    const movie = await getMovie(data.tmdb_id);
    if (!movie) return badRequest('Movie not found');

    const slug = nanoid(8);
    const deleteKey = nanoid(24);
    await insertEntry({
      slug,
      recipient_name: recipient,
      recipient_name_key: generateRecipientKey(recipient),
      movie_title: movie.title,
      tmdb_id: movie.id,
      quote_text: quote,
      character_name: character,
      dedication,
      poster_url: getTMDBImageUrl(movie.poster_path, 'w342'),
      backdrop_url: getTMDBImageUrl(await pickStill(movie, data.still_path), 'w780'),
      gif_url: data.gif_url || null,
      has_sound: Boolean(data.gif_url && data.has_sound),
      delete_key_hash: hashDeleteKey(deleteKey),
    });

    return NextResponse.json({ slug, delete_key: deleteKey });
  } catch (error) {
    console.error('Create API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
