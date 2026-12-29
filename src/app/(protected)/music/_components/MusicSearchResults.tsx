'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { motion } from 'motion/react';

import { saavnSearchAlbums, saavnSearchArtists, saavnSearchPlaylists, saavnSearchSongs } from '@/actions/saavn.actions';
import MusicTrackCard from '@/app/(protected)/music/_components/MusicTrackCard';
import MusicTrackCardSkeleton from '@/app/(protected)/music/_components/skeletons/MusicTrackCardSkeleton';
import Icon from '@/components/ui/Icon';
import APP_ROUTES from '@/constants/routes/app.routes';
import { T_SaavnSearchAlbum } from '@/lib/types/saavn/albums.types';
import { T_SaavnSearchArtist, T_SaavnSearchPlaylist, T_SaavnSearchSong } from '@/lib/types/saavn/search.types';

type Tab = 'songs' | 'albums' | 'artists' | 'playlists';

const TABS: { key: Tab; label: string }[] = [
    { key: 'songs', label: 'Songs' },
    { key: 'albums', label: 'Albums' },
    { key: 'artists', label: 'Artists' },
    { key: 'playlists', label: 'Playlists' },
];

const SUGGESTED_SEARCHES = ['Arijit Singh', 'Pritam', 'A.R. Rahman', 'Lo-fi Chill', 'Bollywood 2000s', 'Anirudh', 'Shreya Ghoshal', 'Indie Hindi'];

const GridSkeleton = ({ rounded = false }: { rounded?: boolean }) => (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="bg-secondary/60 flex flex-col gap-3 rounded-2xl p-3">
                <div className={`bg-primary/70 aspect-square w-full animate-pulse ${rounded ? 'rounded-full' : 'rounded-xl'}`} />
                <div className="space-y-1.5">
                    <div className="bg-primary/70 h-3.5 w-3/4 animate-pulse rounded" />
                    <div className="bg-primary/50 h-3 w-1/2 animate-pulse rounded" />
                </div>
            </div>
        ))}
    </div>
);

