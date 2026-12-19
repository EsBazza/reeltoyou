import { describe, expect, it } from 'vitest';
import { generateRecipientKey, isClean, isKlipyUrl, normalizeText } from '@/lib/validation';

describe('isClean', () => {
  it.each(['Putangina mo', 'tang ina ka', 'TANGINAAAA', 'puta!', 'ang gago mo', 'g4go', 'p.u.t.a', 'ulol ka', 'pakyu', 'fuck you', 'nigga', 'hanggang nigger'])('refuses %s', (text) => {
    expect(isClean(text)).toBe(false);
  });

  it.each([
    'Pepe', 'Titi Baby', 'Lady Gaga', 'Reputation', 'Put a little love in it', 'Tanggapin mo ako', 'Hanggang sa muli', 'Pinangga ko', 'Langga', 'mangga', 'Sunggaban mo', 'Mahal kita, palagi.',
    'Hindi kita iiwan', 'Ate Puring', 'Computation', 'Sana all!', "I'd never let go, Jack. I promise.", 'Nobody puts Baby in a corner.',
  ])('allows %s', (text) => {
    expect(isClean(text)).toBe(true);
  });
});

it('matches names however they are typed', () => {
  expect(generateRecipientKey('  Mary   JANE ')).toBe('mary jane');
  expect(normalizeText('a\u0000b\n c')).toBe('a b c');
});

it('only accepts videos from KLIPY', () => {
  expect(isKlipyUrl('https://static.klipy.com/a.mp4')).toBe(true);
  for (const url of ['https://klipy.com.evil.test/a.mp4', 'http://static.klipy.com/a.mp4', 'javascript:alert(1)', 'nope']) {
    expect(isKlipyUrl(url)).toBe(false);
  }
});
