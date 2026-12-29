'use client';

import { useEffect, useRef, useState } from 'react';

import { motion } from 'motion/react';
import toast from 'react-hot-toast';

import { saavnGetRelatedSongs, saavnGetSongSuggestions } from '@/actions/saavn.actions';
import MusicTrackCard from '@/app/(protected)/music/_components/MusicTrackCard';
import MusicTrackCardSkeleton from '@/app/(protected)/music/_components/skeletons/MusicTrackCardSkeleton';
import { Button } from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import APP_ROUTES from '@/constants/routes/app.routes';
import { useAudioPlayerContext } from '@/contexts/AudioPlayer.context';
import { T_SaavnSong } from '@/lib/types/saavn/song.types';
import { saavnSongToPlayerTrack } from '@/lib/utils/audio.cleint.utils';

type Mode = 'suggestions' | 'artist' | 'actor';

const MODES: { key: Mode; label: string }[] = [
    { key: 'suggestions', label: 'Similar' },
    { key: 'artist', label: 'By Artist' },
    { key: 'actor', label: 'By Actor' },
];

const MusicSongSuggestions = ({ trackId, limit = 12 }: { trackId: string; limit?: number }) => {
    const [mode, setMode] = useState<Mode>('suggestions');
    const [songs, setSongs] = useState<T_SaavnSong[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { addToQueue } = useAudioPlayerContext();

    const cacheRef = useRef<Partial<Record<Mode, T_SaavnSong[]>>>({});
    const prevTrackIdRef = useRef(trackId);

    useEffect(() => {
        let activeMode = mode;
        if (prevTrackIdRef.current !== trackId) {
            prevTrackIdRef.current = trackId;
            cacheRef.current = {};
            if (mode !== 'suggestions') {
                setMode('suggestions');
                return;
            }
            activeMode = 'suggestions';
        }

        const cached = cacheRef.current[activeMode];
        if (cached) {
            setSongs(cached);
            setLoading(false);
            setError(null);
            return;
        }

        let cancelled = false;
        setLoading(true);
        setError(null);

        const request =
            activeMode === 'suggestions' ? saavnGetSongSuggestions(trackId, limit) : saavnGetRelatedSongs(trackId, activeMode, limit);

        request
            .then((res) => {
                if (cancelled) return;
                if (res.success && Array.isArray(res.payload)) {
                    const filtered = res.payload.filter((s) => s.id !== trackId);
                    cacheRef.current[activeMode] = filtered;
                    setSongs(filtered);
                } else {
                    setSongs([]);
                    setError(res.message || 'Could not load related songs.');
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setSongs([]);
                    setError('Could not load related songs.');
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [trackId, limit, mode]);

    const handleQueueAll = () => {
        const playable = songs.filter((s) => s.downloadUrl?.length).map(saavnSongToPlayerTrack);
        if (!playable.length) {
            toast.error('No playable songs available.');
            return;
        }
        addToQueue(playable, { id: trackId, type: 'track', source: 'saavn' });
        toast.success(`Added ${playable.length} songs to queue`);
    };

    return (
        <section className="mx-auto mt-10 w-full max-w-4xl space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-text-secondary text-xs font-semibold tracking-wider uppercase">Up next</p>
                    <h2 className="text-text-primary text-xl font-bold tracking-tight sm:text-2xl">Related songs</h2>
                </div>
                {!loading && songs.length > 0 && (
                    <Button variant="secondary" size="sm" icon="musicQueue" onClick={handleQueueAll}>
                        Add all to queue
                    </Button>
                )}
            </div>

            <div role="tablist" aria-label="Related songs filter" className="border-border/50 flex gap-1 overflow-x-auto border-b pb-2">
                {MODES.map((tab) => {
                    const isActive = mode === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setMode(tab.key)}
                            className={`relative cursor-pointer rounded-xl px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors active:scale-[0.97] ${
                                isActive ? 'text-on-highlight' : 'text-text-secondary hover:text-text-primary'
                            }`}>
                            {isActive && (
                                <motion.span
                                    layoutId="related-songs-active-tab"
                                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                    className="bg-highlight absolute inset-0 -z-10 rounded-xl"
                                />
                            )}
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {loading ? (
                <div className="grid w-full gap-2">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <MusicTrackCardSkeleton key={idx} />
                    ))}
                </div>
            ) : error ? (
                <div className="text-text-secondary bg-secondary/40 flex items-center gap-2 rounded-2xl border border-dashed p-5 text-sm">
                    <Icon icon="infoOutlined" className="size-5 shrink-0" />
                    <span>{error}</span>
                </div>
            ) : songs.length === 0 ? (
                <div className="text-text-secondary bg-secondary/30 rounded-2xl border border-dashed p-6 text-center text-sm">
                    No related songs found for this selection.
                </div>
            ) : (
                <div className="grid w-full gap-2">
                    {songs.map((song, idx) => (
                        <MusicTrackCard
                            key={`${song.id}-${idx}`}
                            id={song.id}
                            title={song.name}
                            link={APP_ROUTES.MUSIC.JS.TRACKS(song.id)}
                            duration_ms={(song.duration || 0) * 1000}
                            imageUrl={song.image?.[1]?.url}
                            artists={
                                song.artists?.primary?.map((artist) => ({
                                    id: artist.id,
                                    name: artist.name,
                                    link: APP_ROUTES.MUSIC.JS.ARTISTS(artist.id),
                                })) || []
                            }
                            album={
                                song.album?.id
                                    ? {
                                          id: song.album.id,
                                          name: song.album.name || 'Unknown Album',
                                          link: APP_ROUTES.MUSIC.JS.ALBUMS(song.album.id),
                                      }
                                    : undefined
                            }
                            context={{ type: 'track', id: song.id, source: 'saavn' }}
                        />
                    ))}
                </div>
            )}
        </section>
    );
};

export default MusicSongSuggestions;
