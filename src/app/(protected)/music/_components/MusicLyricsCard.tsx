'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import Icon from '@/components/ui/Icon';
import { LYRICS_UNAVAILABLE_MESSAGES } from '@/constants/client.constants';
import API_ROUTES from '@/constants/routes/api.routes';
import { useAudioPlayerContext } from '@/contexts/AudioPlayer.context';
import { useClickOutside } from '@/hooks/useClickOutside';
import useSafeApiCall from '@/hooks/useSafeApiCall';
import { copyToClipboard } from '@/lib/utils/client.utils';
import cn from '@/lib/utils/cn';

type Props = {
    className?: string;
    onClose: () => void;
    contentOnly?: boolean;
    disableClickOutside?: boolean;
};

type LyricLine = {
    time: number;
    text: string;
};

const parseLyrics = (lyricsText: string): LyricLine[] => {
    const regex = /\[(\d{2}):(\d{2})\.(\d{2})\]\s?(.*)/g;
    const lines: LyricLine[] = [];
    let match;

    while ((match = regex.exec(lyricsText)) !== null) {
        const [, min, sec, ms, text] = match;
        const time = parseInt(min) * 60 + parseInt(sec) + parseInt(ms) / 100;
        lines.push({ time, text });
    }

    return lines;
};

const MusicLyricsCard = ({ className, onClose, contentOnly = false, disableClickOutside = false }: Props) => {
    const { currentTrack, getAudioElement } = useAudioPlayerContext();
    const { isPending, makeApiCall, data } = useSafeApiCall<null, string>();
    const [textSize, setTextSize] = useState(1);
    const [copied, setCopied] = useState(false);
    const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const unavailableMessage = useMemo(() => {
        const key = currentTrack?.id || currentTrack?.title || 'default';
        let hash = 0;
        for (let i = 0; i < key.length; i++) hash = (hash + key.charCodeAt(i)) % LYRICS_UNAVAILABLE_MESSAGES.length;
        return LYRICS_UNAVAILABLE_MESSAGES[hash];
    }, [currentTrack?.id, currentTrack?.title]);

    useEffect(() => {
        return () => {
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
        };
    }, []);

    const handleCopyLyrics = useCallback(async () => {
        if (!data) return;
        const ok = await copyToClipboard(data);
        if (ok) {
            setCopied(true);
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
            copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
        }
    }, [data]);

    const fetchLyrics = useCallback(() => {
        if (!currentTrack) return;

        makeApiCall({
            url: API_ROUTES.LYRICS.GET,
            params: {
                title: currentTrack.title,
                artist: currentTrack.artists,
                album: currentTrack.album,
                duration: currentTrack.duration,
                lyricsOnly: true,
            },
        });
    }, [currentTrack, makeApiCall]);

    const lyricsContainerRef = useRef<HTMLDivElement>(null);
    const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
    const activeIndexRef = useRef<number | null>(null);

    const audio = getAudioElement();

    const parsedLyrics = useMemo(() => (data ? parseLyrics(data) : []), [data]);
    const isSynced = parsedLyrics.length > 0;

    const updateLyricsHighlight = useCallback(() => {
        if (!audio || !isSynced) return;

        const currentTime = audio.currentTime;
        let newIndex = parsedLyrics.findIndex((_, i) => i === parsedLyrics.length - 1 || currentTime < parsedLyrics[i + 1].time);

        if (newIndex === -1) newIndex = parsedLyrics.length - 1;

        if (activeIndexRef.current !== newIndex) {
            // Clear previous highlight
            if (activeIndexRef.current !== null) {
                const prevEl = lineRefs.current[activeIndexRef.current];
                prevEl?.classList.remove('text-highlight', 'text-[calc(0.25rem+var(--lyric-font-size))]', 'font-semibold');
            }

            // Add highlight to current
            const currentEl = lineRefs.current[newIndex];
            currentEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            currentEl?.classList.add('text-highlight', 'text-[calc(0.25rem+var(--lyric-font-size))]', 'font-semibold');

            activeIndexRef.current = newIndex;
        }
    }, [audio, isSynced, parsedLyrics]);

    useEffect(() => {
        fetchLyrics();
    }, [fetchLyrics]);

    useEffect(() => {
        activeIndexRef.current = null;
        lineRefs.current = [];
    }, [parsedLyrics]);

    useEffect(() => {
        if (!audio || !isSynced) return;

        audio.addEventListener('timeupdate', updateLyricsHighlight);
        return () => audio.removeEventListener('timeupdate', updateLyricsHighlight);
    }, [audio, updateLyricsHighlight, isSynced]);

    useClickOutside({
        targets: [lyricsContainerRef],
        onClickOutside: onClose,
        disabled: disableClickOutside,
    });

    const changeTextSize = () => {
        setTextSize((prev) => {
            if (prev >= 4) return 0.5;
            if (prev === 0.5) return 1;
            return prev + 1;
        });
    };

    return (
        <Card
            id="lyrics-card"
            role="dialog"
            aria-label="Music lyrics"
            className={cn('absolute inset-auto z-50 gap-4', className)}
            ref={lyricsContainerRef}>
            {!contentOnly ? (
                <CardHeader className="p-4">
                    <CardTitle className="font-alegreya tracking-wide">Lyrics</CardTitle>
                    <CardDescription className="truncate text-xs">
                        {currentTrack?.title} - {currentTrack?.artists}
                    </CardDescription>
                    <CardAction className="flex items-center gap-1.5">
                        {data && (
                            <Button
                                size="sm"
                                variant={copied ? 'success' : 'secondary'}
                                icon={copied ? 'success' : 'copy'}
                                title={copied ? 'Copied!' : 'Copy lyrics'}
                                aria-label={copied ? 'Copied lyrics' : 'Copy lyrics'}
                                onClick={handleCopyLyrics}
                            />
                        )}
                        <Button size="sm" aria-label="Change text size" onClick={changeTextSize}>
                            {textSize}
                        </Button>
                        <Button size="sm" icon="close" title="Close lyrics" aria-label="Close lyrics" onClick={onClose} />
                    </CardAction>
                </CardHeader>
            ) : (
                <div className="absolute top-4 right-4 z-80 flex items-center gap-2 sm:top-6">
                    {data && (
                        <Button
                            size="sm"
                            variant={copied ? 'success' : 'secondary'}
                            icon={copied ? 'success' : 'copy'}
                            title={copied ? 'Copied!' : 'Copy lyrics'}
                            aria-label={copied ? 'Copied lyrics' : 'Copy lyrics'}
                            onClick={handleCopyLyrics}
                        />
                    )}
                    <Button size="sm" aria-label="Change text size" onClick={changeTextSize}>
                        {textSize}
                    </Button>
                </div>
            )}

            <CardContent
                style={{ '--lyric-font-size': `${0.5 + textSize * 0.5}rem`, '--lyric-line-height': `${textSize * 0.5}rem` } as React.CSSProperties}
                className={cn(
                    'sm:scrollbar-thin relative h-full flex-1 space-y-(--lyric-line-height) overflow-y-auto overscroll-contain px-4 py-8 text-(length:--lyric-font-size)'
                )}>
                {isPending ? (
                    <Icon icon="loading" className="text-highlight mx-auto size-20 shrink-0" />
                ) : data ? (
                    isSynced ? (
                        parsedLyrics.map((line, index) => (
                            <div
                                key={index}
                                ref={(el) => {
                                    lineRefs.current[index] = el;
                                }}
                                className="text-center transition-all duration-300 ease-in-out">
                                {line.text}
                            </div>
                        ))
                    ) : (
                        <div className="text-center whitespace-pre-wrap">{data}</div>
                    )
                ) : (
                    <div className="text-center">{unavailableMessage}</div>
                )}
            </CardContent>
        </Card>
    );
};

export default memo(MusicLyricsCard);
