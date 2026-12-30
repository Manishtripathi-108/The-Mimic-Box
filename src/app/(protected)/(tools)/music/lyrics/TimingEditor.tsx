'use client';

import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';

function timestamp(ticks: number) {
    const minutes = Math.floor(ticks / 6000);
    const seconds = Math.floor(ticks / 100) % 60;
    const pad = (value: number) => String(value).padStart(2, '0');
    return pad(minutes) + ':' + pad(seconds) + '.' + pad(ticks % 100);
}

export default function TimingEditor({ visible }: { visible: boolean }) {
    const player = useRef<HTMLAudioElement>(null);
    const list = useRef<HTMLDivElement>(null);
    const [source, setSource] = useState('');
    const [name, setName] = useState('');
    const [draft, setDraft] = useState('');
    const [times, setTimes] = useState<number[]>([]);
    const [position, setPosition] = useState(0);
    const [ready, setReady] = useState(false);
    const [playbackError, setPlaybackError] = useState('');
    const [error, setError] = useState('');
    const lines = draft
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
    const complete = lines.length > 0 && times.length === lines.length;
    const active = times.findLastIndex((time) => time <= position);
    const focusIndex = complete ? active : times.length;

    useEffect(
        () => () => {
            if (source) URL.revokeObjectURL(source);
        },
        [source]
    );

    useEffect(() => {
        if (!visible) player.current?.pause();
    }, [visible]);

    useEffect(() => {
        const container = list.current;
        if (!visible || !container) return;
        if (focusIndex < 0) {
            container.scrollTop = 0;
            return;
        }
        const row = container.children[focusIndex] as HTMLElement | undefined;
        if (row) container.scrollTop = row.offsetTop - container.clientHeight / 3;
    }, [focusIndex, visible]);

    function mark() {
        if (!player.current || complete || !lines.length || !ready) return;
        const tick = Math.round(player.current.currentTime * 100);
        if (tick <= (times.at(-1) ?? -1)) {
            setError('Seek past the last timestamp or undo it first.');
            return;
        }
        setError('');
        setTimes([...times, tick]);
    }

    function download() {
        const text = lines.map((line, index) => '[' + timestamp(times[index]) + ']' + line).join('\n');
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
        link.download = name.replace(/\.[^.]+$/, '') + '.lrc';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    return (
        <section className="mt-6 space-y-5">
            <div>
                <h2 className="text-lg font-semibold">Sync lyrics to audio</h2>
                <p className="text-text-secondary mt-1 text-sm">
                    Choose a local file, paste your lines and press Mark line as each begins. Audio stays on this device.
                </p>
            </div>
            <div className="bg-secondary/30 space-y-4 rounded-xl border p-4">
                <label className="focus-within:outline-highlight flex cursor-pointer flex-wrap items-center gap-3 rounded-lg py-2 text-sm focus-within:outline-2">
                    <span className="bg-secondary rounded-lg px-4 py-2 font-semibold">{name ? 'Change audio' : 'Choose audio'}</span>
                    <span className="text-text-secondary min-w-0 flex-1 truncate" title={name}>
                        {name || 'No file selected'}
                    </span>
                    <input
                        type="file"
                        accept="audio/*"
                        aria-label="Choose local audio"
                        className="sr-only"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            if (times.length && !window.confirm('Changing audio will clear your timestamps. Continue?')) {
                                event.target.value = '';
                                return;
                            }
                            event.target.value = '';
                            setPlaybackError('');
                            setName(file.name);
                            setSource(URL.createObjectURL(file));
                            setTimes([]);
                            setPosition(0);
                            setReady(false);
                            setError('');
                        }}
                    />
                </label>
                <audio
                    key={source}
                    ref={player}
                    controls
                    className="w-full"
                    src={source || undefined}
                    onCanPlay={() => {
                        setReady(true);
                        setPlaybackError('');
                    }}
                    onError={() => {
                        setReady(false);
                        setPlaybackError('This audio could not be played. Choose another file.');
                    }}
                    onSeeked={(event) => {
                        const tick = Math.round(event.currentTarget.currentTime * 100);
                        setPosition(tick);
                        if (tick > (times.at(-1) ?? -1)) setError('');
                    }}
                    onTimeUpdate={(event) => setPosition(Math.round(event.currentTarget.currentTime * 100))}
                />
                {playbackError && (
                    <p role="alert" className="text-danger text-sm">
                        {playbackError}
                    </p>
                )}
            </div>
            <div className="grid gap-5 md:grid-cols-2">
                <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold">
                    Your lyrics
                    <textarea
                        value={draft}
                        readOnly={times.length > 0}
                        placeholder="Paste one line per verse or phrase"
                        className="bg-secondary/30 focus:border-highlight h-32 w-full min-w-0 resize-none rounded-xl border p-4 text-base leading-7 font-normal md:h-60"
                        onChange={(event) => setDraft(event.target.value)}
                    />
                    {times.length > 0 && <span className="text-text-secondary text-xs font-normal">Reset timing to edit the text.</span>}
                </label>
                <div className="min-w-0">
                    <div className="mb-2 flex justify-between text-sm font-semibold">
                        <h3>{complete ? 'Playback preview' : 'Timeline'}</h3>
                        <span aria-live="polite" className="text-highlight tabular-nums">
                            {times.length} / {lines.length} lines
                        </span>
                    </div>
                    <div ref={list} className="relative h-48 overflow-y-auto rounded-xl border p-2 md:h-60">
                        {!lines.length && <p className="text-text-secondary p-3 text-sm">Your lines will appear here as you type.</p>}
                        {lines.map((line, index) => (
                            <button
                                key={index}
                                type="button"
                                disabled={times[index] === undefined}
                                aria-current={index === focusIndex ? 'true' : undefined}
                                className="aria-[current=true]:bg-highlight/10 aria-[current=true]:text-highlight enabled:hover:bg-secondary flex w-full gap-3 rounded-lg p-2 text-left text-sm enabled:cursor-pointer"
                                onClick={() => {
                                    if (player.current) player.current.currentTime = times[index] / 100;
                                }}>
                                <span className="font-mono text-xs leading-5">
                                    {times[index] === undefined ? '--:--.--' : timestamp(times[index])}
                                </span>
                                <span className="wrap-anywhere">{line}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            {error && (
                <p role="alert" className="text-danger text-sm">
                    {error}
                </p>
            )}
            <div className="bg-primary sticky bottom-0 flex flex-wrap items-center gap-2 border-t py-3">
                <Button
                    variant="secondary"
                    disabled={!times.length}
                    onClick={() => {
                        setTimes(times.slice(0, -1));
                        setError('');
                    }}>
                    Undo
                </Button>
                <Button
                    variant="ghost"
                    disabled={!times.length}
                    onClick={() => {
                        if (!window.confirm('Clear all timestamps for this track?')) return;
                        setTimes([]);
                        setError('');
                    }}>
                    Reset timing
                </Button>
                {complete ? (
                    <Button variant="highlight" className="ml-auto" onClick={download}>
                        Export .lrc
                    </Button>
                ) : (
                    <Button variant="highlight" className="ml-auto" disabled={!ready || !lines.length} onClick={mark}>
                        Mark line {times.length + 1}
                    </Button>
                )}
            </div>
        </section>
    );
}
