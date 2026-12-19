import { ImageResponse } from 'next/og';
import { getEntryBySlug } from '@/lib/entries';
import { getImageFonts } from '@/lib/image-fonts';

const SIZE = { width: 1200, height: 630 };
const MAX_QUOTE = 120;

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug');
  if (!slug) return new Response('Slug is required', { status: 400 });

  try {
    const [entry, fonts] = await Promise.all([getEntryBySlug(slug), getImageFonts()]);
    const options = { ...SIZE, fonts };

    if (!entry) {
      return new ImageResponse(
        (
          <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#000', color: '#fff', fontFamily: 'Figtree' }}>
            <div style={{ fontFamily: 'Gloock', fontSize: 80 }}>Reel To You</div>
            <div style={{ fontSize: 34, marginTop: 20, color: '#ffe27a' }}>Say it with a movie line</div>
          </div>
        ),
        options
      );
    }

    const quote = entry.quote_text.length > MAX_QUOTE ? `${entry.quote_text.slice(0, MAX_QUOTE).trimEnd()}…` : entry.quote_text;
    const still = entry.backdrop_url ?? entry.poster_url;

    return new ImageResponse(
      (
        <div style={{ width: '100%', height: '100%', display: 'flex', background: '#000', color: '#fff', fontFamily: 'Figtree' }}>
          {still && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={still} alt="" width={1200} height={630} style={{ position: 'absolute', top: 0, left: 0, objectFit: entry.backdrop_url ? 'cover' : 'contain' }} />
          )}
          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'linear-gradient(to bottom, rgba(0,0,0,0.15) 25%, rgba(0,0,0,0.92) 80%)' }} />
          <div style={{ position: 'absolute', left: 70, right: 70, bottom: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: quote.length > 70 ? 44 : 56, lineHeight: 1.25, color: '#ffe27a' }}>{quote}</div>
            <div style={{ fontSize: 30, marginTop: 24 }}>{`For ${entry.recipient_name}, from ${entry.movie_title}`}</div>
          </div>
        </div>
      ),
      options
    );
  } catch (error) {
    console.error('OG Image Generation Error:', error);
    return new Response('Failed to generate the image', { status: 500 });
  }
}
