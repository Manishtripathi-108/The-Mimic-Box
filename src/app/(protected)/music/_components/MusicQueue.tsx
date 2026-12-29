'use client';

import { memo, useCallback, useId, useRef, useState } from 'react';

import Image from 'next/image';

import toast from 'react-hot-toast';
import { InView } from 'react-intersection-observer';

import MusicDownloadPopover from '@/app/(protected)/music/_components/MusicDownloadPopover';
import { Button } from '@/components/ui/Button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import Icon from '@/components/ui/Icon';
import { IMAGE_FALLBACKS } from '@/constants/common.constants';
import { useAudioPlayerContext } from '@/contexts/AudioPlayer.context';
import { useClickOutside } from '@/hooks/useClickOutside';
import cn from '@/lib/utils/cn';

const ITEMS_PER_BATCH = 30;

const MusicQueue = ({ className, onClose }: { className?: string; onClose?: () => void }) => {
    const { clearQueue, currentTrack, queue, playing, playTrackById, toggleFadePlay, loadMoreQueueSongs, isLoadingMoreQueue } =
        useAudioPlayerContext();
    const [visibleCount, setVisibleCount] = useState(ITEMS_PER_BATCH);
    const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null);
    const [showDownload, setShowDownload] = useState(false);
    const headingId = useId();
    const total = queue?.length || 0;

    const cardRef = useRef<HTMLDivElement>(null);
    useClickOutside({
        targets: [cardRef],
        onClickOutside: onClose || (() => {}),
    });

    const loadMoreItems = useCallback(() => {
        if (visibleCount < total) setVisibleCount((prev) => Math.min(prev + ITEMS_PER_BATCH, total));
    }, [total, visibleCount]);

    const handleLoadMoreSongs = useCallback(async () => {
        if (isLoadingMoreQueue) return;
        const added = await loadMoreQueueSongs(currentTrack?.id, 20);
        if (added > 0) {
            toast.success(`Added ${added} new songs to queue`);
        } else {
            toast('No more new songs found right now');
        }
    }, [isLoadingMoreQueue, loadMoreQueueSongs, currentTrack?.id]);

    return (
        <Card
            ref={cardRef}
            role="dialog"
            aria-labelledby={headingId}
            aria-modal="false"
            className={cn('absolute inset-auto z-50 gap-0', className)}>
            <CardHeader className="shadow-raised-xs flex items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                    <CardTitle id={headingId} className="font-alegreya tracking-wide">
                        Music Queue
                    </CardTitle>
                    <CardDescription className="text-text-secondary font-mono text-xs tabular-nums">
                        {total} {total === 1 ? 'song' : 'songs'}
                    </CardDescription>
                </div>
                <CardAction className="relative flex shrink-0 items-center gap-1.5">
                    {total > 0 && (
                        <>
                            <Button
                                size="sm"
                                variant="secondary"
                                icon={isLoadingMoreQueue ? 'loading' : 'plus'}
                                disabled={isLoadingMoreQueue}
                                title="Load more songs into queue"
                                aria-label="Load more songs into queue"
                                onClick={handleLoadMoreSongs}
                            />
                            <Button
                                size="sm"
                                variant="secondary"
                                icon="download"
                                active={showDownload}
                                title="Download entire queue"
                                aria-label="Download entire queue"
                                className="ignore-onClickOutside"
                                onClick={() => setShowDownload((prev) => !prev)}
                            />
                            <Button
                                size="sm"
                                variant="secondary"
                                icon="trash"
                                title="Clear Queue"
                                aria-label="Clear the music queue"
                                onClick={clearQueue}
                            />
                        </>
                    )}
                    <Button size="sm" title="Close Queue" aria-label="Close the music queue" icon="close" onClick={onClose} />

                    {showDownload && (
                        <MusicDownloadPopover
                            downloadQueue
                            onClose={() => setShowDownload(false)}
                            className="top-full right-0 z-110 mt-2"
                        />
                    )}
                </CardAction>
            </CardHeader>

            {!queue || queue.length === 0 ? (
                <CardContent className="flex h-36 items-center justify-center p-4">
                    <p className="text-text-secondary text-center text-sm">Your music queue is empty. Start playing some tracks to see them here!</p>
                </CardContent>
            ) : (
                <CardContent ref={setScrollRoot} className="sm:scrollbar-thin h-full flex-1 space-y-2 overflow-y-auto overscroll-contain p-4">
                    {queue.slice(0, visibleCount).map((track, idx) => {
                        const isCurrent = track.id === currentTrack?.id;
                        return (
                            <div
                                key={`${track.id}-${idx}`}
                                className={`from-secondary to-tertiary text-text-secondary shadow-floating-xs flex items-center gap-2 rounded-xl bg-linear-120 p-2 transition-transform hover:scale-101 ${
                                    isCurrent ? 'ring-highlight/40 ring-1' : ''
                                }`}>
                                <button
                                    type="button"
                                    onClick={() => (isCurrent ? toggleFadePlay() : playTrackById(track.id))}
                                    aria-label={isCurrent && playing ? `Pause ${track.title}` : `Play ${track.title}`}
                                    className="hover:text-text-primary size-6 shrink-0 cursor-pointer transition-colors">
                                    <Icon icon={isCurrent && playing ? 'pause' : 'play'} />
                                </button>

                                <div className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden">
                                    <Image
                                        src={track.covers?.[0]?.url || IMAGE_FALLBACKS.AUDIO_COVER}
                                        alt={`Album cover for ${track.title || 'Unknown Title'}`}
                                        width={40}
                                        height={40}
                                        className="size-9 shrink-0 rounded-md object-cover"
                                    />

                                    <div className="min-w-0 flex-1">
                                        <p
                                            className={`truncate text-sm ${isCurrent ? 'text-highlight font-bold' : 'text-text-primary'}`}
                                            title={track.title}>
                                            {track.title}
                                        </p>
                                        <p className="text-text-secondary truncate text-xs" title={track.artists}>
                                            {track.artists || 'Unknown Artist'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {visibleCount < total && (
                        <InView
                            as="div"
                            onChange={(inView) => {
                                if (inView) loadMoreItems();
                            }}
                            threshold={0.5}
                            root={scrollRoot}
                            role="status"
                            aria-live="polite"
                            className="text-text-secondary flex items-center justify-center gap-2 py-2 text-center text-sm">
                            <Icon icon="loading" className="text-accent size-8" />
                            <span className="sr-only">Loading more tracks...</span>
                        </InView>
                    )}

                    <div className="pt-2">
                        <Button
                            size="sm"
                            variant="secondary"
                            icon={isLoadingMoreQueue ? 'loading' : 'plus'}
                            disabled={isLoadingMoreQueue}
                            onClick={handleLoadMoreSongs}
                            className="w-full">
                            {isLoadingMoreQueue ? 'Loading similar songs...' : 'Load more songs'}
                        </Button>
                    </div>
                </CardContent>
            )}
        </Card>
    );
};

export default memo(MusicQueue);
