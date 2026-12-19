import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { insertEntry } from '@/lib/entries';
import { getCuratedQuotes } from '@/lib/quotes';
import { allowRequest } from '@/lib/ratelimit';
import { getMovie, getTMDBImageUrl } from '@/lib/tmdb';
import { generateRecipientKey, isKlipyUrl, normalizeText, validateAndNormalize } from '@/lib/validation';

const MAX_CUSTOM_QUOTE = 200;

const createSchema = z.object({
  recipient_name: z.string().min(1).max(50),
  tmdb_id: z.number().int().positive(),
  quote_text: z.string().min(1).max(500),
  character_name: z.string().max(50).optional(),
  dedication: z.string().max(200).optional(),
  gif_url: z.string().max(500).refine(isKlipyUrl).optional().or(z.literal('')),
});

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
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
      gif_url: data.gif_url || null,
    });

    return NextResponse.json({ slug });
  } catch (error) {
    console.error('Create API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
