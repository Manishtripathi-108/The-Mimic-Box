'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';

import MusicDurationSlider from '@/app/(protected)/music/_components/MusicDurationSlider';
import { Button } from '@/components/ui/Button';
import { IMAGE_FALLBACKS } from '@/constants/common.constants';
import APP_ROUTES from '@/constants/routes/app.routes';
import { useAudioPlayerContext } from '@/contexts/AudioPlayer.context';
import useHistoryOverlay from '@/hooks/useHistoryOverlay';
import cn from '@/lib/utils/cn';
import { formatTimeDuration } from '@/lib/utils/core.utils';

// Lazy-loaded overlays
const MusicDownloadPopover = dynamic(() => import('@/app/(protected)/music/_components/MusicDownloadPopover'), { ssr: false });
const MusicQueue = dynamic(() => import('@/app/(protected)/music/_components/MusicQueue'), { ssr: false });
const MusicLyricsCard = dynamic(() => import('@/app/(protected)/music/_components/MusicLyricsCard'), { ssr: false });

const MusicPlayer = ({ className, onClose }: { className?: string; onClose: () => void }) => {
    const lyricsOverlay = useHistoryOverlay('player-lyrics', { hash: 'player-lyrics', lockScroll: true });
    const queueOverlay = useHistoryOverlay('player-queue', { hash: 'player-queue', lockScroll: true });
    const downloadOverlay = useHistoryOverlay('player-download', { hash: 'player-download', lockScroll: true });
    const infoOverlay = useHistoryOverlay('player-info', { hash: 'player-info', lockScroll: true });

    const {
        currentTrack,
        volume,
        muted,
        playing,
        loading,
        loop,
        isShuffled,
        toggleFadePlay,
        toggleMute,
        toggleLoop,
        toggleShuffle,
        playNext,
        playPrevious,
    } = useAudioPlayerContext();

    if (!currentTrack) return null;

    const coverImage = currentTrack?.covers?.[2]?.url || IMAGE_FALLBACKS.AUDIO_COVER;
    const smallCover = currentTrack?.covers?.[0]?.url || IMAGE_FALLBACKS.AUDIO_COVER;

    return (
        <section
            aria-label="Music Player"
            className={cn(
                'bg-primary text-text-secondary fixed inset-0 z-100 mx-auto flex h-dvh w-full flex-col overflow-hidden overscroll-contain sm:z-70',
                className
            )}>
            {/* Header */}
            <header className="bg-secondary relative flex items-center justify-between p-4">
                <Button className="rounded-xl" icon="leftArrow" aria-label="Go Back" onClick={onClose} />
                <h1 className="text-lg font-medium">Now Playing</h1>
                <Button
                    className="ignore-onClickOutside rounded-xl"
                    icon="info"
                    active={infoOverlay.isOpen}
                    aria-label="Track Info"
                    onClick={infoOverlay.toggle}
                />
                {infoOverlay.isOpen && (
                    <div
                        role="dialog"
                        aria-label="Track information"
                        className="bg-tertiary shadow-floating-md absolute top-full right-4 z-110 mt-2 w-72 space-y-2 rounded-xl border p-4 text-sm">
                        <div className="flex items-start justify-between gap-2">
                            <h2 className="text-text-primary line-clamp-2 font-semibold">{currentTrack.title || 'Unknown Title'}</h2>
                            <Button size="sm" icon="close" aria-label="Close track info" onClick={infoOverlay.close} />
                        </div>
                        <p className="text-text-secondary">
                            <span className="text-text-primary font-medium">Artist:</span> {currentTrack.artists || 'Unknown Artist'}
                        </p>
                        {currentTrack.album && (
                            <p className="text-text-secondary">
                                <span className="text-text-primary font-medium">Album:</span> {currentTrack.album}
                            </p>
                        )}
                        {currentTrack.duration != null && currentTrack.duration > 0 && (
                            <p className="text-text-secondary">
                                <span className="text-text-primary font-medium">Duration:</span>{' '}
                                {formatTimeDuration(currentTrack.duration * 1000, 'minutes')}
                            </p>
                        )}
                        {currentTrack.id && (
                            <Link
                                href={APP_ROUTES.MUSIC.JS.TRACKS(currentTrack.id)}
                                onClick={onClose}
                                className="text-highlight inline-block pt-1 text-xs font-medium underline-offset-2 hover:underline">
                                View Track Page →
                            </Link>
                        )}
                    </div>
                )}
            </header>

            {/* Album Art */}
            <div className="flex items-center justify-center py-4 sm:flex-1">
                {lyricsOverlay.isOpen ? (
                    <MusicLyricsCard
                        contentOnly
                        disableClickOutside
                        onClose={lyricsOverlay.close}
                        className="relative h-75 w-full bg-transparent p-0 shadow-none sm:-mt-20 sm:h-150"
                    />
                ) : (
                    <Image
                        src={coverImage}
                        width={300}
                        height={300}
                        onClick={lyricsOverlay.toggle}
                        className="shadow-floating-md aspect-square cursor-pointer rounded-xl border object-cover sm:size-108"
                        alt={currentTrack?.title || 'Album Art'}
                        priority
                    />
                )}
            </div>

            {/* Song Info + Progress */}
            <div className="bg-secondary rounded-t-2xl p-2 sm:hidden">
                <div className="shadow-pressed-xs mb-1 flex min-w-0 flex-1 items-center gap-2 rounded-xl border p-1">
                    <Image
                        src={smallCover}
                        alt={currentTrack?.title || 'Album Cover'}
                        width={40}
                        height={40}
                        className="size-12 rounded-lg border object-cover"
                        priority
                    />
                    <div className="min-w-0">
                        <h2 className="text-text-primary line-clamp-1 text-base font-semibold" title={currentTrack?.title}>
                            {currentTrack?.title || 'Unknown Title'}
                        </h2>
                        <p className="line-clamp-1 text-xs">{currentTrack?.artists || 'Unknown Artist'}</p>
                    </div>
                </div>

                <MusicDurationSlider className="mx-2 my-3 flex items-center gap-3 text-xs" aria-label="Track Progress" />
            </div>

            {/* Controls */}
            <div className="bg-secondary mt-1 flex h-full items-center p-4 sm:hidden">
                <div className="flex w-full justify-around">
                    {/* Left column: Shuffle + Loop */}
                    <div className="flex flex-col items-center justify-between">
                        <Button
                            size="xl"
                            active={isShuffled}
                            onClick={toggleShuffle}
                            aria-pressed={isShuffled}
                            aria-label="Toggle Shuffle"
                            icon={isShuffled ? 'shuffle' : 'shuffleOff'}
                            className={isShuffled ? 'text-highlight' : ''}
                        />
                        <Button
                            size="xl"
                            active={loop}
                            onClick={toggleLoop}
                            aria-pressed={loop}
                            aria-label="Toggle Loop"
                            icon={loop ? 'repeatOne' : 'repeat'}
                            className={loop ? 'text-highlight' : ''}
                        />
                    </div>

                    {/* Center: Play controls */}
                    <div className="bg-tertiary relative grid aspect-square max-w-60 flex-1 place-items-center rounded-full p-2">
                        {/* Download */}
                        <Button
                            variant="ghost"
                            onClick={downloadOverlay.toggle}
                            aria-label="Download"
                            icon="download"
                            active={downloadOverlay.isOpen}
                            className="ignore-onClickOutside"
                        />
                        {downloadOverlay.isOpen && <MusicDownloadPopover onClose={downloadOverlay.close} downloadCurrent className="bottom-full z-100" />}

                        {/* Play/Pause row */}
                        <div className="flex w-full items-center justify-between py-1">
                            <Button onClick={playPrevious} variant="ghost" aria-label="Previous Track" icon="previous" />
                            <div className="bg-secondary flex items-center justify-center rounded-full p-2">
                                <Button
                                    onClick={() => toggleFadePlay()}
                                    variant="highlight"
                                    size="3xl"
                                    aria-label={playing ? 'Pause' : 'Play'}
                                    icon={loading ? 'loading' : playing ? 'pause' : 'play'}
                                />
                            </div>
                            <Button onClick={playNext} variant="ghost" aria-label="Next Track" icon="next" />
                        </div>

                        {/* Mute */}
                        <Button
                            variant="ghost"
                            onClick={toggleMute}
                            aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
                            icon={muted || volume === 0 ? 'volumeOff' : 'volumeLoud'}
                            className={muted || volume === 0 ? 'text-highlight' : ''}
                        />
                    </div>

                    {/* Right column: Queue + Lyrics */}
                    <div className="flex flex-col items-center justify-between">
                        <Button
                            size="xl"
                            onClick={queueOverlay.toggle}
                            aria-label="Open Queue"
                            icon="musicQueue"
                            active={queueOverlay.isOpen}
                            className="ignore-onClickOutside"
                        />
                        <Button
                            size="xl"
                            onClick={lyricsOverlay.toggle}
                            aria-label="Open Lyrics"
                            icon="lyrics"
                            active={lyricsOverlay.isOpen}
                            className={`ignore-onClickOutside ${lyricsOverlay.isOpen ? 'text-highlight' : ''}`}
                        />
                    </div>
                </div>
            </div>

            {/* Overlays */}
            {queueOverlay.isOpen && <MusicQueue onClose={queueOverlay.close} className="fixed inset-0 z-100" />}
        </section>
    );
};

export default MusicPlayer;
