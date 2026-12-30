'use client';

import { useState } from 'react';

import Link from 'next/link';

import Icon from '@/components/ui/Icon';
import APP_ROUTES from '@/constants/routes/app.routes';

import SearchLyrics from './SearchLyrics';
import TimingEditor from './TimingEditor';

export default function LyricsWorkspace() {
    const [editing, setEditing] = useState(false);

    return (
        <main className="text-text-primary mx-auto w-full max-w-4xl px-3 py-8 sm:px-8 sm:py-12">
            <Link className="text-text-secondary hover:text-highlight inline-flex items-center gap-2 text-sm" href={APP_ROUTES.MUSIC.JS.ROOT}>
                <Icon icon="lyrics" className="size-4" /> Music
            </Link>
            <h1 className="font-aladin text-highlight mt-2 text-5xl tracking-wide">Lyrics</h1>
            <nav aria-label="Lyrics tools" className="mt-6 flex gap-6 border-b">
                {['Search', 'Sync editor'].map((label, index) => (
                    <button
                        key={label}
                        type="button"
                        aria-pressed={editing === Boolean(index)}
                        className="text-text-secondary aria-pressed:border-highlight aria-pressed:text-highlight cursor-pointer border-b-2 border-transparent px-1 py-3 font-semibold"
                        onClick={() => setEditing(Boolean(index))}>
                        {label}
                    </button>
                ))}
            </nav>
            <div className="bg-secondary/30 mt-5 rounded-2xl border" hidden={editing}>
                <SearchLyrics />
            </div>
            <div hidden={!editing}>
                <TimingEditor visible={editing} />
            </div>
        </main>
    );
}
