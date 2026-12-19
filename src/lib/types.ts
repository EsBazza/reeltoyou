/** An entry as shown to the public. Moderation fields are left out on purpose. */
export interface Entry {
  id: string;
  slug: string;
  recipient_name: string;
  recipient_name_key: string;
  movie_title: string;
  quote_text: string;
  character_name: string | null;
  dedication: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  gif_url: string | null;
  has_sound: boolean;
  created_at: string;
}
