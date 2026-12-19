import { readFile } from 'node:fs/promises';
import path from 'node:path';

const load = (file: string) => readFile(path.join(process.cwd(), 'assets/fonts', file));

/** The site's fonts, for link previews and story images. Other alphabets fall back automatically. */
export async function getImageFonts() {
  const [figtree, gloock] = await Promise.all([load('figtree-latin-500-normal.woff'), load('gloock-latin-400-normal.woff')]);
  return [
    { name: 'Figtree', data: figtree, weight: 500 as const },
    { name: 'Gloock', data: gloock, weight: 400 as const },
  ];
}