const MusicSearchResults = () => {
    const searchParams = useSearchParams();
    const router = useRouter();
    const query = searchParams.get('q') || '';

    const [activeTab, setActiveTab] = useState<Tab>('songs');
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);
    const requestIdRef = useRef(0);

    const [songs, setSongs] = useState<T_SaavnSearchSong | null>(null);
    const [albums, setAlbums] = useState<T_SaavnSearchAlbum | null>(null);
    const [artists, setArtists] = useState<T_SaavnSearchArtist | null>(null);
    const [playlists, setPlaylists] = useState<T_SaavnSearchPlaylist | null>(null);

    useEffect(() => {
        setSongs(null);
        setAlbums(null);
        setArtists(null);
        setPlaylists(null);
        setError(null);
    }, [query]);

    const fetchResults = useCallback(
        (tab: Tab, searchQuery: string) => {
            if (!searchQuery.trim()) return;

            const reqId = ++requestIdRef.current;
            setError(null);

            startTransition(async () => {
                switch (tab) {
                    case 'songs': {
                        const res = await saavnSearchSongs({ query: searchQuery, limit: 30 });
                        if (reqId !== requestIdRef.current) return;
                        if (res.success) setSongs(res.payload);
                        else setError(res.message || 'Failed to search songs.');
                        break;
                    }
                    case 'albums': {
                        const res = await saavnSearchAlbums({ query: searchQuery, limit: 30 });
                        if (reqId !== requestIdRef.current) return;
                        if (res.success) setAlbums(res.payload);
                        else setError(res.message || 'Failed to search albums.');
                        break;
                    }
                    case 'artists': {
                        const res = await saavnSearchArtists({ query: searchQuery, limit: 30 });
                        if (reqId !== requestIdRef.current) return;
                        if (res.success) setArtists(res.payload);
                        else setError(res.message || 'Failed to search artists.');
                        break;
                    }
                    case 'playlists': {
                        const res = await saavnSearchPlaylists({ query: searchQuery, limit: 30 });
                        if (reqId !== requestIdRef.current) return;
                        if (res.success) setPlaylists(res.payload);
                        else setError(res.message || 'Failed to search playlists.');
                        break;
                    }
                }
            });
        },
        [startTransition]
    );

    useEffect(() => {
        if (query) fetchResults(activeTab, query);
    }, [query, activeTab, fetchResults]);

    const activeCount =
        activeTab === 'songs'
            ? songs?.results.length
            : activeTab === 'albums'
              ? albums?.results.length
              : activeTab === 'artists'
                ? artists?.results.length
                : playlists?.results.length;

    if (!query) {
        return (
            <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-8">
                <div className="space-y-2">
                    <h1 className="text-text-primary text-2xl font-bold tracking-tight sm:text-3xl">Search JioSaavn</h1>
                    <p className="text-text-secondary max-w-[60ch] text-sm sm:text-base">
                        Start typing in the bar above to filter live results across songs, albums, artists, and playlists.
                    </p>
                </div>

                <div className="space-y-3">
                    <p className="text-text-secondary text-xs font-semibold tracking-wider uppercase">Suggested searches</p>
                    <div className="flex flex-wrap gap-2">
                        {SUGGESTED_SEARCHES.map((term) => (
                            <button
                                key={term}
                                type="button"
                                onClick={() => router.replace(APP_ROUTES.MUSIC.JS.SEARCH(term), { scroll: false })}
                                className="bg-secondary hover:bg-highlight hover:text-on-highlight text-text-primary cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-all active:scale-[0.97]">
                                {term}
                            </button>
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="mx-auto flex w-full max-w-7xl flex-col gap-6">
            {/* Header */}
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-text-secondary text-xs font-semibold tracking-wider uppercase">Search results</p>
                    <h1 className="text-text-primary truncate text-2xl font-bold tracking-tight sm:text-3xl">&ldquo;{query}&rdquo;</h1>
                </div>
                {!isPending && activeCount != null && (
                    <span className="text-text-secondary font-mono text-xs tabular-nums">
                        {activeCount} {activeCount === 1 ? 'item' : 'items'}
                    </span>
                )}
            </header>

            {/* Tabs with shared layoutId indicator */}
            <nav aria-label="Search categories" className="border-border/50 flex gap-1 overflow-x-auto border-b pb-2">
                {TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`relative cursor-pointer rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors active:scale-[0.97] ${
                                isActive ? 'text-on-highlight' : 'text-text-secondary hover:text-text-primary'
                            }`}>
                            {isActive && (
                                <motion.span
                                    layoutId="music-search-active-tab"
                                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                    className="bg-highlight absolute inset-0 -z-10 rounded-xl"
                                />
                            )}
                            {tab.label}
                        </button>
                    );
                })}
            </nav>

            {/* Content */}
            <div className="min-h-[260px]">
                {isPending ? (
                    activeTab === 'songs' ? (
                        <div className="grid w-full gap-2">
                            {Array.from({ length: 8 }).map((_, idx) => (
                                <MusicTrackCardSkeleton key={idx} />
                            ))}
                        </div>
                    ) : (
                        <GridSkeleton rounded={activeTab === 'artists'} />
                    )
                ) : error ? (
                    <div className="text-danger bg-secondary/40 flex h-44 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed text-center">
                        <Icon icon="warning" className="size-9" />
                        <p className="text-sm font-medium">{error}</p>
                    </div>
                ) : (
                    <>
                        {activeTab === 'songs' && <SongsTab songs={songs} />}
                        {activeTab === 'albums' && <AlbumsTab albums={albums} />}
                        {activeTab === 'artists' && <ArtistsTab artists={artists} />}
                        {activeTab === 'playlists' && <PlaylistsTab playlists={playlists} />}
                    </>
                )}
            </div>
        </section>
    );
};

/* ---------------------------------- Songs --------------------------------- */
const SongsTab = ({ songs }: { songs: T_SaavnSearchSong | null }) => {
    if (!songs || songs.results.length === 0) return <EmptyState message="No songs found for this query." />;

    return (
        <div className="grid w-full gap-2">
            {songs.results.map((track, idx) => (
                <MusicTrackCard
                    key={`${track.id}-${idx}`}
                    id={track.id}
                    title={track.name}
                    link={APP_ROUTES.MUSIC.JS.TRACKS(track.id)}
                    duration_ms={(track.duration || 0) * 1000}
                    imageUrl={track.image?.[1]?.url}
                    artists={track.artists.primary.map((artist) => ({
                        id: artist.id,
                        name: artist.name,
                        link: APP_ROUTES.MUSIC.JS.ARTISTS(artist.id),
                    }))}
                    album={
                        track.album?.id
                            ? {
                                  id: track.album.id,
                                  name: track.album.name || 'Unknown Album',
                                  link: APP_ROUTES.MUSIC.JS.ALBUMS(track.album.id),
                              }
                            : undefined
                    }
                    context={{ type: 'track', id: track.id, source: 'saavn' }}
                />
            ))}
        </div>
    );
};

