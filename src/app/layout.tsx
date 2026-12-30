import type { Metadata, Viewport } from 'next';

import { Aladin, Alegreya, Karla } from 'next/font/google';

import { SessionProvider } from 'next-auth/react';
import { Toaster } from 'react-hot-toast';

import '@/app/globals.css';
import Header from '@/components/layout/Header';
import Icon from '@/components/ui/Icon';
import ProgressBarProvider from '@/contexts/ProgressProvider';
import { ThemeScript } from '@/hooks/useTheme';
import '@/lib/iconSetup';

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Songsmith';

const fontKarla = Karla({
    variable: '--font-karla',
    subsets: ['latin'],
});

const fontAladin = Aladin({
    variable: '--font-aladin',
    subsets: ['latin'],
    weight: '400',
});

const fontAlegreya = Alegreya({
    variable: '--font-alegreya',
    subsets: ['latin'],
});

export const metadata: Metadata = {
    title: {
        default: APP_NAME,
        template: `%s | ${APP_NAME}`,
    },
    description: `Listen to music, sync lyrics, and edit audio with ${APP_NAME}. Track anime and manga with AniList and play Tic-Tac-Toe with friends.`,
    keywords: [APP_NAME, 'music player', 'lyrics sync editor', 'LRC', 'audio converter', 'Spotify', 'JioSaavn', 'AniList', 'Tic-Tac-Toe'],
};

export const viewport: Viewport = {
    themeColor: '#dfdfdf',
    colorScheme: 'light dark',
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className="scroll-smooth">
            <head>
                {/* <script crossOrigin="anonymous" src="//unpkg.com/react-scan/dist/auto.global.js" async /> */}
                <meta name="google-site-verification" content="D12BQGTOqvlZdSNhlyOAbpAjZNHzdS7LPaJCn8ucgpg" />
                <meta name="apple-mobile-web-app-title" content={APP_NAME} />
                <ThemeScript />
            </head>
            <SessionProvider>
                <body
                    className={`bg-primary scrollbar-thin font-karla transition-colors duration-300 ${fontKarla.variable} ${fontAladin.variable} ${fontAlegreya.variable}`}>
                    <ProgressBarProvider>
                        <Header />
                        {children}
                        <Toaster
                            toastOptions={{
                                success: {
                                    icon: <Icon icon="success" className="text-success size-6 shrink-0" />,
                                },
                                error: {
                                    icon: <Icon icon="error" className="text-danger size-7 shrink-0" />,
                                },
                                loading: {
                                    icon: <Icon icon="loading" className="text-highlight size-5 shrink-0" />,
                                },
                            }}
                        />
                    </ProgressBarProvider>
                </body>
            </SessionProvider>
        </html>
    );
};

export default RootLayout;
