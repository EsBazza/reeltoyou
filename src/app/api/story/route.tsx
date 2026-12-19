import { ImageResponse } from 'next/og';
import { getEntryBySlug } from '@/lib/entries';
import { getImageFonts } from '@/lib/image-fonts';

// Instagram and Facebook Stories
const SIZE = { width: 1080, height: 1920 };

/** A tall picture of a letter. The note is left out: sharing it is the sender's choice, not the app's. */
export async function GET(request: Request) {
  const url = new URL(request.url);

  try {
    const entry = await getEntryBySlug(url.searchParams.get('slug') ?? '');
    if (!entry) return new Response('Letter not found', { status: 404 });

    const still = (entry.backdrop_url ?? entry.poster_url)?.replace('/w780/', '/w1280/');
    const length = entry.quote_text.length;
    const nameLength = entry.recipient_name.length;

    return new ImageResponse(
      (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', background: '#000', color: '#fff', fontFamily: 'Figtree', padding: '250px 0 230px' }}>
          <div style={{ display: 'flex', width: 920, justifyContent: 'center', textAlign: 'center', fontFamily: 'Gloock', flexShrink: 0, fontSize: nameLength > 30 ? 42 : nameLength > 16 ? 60 : 88, lineHeight: 1.1, wordBreak: 'break-word' }}>
            {`For ${entry.recipient_name}`}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, alignItems: 'center', width: '100%' }}>
            {still && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={still} alt="" width={1080} height={608} style={{ objectFit: entry.backdrop_url ? 'cover' : 'contain' }} />
            )}
            <div style={{ display: 'flex', width: 920, justifyContent: 'center', marginTop: 48, textAlign: 'center', color: '#ffe27a', fontSize: length > 140 ? 38 : length > 70 ? 52 : 66, lineHeight: 1.3, wordBreak: 'break-word' }}>
              {entry.quote_text}
            </div>
            <div style={{ display: 'flex', width: 920, justifyContent: 'center', marginTop: 28, textAlign: 'center', fontSize: 36, color: '#d0d0d0' }}>
              {[entry.character_name, entry.movie_title].filter(Boolean).join(', ')}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontFamily: 'Gloock', fontSize: 48 }}>Reel To You</div>
            <div style={{ fontSize: 32, marginTop: 12, color: '#d0d0d0' }}>{url.host}</div>
          </div>
        </div>
      ),
      { ...SIZE, fonts: await getImageFonts() }
    );
  } catch (error) {
    console.error('Story image error:', error);
    return new Response('Failed to generate the image', { status: 500 });
  }
}