/* --------------------------------- Albums --------------------------------- */
const AlbumsTab = ({ albums }: { albums: T_SaavnSearchAlbum | null }) => {
    if (!albums || albums.results.length === 0) return <EmptyState message="No albums found for this query." />;

    return (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {albums.results.map((album) => (
                <Link
                    key={album.id}
                    href={APP_ROUTES.MUSIC.JS.ALBUMS(album.id)}
                    className="from-secondary to-tertiary group shadow-floating-xs flex flex-col gap-3 rounded-2xl bg-linear-120 from-15% to-85% p-3 transition-transform hover:scale-[1.02] active:scale-[0.98]">
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl">
                        {album.image?.[2]?.url ? (
                            <Image src={album.image[2].url} alt={album.name} fill sizes="(max-width: 640px) 50vw, 20vw" className="object-cover" />
                        ) : (
                            <div className="bg-secondary flex size-full items-center justify-center">
                                <Icon icon="audio" className="text-text-secondary size-10" />
                            </div>
                        )}
                    </div>
                    <div className="min-w-0">
                        <p className="text-text-primary truncate text-sm font-semibold">{album.name}</p>
                        <p className="text-text-secondary truncate text-xs">
                            {album.year ? `${album.year} · ` : ''}
                            {album.artists?.primary?.map((a) => a.name).join(', ') || 'Unknown Artist'}
                        </p>
                    </div>
                </Link>
            ))}
        </div>
    );
};

/* --------------------------------- Artists -------------------------------- */
const ArtistsTab = ({ artists }: { artists: T_SaavnSearchArtist | null }) => {
    if (!artists || artists.results.length === 0) return <EmptyState message="No artists found for this query." />;

    return (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {artists.results.map((artist) => (
                <Link
                    key={artist.id}
                    href={APP_ROUTES.MUSIC.JS.ARTISTS(artist.id)}
                    className="from-secondary to-tertiary group shadow-floating-xs flex flex-col items-center gap-3 rounded-2xl bg-linear-120 from-15% to-85% p-4 transition-transform hover:scale-[1.02] active:scale-[0.98]">
                    <div className="relative aspect-square w-full overflow-hidden rounded-full">
                        {artist.image?.[2]?.url ? (
                            <Image src={artist.image[2].url} alt={artist.name} fill sizes="(max-width: 640px) 50vw, 20vw" className="object-cover" />
                        ) : (
                            <div className="bg-secondary flex size-full items-center justify-center rounded-full">
                                <Icon icon="person" className="text-text-secondary size-10" />
                            </div>
                        )}
                    </div>
                    <p className="text-text-primary w-full truncate text-center text-sm font-semibold">{artist.name}</p>
                </Link>
            ))}
        </div>
    );
};

/* -------------------------------- Playlists ------------------------------- */
const PlaylistsTab = ({ playlists }: { playlists: T_SaavnSearchPlaylist | null }) => {
    if (!playlists || playlists.results.length === 0) return <EmptyState message="No playlists found for this query." />;

    return (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {playlists.results.map((playlist) => (
                <Link
                    key={playlist.id}
                    href={APP_ROUTES.MUSIC.JS.PLAYLISTS(playlist.id)}
                    className="from-secondary to-tertiary group shadow-floating-xs flex flex-col gap-3 rounded-2xl bg-linear-120 from-15% to-85% p-3 transition-transform hover:scale-[1.02] active:scale-[0.98]">
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl">
                        {playlist.image?.[2]?.url ? (
                            <Image
                                src={playlist.image[2].url}
                                alt={playlist.name}
                                fill
                                sizes="(max-width: 640px) 50vw, 20vw"
                                className="object-cover"
                            />
                        ) : (
                            <div className="bg-secondary flex size-full items-center justify-center">
                                <Icon icon="playlist" className="text-text-secondary size-10" />
                            </div>
                        )}
                    </div>
                    <div className="min-w-0">
                        <p className="text-text-primary truncate text-sm font-semibold">{playlist.name}</p>
                        {playlist.songCount != null && <p className="text-text-secondary font-mono text-xs">{playlist.songCount} songs</p>}
                    </div>
                </Link>
            ))}
        </div>
    );
};

/* --------------------------------- Empty ---------------------------------- */
const EmptyState = ({ message }: { message: string }) => (
    <div className="text-text-secondary bg-secondary/30 flex h-44 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed text-center">
        <Icon icon="search" className="size-9 opacity-40" />
        <p className="text-sm">{message}</p>
    </div>
);

export default MusicSearchResults;
