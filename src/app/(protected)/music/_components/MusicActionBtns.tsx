'use client';

import { useCallback, useId, useState } from 'react';

import toast from 'react-hot-toast';

import MusicDownloadPopover from '@/app/(protected)/music/_components/MusicDownloadPopover';
import { Button } from '@/components/ui/Button';
import { useAudioPlayerContext } from '@/contexts/AudioPlayer.context';
import useAudioSourceTrackMapper from '@/hooks/useAudioSourceTrackMapper';
import { T_AudioSourceContext } from '@/lib/types/client.types';
import { buildAudioCacheKey } from '@/lib/utils/audio.cleint.utils';
import { shareUrl } from '@/lib/utils/client.utils';
import cn from '@/lib/utils/cn';

const MusicActionBtns = ({ className, context }: { className?: string; context: T_AudioSourceContext }) => {
    const { setQueue, addToQueue, toggleFadePlay, playbackContext, playing } = useAudioPlayerContext();
    const { isPending, getPlayableTracks } = useAudioSourceTrackMapper();
    const [isQueueing, setIsQueueing] = useState(false);

    const moreOptionsId = useId();
    const downloadPopoverId = useId();

    const isCurrentContext = playbackContext?.id === context?.id && playbackContext?.type === context?.type;
    const isContextPlaying = isCurrentContext && playing;

    const closeMoreOptions = useCallback(() => {
        const el = document.getElementById(moreOptionsId) as (HTMLElement & { hidePopover?: () => void }) | null;
        el?.hidePopover?.();
    }, [moreOptionsId]);

    const closeDownloadPopover = useCallback(() => {
        const el = document.getElementById(downloadPopoverId) as (HTMLElement & { hidePopover?: () => void }) | null;
        el?.hidePopover?.();
    }, [downloadPopoverId]);

    const handlePlay = useCallback(() => {
        if (isCurrentContext) {
            toggleFadePlay();
        } else {
            if (isPending) return;

            getPlayableTracks(context)
                .then((tracks) => {
                    if (!tracks.length) {
                        throw new Error('No valid tracks found. Try Searching instead.');
                    }
                    setQueue(tracks, context, true);
                })
                .catch((err) => {
                    console.error(err);
                    toast.error(err.message || 'Failed to load tracks');
                });
        }
    }, [isCurrentContext, toggleFadePlay, isPending, getPlayableTracks, setQueue, context]);

    const handleAddToQueue = useCallback(async () => {
        closeMoreOptions();
        if (isQueueing || isPending) return;

        setIsQueueing(true);
        const toastId = toast.loading(`Adding ${context.type} to queue...`);
        try {
            const tracks = await getPlayableTracks(context);
            if (!tracks.length) {
                throw new Error('No playable tracks found to add.');
            }
            addToQueue(tracks, playbackContext ? null : context);
            toast.success(`Added ${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'} to queue`, { id: toastId });
        } catch (err) {
            toast.error((err as Error)?.message || 'Failed to add to queue', { id: toastId });
        } finally {
            setIsQueueing(false);
        }
    }, [closeMoreOptions, isQueueing, isPending, getPlayableTracks, context, addToQueue, playbackContext]);

    const removeCachedData = useCallback(() => {
        closeMoreOptions();
        const cacheKey = buildAudioCacheKey(context);
        localStorage.removeItem(cacheKey);
        toast.success('Cache cleared');
    }, [context, closeMoreOptions]);

    return (
        <div className={cn('mx-auto flex items-end justify-center gap-x-6 px-4 sm:justify-between', className)}>
            <Button title="Share" icon="share" aria-label="Share" onClick={() => shareUrl({ url: window.location.href })} />

            <Button
                onClick={handlePlay}
                icon={isPending ? 'loading' : isContextPlaying ? 'pause' : 'play'}
                aria-label={isContextPlaying ? 'Pause' : 'Play'}
                title={isContextPlaying ? 'Pause' : 'Play'}
                variant="highlight"
                size="2xl"
                disabled={isPending}
            />

            <Button popoverTarget={moreOptionsId} aria-label="More Options" icon="moreDots" iconClassName="rotate-90" />

            <div
                id={moreOptionsId}
                popover="auto"
                className="bg-tertiary text-text-secondary absolute inset-auto mr-1 rounded-xl border shadow-lg [position-area:left_span-top]">
                <ul className="divide-y">
                    <li>
                        <button
                            type="button"
                            disabled={isQueueing || isPending}
                            onClick={handleAddToQueue}
                            className="hover:bg-highlight hover:text-on-highlight flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-sm capitalize disabled:opacity-50">
                            Add {context.type} to Queue
                        </button>
                    </li>
                    <li>
                        <button
                            type="button"
                            onClick={removeCachedData}
                            className="hover:bg-highlight hover:text-on-highlight block w-full cursor-pointer px-4 py-2 text-left text-sm capitalize">
                            Remove Cached Data
                        </button>
                    </li>
                    <li>
                        <button
                            type="button"
                            popoverTarget={downloadPopoverId}
                            className="hover:bg-highlight hover:text-on-highlight block w-full cursor-pointer px-4 py-2 text-left text-sm capitalize">
                            Download {context.type}
                        </button>
                    </li>
                </ul>
            </div>

            <MusicDownloadPopover
                id={downloadPopoverId}
                onClose={closeDownloadPopover}
                context={context}
                popover="auto"
                className="mr-1 [position-area:left_span-top]"
            />
        </div>
    );
};

export const MusicActionBtnsSkeleton = ({ className }: { className?: string }) => (
    <div className={cn('mx-auto flex animate-pulse items-end justify-center gap-x-6 px-4 sm:justify-between', className)}>
        <div className="bg-secondary size-9 rounded-full" />
        <div className="bg-secondary size-14 rounded-full" />
        <div className="bg-secondary size-9 rounded-full" />
    </div>
);

export default MusicActionBtns;
