'use client';

import Link from 'next/link';

import Icon from '@/components/ui/Icon';
import APP_ROUTES from '@/constants/routes/app.routes';
import { T_IconType } from '@/lib/types/client.types';

const platforms: {
    name: string;
    icon: T_IconType;
    route: string;
    color: string;
    available: boolean;
}[] = [
    {
        name: 'Spotify',
        icon: 'spotify',
        route: APP_ROUTES.TUNE_SYNC.REMOVE_DUPLICATES.SPOTIFY,
        color: 'text-success',
        available: true,
    },
    {
        name: 'JioSaavn',
        icon: 'jiosaavn',
        route: APP_ROUTES.TUNE_SYNC.REMOVE_DUPLICATES.SAAVN,
        color: 'text-blue-500',
        available: false,
    },
    {
        name: 'Apple Music',
        icon: 'apple',
        route: APP_ROUTES.TUNE_SYNC.REMOVE_DUPLICATES.ITUNES,
        color: 'text-text-primary',
        available: false,
    },
];

const Page = () => {
    return (
        <main className="bg-primary p-2 sm:p-6">
            <h1 className="text-highlight font-alegreya mb-6 text-center text-3xl font-bold tracking-wider">Remove Duplicate Tracks</h1>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                {platforms.map((platform) =>
                    platform.available ? (
                        <Link
                            key={platform.route}
                            href={platform.route}
                            className="shadow-floating-xs group text-text-secondary hover:text-accent flex items-center justify-start gap-4 rounded-xl p-4 transition-colors">
                            <Icon icon={platform.icon} className={`group-hover:text-accent size-10 transition-colors ${platform.color}`} />
                            <span className="text-xl font-medium">{platform.name}</span>
                        </Link>
                    ) : (
                        <div
                            key={platform.route}
                            aria-disabled="true"
                            className="shadow-floating-xs text-text-secondary flex cursor-not-allowed items-center justify-between gap-4 rounded-xl p-4 opacity-60">
                            <div className="flex items-center gap-4">
                                <Icon icon={platform.icon} className={`size-10 ${platform.color}`} />
                                <span className="text-xl font-medium">{platform.name}</span>
                            </div>
                            <span className="bg-secondary rounded-full border px-2 py-0.5 text-xs">Coming soon</span>
                        </div>
                    )
                )}
            </div>
        </main>
    );
};

export default Page;
