import { Metadata } from 'next';

import OnlineGameLobby from '@/app/(public)/games/tic-tac-toe/_components/OnlineGameLobby';
import { GameMode } from '@/app/(public)/games/tic-tac-toe/_lib/tic-tac-toe.types';

export const dynamicParams = false;

export const generateStaticParams = async () => {
    return [{ mode: 'classic' }, { mode: 'ultimate' }, { mode: 'waiting-room' }];
};

export const generateMetadata = async ({ params }: { params: Promise<{ mode: GameMode | 'waiting-room' }> }): Promise<Metadata> => {
    const { mode } = await params;
    const modeTitle =
        mode === 'ultimate' ? 'Tic-Tac-Toe Ultimate Online' : mode === 'waiting-room' ? 'Tic-Tac-Toe Waiting Room' : 'Tic-Tac-Toe Classic Online';

    return {
        title: `${modeTitle}`,
        description: `Play ${modeTitle} online multiplayer with friends.`,
        keywords: ['Tic Tac Toe Online', 'Play Tic Tac Toe Multiplayer', modeTitle, 'Tic Tac Toe Game'],
    };
};

const Page = async ({ params }: { params: Promise<{ mode: GameMode | 'waiting-room' }> }) => {
    const { mode } = await params;
    return <OnlineGameLobby mode={mode} />;
};

export default Page;
