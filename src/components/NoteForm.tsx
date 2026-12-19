import { Input, fieldStyles } from './ui/Input';

export interface Note {
  recipientName: string;
  dedication: string;
}

interface NoteFormProps {
  id: string;
  note: Note;
  error: string | null;
  disabled: boolean;
  onChange: (note: Note) => void;
  onSubmit: () => void;
}

export default function NoteForm({ id, note, error, disabled, onChange, onSubmit }: NoteFormProps) {
  return (
    <form
      id={id}
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="space-y-2">
        <label htmlFor="recipient" className="block text-base font-semibold">Who is it for?</label>
        <Input
          id="recipient"
          required
          disabled={disabled}
          maxLength={50}
          autoComplete="off"
          aria-describedby="recipient-help"
          value={note.recipientName}
          onChange={(event) => onChange({ ...note, recipientName: event.target.value })}
        />
        <p id="recipient-help" className="text-sm text-muted">
          They can find the letter by searching this name. A first name or nickname is safer than a full name.
        </p>
      </div>
      <div className="space-y-2">
        <label htmlFor="dedication" className="block text-base font-semibold">
          Add a note <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="dedication"
          rows={4}
          disabled={disabled}
          maxLength={200}
          aria-describedby="dedication-count"
          value={note.dedication}
          onChange={(event) => onChange({ ...note, dedication: event.target.value })}
          className={`${fieldStyles} resize-none`}
        />
        <p id="dedication-count" className="text-right text-sm text-muted">{note.dedication.length} of 200</p>
      </div>
      {error && <p role="alert" className="rounded-xl border border-accent p-4 text-base text-accent">{error}</p>}
      <p className="text-base text-muted">This letter will be public, and it can&apos;t be edited. You&apos;ll get a private link to delete it.</p>
    </form>
  );
}
