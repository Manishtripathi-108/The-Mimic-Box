'use client';

import React, { useEffect, useRef } from 'react';

import { useRouter } from 'next/navigation';

import { motion } from 'motion/react';

import { useTicTacToeContext } from '@/app/(public)/games/tic-tac-toe/_lib/TicTacToeContext';
import { Button } from '@/components/ui/Button';
import APP_ROUTES from '@/constants/routes/app.routes';

const MatchResultModal = ({ status }: { status: string }) => {
    const router = useRouter();
    const playRef = useRef<HTMLButtonElement>(null);
    const { resetBoard } = useTicTacToeContext();
    useEffect(() => playRef.current?.focus(), []);

    return (
        <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            role="dialog"
            aria-label={status}
            aria-live="assertive"
            className="before:bg-primary/75 text-text-primary absolute inset-0 z-10 flex h-full w-full flex-col items-center justify-center rounded-xl border text-center tracking-widest before:absolute before:inset-0 before:-z-10 before:size-full before:backdrop-blur-xs before:backdrop-saturate-150">
            <h2 className="text-accent text-4xl font-bold capitalize md:text-5xl">{status}</h2>
            <p className="text-text-primary mt-10 mb-3 text-lg">Would you like to play again?</p>

            <div className="flex justify-center gap-x-5">
                <Button ref={playRef} onClick={resetBoard} tabIndex={0}>
                    Play Again
                </Button>
                <Button variant="danger" onClick={() => router.push(APP_ROUTES.GAMES.TIC_TAC_TOE.ROOT)} tabIndex={1}>
                    Exit
                </Button>
            </div>
        </motion.div>
    );
};

export default MatchResultModal;
