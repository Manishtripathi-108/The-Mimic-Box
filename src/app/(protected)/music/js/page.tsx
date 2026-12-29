import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

import { saavnSearchArtists, saavnSearchPlaylists, saavnSearchSongs } from '@/actions/saavn.actions';
import MusicTrackCard from '@/app/(protected)/music/_components/MusicTrackCard';
import Icon from '@/components/ui/Icon';
import APP_ROUTES from '@/constants/routes/app.routes';

export const metadata: Metadata = {
    title: 'Discover Music',
    description: 'Explore trending songs, curated playlists, and top artists powered by JioSaavn.',
};

const MOOD_CHIPS = [
    'Trending Hindi',
    'Lo-fi Chill',
    'Workout Beats',
    'Bollywood 2000s',
    'Punjabi Hits',
    'Indie Acoustic',
    'Late Night Drive',
    'Classical Fusion',
];

const Page = async () => {
    const [songsResult, playlistsResult, artistsResult] = await Promise.allSettled([
        saavnSearchSongs({ query: 'trending hindi', limit: 8 }),
        saavnSearchPlaylists({ query: 'top hits', limit: 8 }),
        saavnSearchArtists({ query: 'Arijit Singh', limit: 6 }),
    ]);

    const songs = songsResult.status === 'fulfilled' && songsResult.value.success ? songsResult.value.payload.results : [];
    const playlists = playlistsResult.status === 'fulfilled' && playlistsResult.value.success ? playlistsResult.value.payload.results : [];
    const artists = artistsResult.status === 'fulfilled' && artistsResult.value.success ? artistsResult.value.payload.results : [];

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 pb-8">
            {/* Asymmetric left-aligned discovery header */}
            <header className="grid grid-cols-1 items-end gap-6 border-b border-border/50 pb-6 md:grid-cols-[1.4fr_1fr]">
                <div className="space-y-2">
                    <p className="text-highlight text-xs font-semibold tracking-wider uppercase">JioSaavn Discovery</p>
                    <h1 className="text-text-primary text-3xl font-bold tracking-tight sm:text-4xl">Listen without limits</h1>
                    <p className="text-text-secondary max-w-[56ch] text-sm leading-relaxed sm:text-base">
                        Browse curated playlists, jump into trending tracks, or search any song, album, artist, or playlist from the bar above.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2 md:justify-end">
                    {MOOD_CHIPS.map((mood) => (
                        <Link
                            key={mood}
                            href={APP_ROUTES.MUSIC.JS.SEARCH(mood)}
                            className="bg-secondary hover:bg-highlight hover:text-on-highlight text-text-secondary rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all active:scale-[0.97]">
                            {mood}
                        </Link>
                    ))}
                </div>
            </header>

            {/* Featured Playlists */}
            {playlists.length > 0 && (
                <section className="space-y-4">
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <p className="text-text-secondary text-xs font-semibold tracking-wider uppercase">Curated</p>
                            <h2 className="text-text-primary text-xl font-bold tracking-tight sm:text-2xl">Featured playlists</h2>
                        </div>
                        <Link
                            href={APP_ROUTES.MUSIC.JS.SEARCH('top hits')}
                            className="text-highlight inline-flex items-center gap-1 text-sm font-medium hover:underline">
                            Explore more
                            <Icon icon="right" className="size-4" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                        {playlists.map((playlist) => (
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
                                            sizes="(max-width: 640px) 50vw, 25vw"
                                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="bg-primary flex size-full items-center justify-center">
                                            <Icon icon="playlist" className="text-text-secondary size-10" />
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-text-primary truncate text-sm font-semibold">{playlist.name}</p>
                                    {playlist.songCount != null && (
                                        <p className="text-text-secondary font-mono text-xs">{playlist.songCount} songs</p>
                                    )}
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Asymmetric split: Trending tracks + Artists */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
                {/* Trending Tracks */}
                <section className="space-y-4">
                    <div>
                        <p className="text-text-secondary text-xs font-semibold tracking-wider uppercase">Popular now</p>
                        <h2 className="text-text-primary text-xl font-bold tracking-tight sm:text-2xl">Trending songs</h2>
                    </div>

                    {songs.length > 0 ? (
                        <div className="grid w-full gap-2">
                            {songs.map((track, idx) => (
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
                    ) : (
                        <div className="text-text-secondary bg-secondary/40 rounded-2xl border border-dashed p-6 text-sm">
                            Trending tracks are temporarily unavailable. Try searching for a song or artist above.
                        </div>
                    )}
                </section>

                {/* Artists */}
                <section className="space-y-4">
                    <div>
                        <p className="text-text-secondary text-xs font-semibold tracking-wider uppercase">Spotlight</p>
                        <h2 className="text-text-primary text-xl font-bold tracking-tight sm:text-2xl">Artists to explore</h2>
                    </div>

                    {artists.length > 0 ? (
                        <div className="grid grid-cols-2 gap-3">
                            {artists.map((artist) => (
                                <Link
                                    key={artist.id}
                                    href={APP_ROUTES.MUSIC.JS.ARTISTS(artist.id)}
                                    className="from-secondary to-tertiary group shadow-floating-xs flex flex-col items-center gap-2.5 rounded-2xl bg-linear-120 from-15% to-85% p-4 transition-transform hover:scale-[1.02] active:scale-[0.98]">
                                    <div className="relative size-20 overflow-hidden rounded-full sm:size-24">
                                        {artist.image?.[2]?.url ? (
                                            <Image
                                                src={artist.image[2].url}
                                                alt={artist.name}
                                                fill
                                                sizes="96px"
                                                className="object-cover"
                                            />
                                        ) : (
                                            <div className="bg-primary flex size-full items-center justify-center">
                                                <Icon icon="person" className="text-text-secondary size-9" />
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-text-primary w-full truncate text-center text-sm font-semibold">{artist.name}</p>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <div className="text-text-secondary bg-secondary/40 rounded-2xl border border-dashed p-6 text-sm">
                            Artist suggestions are temporarily unavailable.
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default Page;
