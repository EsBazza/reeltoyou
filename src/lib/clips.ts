/** A KLIPY result. "line" searches spoken words and has sound; "scenes" searches GIFs. */
export type ClipKind = 'line' | 'scenes';

export interface Clip {
  id: string;
  title: string;
  /** Played in the letter */
  src: string;
  /** Smaller file for the picker */
  preview: string;
  still: string | null;
  hasSound: boolean;
}
