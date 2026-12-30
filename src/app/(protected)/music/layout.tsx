import Link from 'next/link';

import MusicMiniPlayer from '@/app/(protected)/music/_components/MusicMiniPlayer';
import MusicSearch from '@/app/(protected)/music/_components/MusicSearch';
import { auth } from '@/auth';
import AccountLinkCTA from '@/components/layout/AccountLinkCTA';
import DownloadModal from '@/components/layout/DownloadModal';
import SpotifyPolicyNotice from '@/components/layout/SpotifyPolicyNotice';
import APP_ROUTES from '@/constants/routes/app.routes';
import { AudioDownloadProvider } from '@/contexts/AudioDownload.context';
import { AudioPlayerProvider } from '@/contexts/AudioPlayer.context';
import { spotifyPolicyConfig } from '@/lib/config/spotify-policy.config';

const Layout = async ({ children }: { children: React.ReactNode }) => {
    const session = await auth();
    const spotify = session?.user?.linkedAccounts?.spotify;

    // Only require Spotify account linking when Spotify features are actually available.
    // When premium restrictions are enforced, let users through to use JioSaavn-based browsing.
    if (!spotify && spotifyPolicyConfig.isSpotifyAccessEnabled) {
        return (
            <main className="h-calc-full-height grid place-items-center">
                <AccountLinkCTA account="spotify" message="Link your Spotify account to view and manage your music library." />
            </main>
        );
    }

    return (
        <div className="min-h-calc-full-height flex w-full flex-col p-2 sm:p-6">
            <AudioPlayerProvider>
                <AudioDownloadProvider>
                    <DownloadModal />
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        <div className="w-full max-w-2xl sm:min-w-0 sm:flex-1">
                            <MusicSearch />
                        </div>
                        <Link href={APP_ROUTES.MUSIC.LYRICS} className="text-highlight px-3 py-2 text-sm font-semibold hover:underline">
                            Lyrics
                        </Link>
                    </div>
                    <SpotifyPolicyNotice className="mt-4" />
                    <main className="mt-4 w-full pb-16">{children}</main>
                    <MusicMiniPlayer />
                </AudioDownloadProvider>
            </AudioPlayerProvider>
        </div>
    );
};

export default Layout;
