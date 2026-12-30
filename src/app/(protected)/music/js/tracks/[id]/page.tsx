import { Metadata } from 'next';

import { saavnGetSongDetails } from '@/actions/saavn.actions';
import MusicSongSuggestions from '@/app/(protected)/music/_components/MusicSongSuggestions';
import MusicTrackPage from '@/app/(protected)/music/_components/MusicTrackPage';
import ErrorCard from '@/components/layout/ErrorCard';
import APP_ROUTES from '@/constants/routes/app.routes';
import { formatTimeDuration } from '@/lib/utils/core.utils';

const formatPlayCount = (count?: number | null) => {
    if (!count || count <= 0) return null;
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M plays`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K plays`;
    return `${count} plays`;
};

export const generateMetadata = async ({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> => {
    const { id } = await params;
    const res = await saavnGetSongDetails(id);

    if (!res.success || !res.payload?.length) {
        return {
            title: 'Track Not Found',
            description: 'The requested track could not be found.',
            keywords: ['Track', 'Music', 'Songsmith', 'Metadata', 'Not Found'],
        };
    }

    const { name, artists, album, image } = res.payload[0];
    const artistNames = artists?.primary.map((a) => a.name).filter(Boolean) || ['Unknown'];
    const albumName = album?.name || 'Unknown Album';
    const coverImage = image?.[2]?.url;

    return {
        title: `${name} by ${artistNames[0]}`,
        description: `Listen to "${name}" by ${artistNames.join(', ')} from the album "${albumName}".`,
        keywords: ['Music', 'Track', 'Music', 'Songsmith', 'Metadata', name, albumName, ...artistNames],
        openGraph: {
            images: coverImage ? [{ url: coverImage }] : undefined,
        },
        twitter: {
            card: 'summary_large_image',
            title: `${name} by ${artistNames[0]}`,
            description: `Listen to "${name}" by ${artistNames.join(', ')} from the album "${albumName}".`,
            images: coverImage ? [coverImage] : undefined,
        },
    };
};

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const res = await saavnGetSongDetails(id);

    if (!res.success || !res.payload?.length) {
        return <ErrorCard message={res.message || 'Failed to fetch track'} />;
    }

    const track = res.payload[0];

    const artists =
        track.artists?.primary.map((artist) => ({
            id: artist.id,
            name: artist.name,
            link: APP_ROUTES.MUSIC.JS.ARTISTS(artist.id),
        })) || [];

    const album = {
        id: track.album?.id || '',
        name: track.album?.name || 'Unknown Album',
        link: APP_ROUTES.MUSIC.JS.ALBUMS(track.album?.id || ''),
    };

    const description = [
        track.year ? `${track.year}` : null,
        formatTimeDuration((track.duration || 0) * 1000, 'minutes'),
        track.language ? track.language.charAt(0).toUpperCase() + track.language.slice(1) : null,
        formatPlayCount(track.playCount),
    ].filter((item): item is string => Boolean(item));

    const metaRows = [
        { label: 'Label', value: track.label },
        { label: 'Release date', value: track.releaseDate },
        { label: 'Album', value: track.album?.name },
        { label: 'Content', value: track.explicitContent ? 'Explicit' : 'Clean' },
    ].filter((row) => Boolean(row.value));

    return (
        <div className="space-y-6 pb-8">
            <MusicTrackPage
                imageUrl={track.image?.[2]?.url}
                title={track.name}
                artists={artists}
                album={album}
                description={description}
                context={{ id: track.id, type: 'track', source: 'saavn' }}
            />

            {/* Rich track metadata */}
            {metaRows.length > 0 && (
                <section className="mx-auto w-full max-w-4xl">
                    <dl className="border-border/50 bg-secondary/40 grid grid-cols-2 gap-4 rounded-2xl border p-5 sm:grid-cols-4">
                        {metaRows.map((row) => (
                            <div key={row.label} className="min-w-0">
                                <dt className="text-text-secondary text-xs font-medium tracking-wider uppercase">{row.label}</dt>
                                <dd className="text-text-primary mt-1 truncate text-sm font-semibold">{row.value}</dd>
                            </div>
                        ))}
                    </dl>
                    {track.copyright && <p className="text-text-secondary/80 mt-2 px-1 text-xs">{track.copyright}</p>}
                </section>
            )}

            {/* JioSaavn Song Suggestions */}
            <MusicSongSuggestions trackId={track.id} limit={12} />
        </div>
    );
};

export default Page;
