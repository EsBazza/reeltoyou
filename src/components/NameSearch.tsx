'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

export default function NameSearch({ initialName = '' }: { initialName?: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);

  return (
    <form
      role="search"
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        const key = name.trim().replace(/\s+/g, ' ').toLowerCase();
        if (key) router.push(`/name/${encodeURIComponent(key)}`);
      }}
    >
      <label htmlFor="name-search" className="block text-base font-semibold">Name</label>
      <div className="flex gap-3">
        <Input id="name-search" type="search" enterKeyHint="search" autoComplete="off" maxLength={50} value={name} onChange={(event) => setName(event.target.value)} />
        <Button type="submit" disabled={!name.trim()}>Find</Button>
      </div>
    </form>
  );
}
