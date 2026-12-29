'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import toast from 'react-hot-toast';

import useKeyboardControls from '@/hooks/useKeyboardControls.hook';
import useMediaSession from '@/hooks/useMediaSession.hook.';
import { T_AudioPlayerState, T_AudioPlayerTrack, T_AudioSourceContext } from '@/lib/types/client.types';
import { audioPlayerInitialState, audioPlayerReducer } from '@/reducers/audioPlayer.reducer';

// Types
type AudioPlayerState = {
    playing: boolean;
    loading: boolean;
    duration: number;
    volume: number;
    muted: boolean;
    loop: boolean;
    playbackRate: number;
};

type T_AudioPlayerContext = {
    getAudioElement: () => HTMLAudioElement | null;
    currentTrack: T_AudioPlayerTrack | null;
    play: () => void;
    pause: () => void;
    playTrackByIndex: (index: number) => void;
    playTrackById: (id: string) => void;
    togglePlay: () => void;
    toggleFadePlay: (fadeDuration?: number) => void;
    playNext: () => void;
    playPrevious: () => void;
    clearQueue: () => void;
    setQueue: (tracks: T_AudioPlayerTrack[], context?: T_AudioSourceContext | null, autoPlay?: boolean) => void;
    addToQueue: (tracks: T_AudioPlayerTrack[], context?: T_AudioSourceContext | null) => void;
    toggleShuffle: () => void;
    toggleLoop: () => void;
    setVolume: (volume: number) => void;
    toggleMute: () => void;
    setPlaybackRate: (rate: number) => void;
    seekTo: (time: number) => void;
} & T_AudioPlayerState &
    AudioPlayerState;

const AudioPlayerContext = createContext<T_AudioPlayerContext | null>(null);

export const useAudioPlayerContext = () => {
    const context = useContext(AudioPlayerContext);
    if (!context) throw new Error('useAudioPlayerContext must be used within AudioPlayerProvider');
    return context;
};

export const AudioPlayerProvider = ({ children }: { children: React.ReactNode }) => {
    const retryCountRef = useRef(0);
    const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const playTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const shuffleHydratedRef = useRef(false);

    // Reducer state
    const [playerState, dispatch] = useReducer(audioPlayerReducer, audioPlayerInitialState);
    const { queue, currentTrackIndex, playbackOrder, isShuffled } = playerState;

    // Hydrate shuffle preference from localStorage on client mount (avoids SSR mismatch)
    useEffect(() => {
        if (shuffleHydratedRef.current) return;
        shuffleHydratedRef.current = true;
        if (localStorage.getItem('audioPlayerShuffle') === 'true') {
            dispatch({ type: 'TOGGLE_SHUFFLE' });
        }
    }, []);

    useEffect(() => {
        if (!shuffleHydratedRef.current) return;
        localStorage.setItem('audioPlayerShuffle', String(isShuffled));
    }, [isShuffled]);

    useEffect(() => {
        return () => {
            if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
            if (playTimerRef.current) clearTimeout(playTimerRef.current);
        };
    }, []);

    // Audio DOM and internal state
    const audioRef = useRef<HTMLAudioElement | null>(typeof Audio !== 'undefined' ? new Audio() : null);
    const [audioState, setAudioState] = useState<AudioPlayerState>({
        playing: false,
        loading: false,
        duration: 0,
        volume: 1,
        muted: false,
        loop: false,
        playbackRate: 1,
    });

    const currentTrack = useMemo(() => queue[currentTrackIndex] || null, [queue, currentTrackIndex]);
    const sortedUrls = useMemo(() => {
        if (!currentTrack) return [];
        return [...currentTrack.urls].sort((a, b) => {
            const getKbps = (q: string) => parseInt(q.replace('kbps', ''), 10) || 0;
            return getKbps(b.quality) - getKbps(a.quality);
        });
    }, [currentTrack]);

    const currentIndex = useMemo(() => playbackOrder.indexOf(currentTrackIndex), [playbackOrder, currentTrackIndex]);
    const isLastTrackInQueue = useMemo(() => currentIndex === playbackOrder.length - 1, [currentIndex, playbackOrder]);

    // Utilities: Update audio state
    const updateAudioState = useCallback((updates: Partial<AudioPlayerState>) => {
        setAudioState((prev) => ({ ...prev, ...updates }));
    }, []);

    // Utilities: Audio fade in/out
    const fadeAudio = useCallback((toVol: number, duration = 400, cb?: () => void) => {
        const audio = audioRef.current;
        if (!audio) return;

        if (fadeIntervalRef.current) {
            clearInterval(fadeIntervalRef.current);
            fadeIntervalRef.current = null;
        }

        const steps = 50;
        const currentVol = audio.volume;
        if (duration === 0 || currentVol === toVol) {
            audio.volume = toVol;
            cb?.();
            return;
        }

        const delta = (toVol - currentVol) / (duration / steps);
        let vol = currentVol;

        fadeIntervalRef.current = setInterval(() => {
            vol += delta;
            audio.volume = Math.max(0, Math.min(1, vol));
            const done = (delta > 0 && vol >= toVol) || (delta < 0 && vol <= toVol);
            if (done) {
                if (fadeIntervalRef.current) {
                    clearInterval(fadeIntervalRef.current);
                    fadeIntervalRef.current = null;
                }
                audio.volume = toVol;
                cb?.();
            }
        }, steps);
    }, []);

    const initAudioSource = useCallback(() => {
        const audio = audioRef.current;
        const src = sortedUrls[retryCountRef.current]?.url;
        if (!audio || !src) return false;

        audio.src = src;
        audio.preload = 'auto';
        return true;
    }, [sortedUrls]);

    const play: T_AudioPlayerContext['play'] = useCallback(() => {
        audioRef.current?.play().catch(() => {
            // Autoplay blocked or play interrupted by quick track switch
        });
    }, []);

    const schedulePlay = useCallback(
        (delayMs: number) => {
            if (playTimerRef.current) clearTimeout(playTimerRef.current);
            playTimerRef.current = setTimeout(() => {
                playTimerRef.current = null;
                play();
            }, delayMs);
        },
        [play]
    );

    const pause: T_AudioPlayerContext['pause'] = useCallback(() => {
        if (fadeIntervalRef.current) {
            clearInterval(fadeIntervalRef.current);
            fadeIntervalRef.current = null;
        }
        if (playTimerRef.current) {
            clearTimeout(playTimerRef.current);
            playTimerRef.current = null;
        }
        audioRef.current?.pause();
        updateAudioState({ playing: false });
    }, [updateAudioState]);

    const togglePlay: T_AudioPlayerContext['togglePlay'] = useCallback(() => {
        if (audioRef.current?.paused) play();
        else pause();
    }, [play, pause]);

    const toggleFadePlay: T_AudioPlayerContext['toggleFadePlay'] = useCallback(
        (fadeDuration = 500) => {
            const audio = audioRef.current;
            if (!audio) return;

            if (audio.paused) {
                audio.volume = 0;
                audio
                    .play()
                    .then(() => fadeAudio(audioState.volume, fadeDuration))
                    .catch(() => {
                        audio.volume = audioState.volume;
                        updateAudioState({ playing: false });
                    });
            } else {
                fadeAudio(0, fadeDuration, () => {
                    audio.pause();
                    audio.volume = audioState.volume;
                    updateAudioState({ playing: false });
                });
            }
        },
        [fadeAudio, audioState.volume, updateAudioState]
    );

    const playTrackByIndex: T_AudioPlayerContext['playTrackByIndex'] = useCallback(
        (index) => {
            if (index < 0 || index >= queue.length) return;
            dispatch({ type: 'PLAY_INDEX', payload: index });
            schedulePlay(100);
        },
        [queue, schedulePlay]
    );

    const playTrackById: T_AudioPlayerContext['playTrackById'] = useCallback(
        (id) => {
            dispatch({ type: 'PLAY_ID', payload: id });
            schedulePlay(100);
        },
        [schedulePlay]
    );

    const seekTo: T_AudioPlayerContext['seekTo'] = useCallback((time) => {
        if (audioRef.current) audioRef.current.currentTime = time;
    }, []);

    const setVolume: T_AudioPlayerContext['setVolume'] = useCallback(
        (volume) => {
            if (audioRef.current) {
                audioRef.current.volume = volume;
                updateAudioState({ volume });
            }
        },
        [updateAudioState]
    );

    const setPlaybackRate: T_AudioPlayerContext['setPlaybackRate'] = useCallback((rate) => {
        if (audioRef.current) audioRef.current.playbackRate = rate;
    }, []);

    const toggleMute: T_AudioPlayerContext['toggleMute'] = useCallback(() => {
        const audio = audioRef.current;
        if (audio) {
            audio.muted = !audio.muted;
            updateAudioState({ muted: audio.muted });
        }
    }, [updateAudioState]);

    const toggleLoop: T_AudioPlayerContext['toggleLoop'] = useCallback(() => {
        const audio = audioRef.current;
        if (audio) {
            audio.loop = !audio.loop;
            updateAudioState({ loop: audio.loop });
        }
    }, [updateAudioState]);

    const setQueue: T_AudioPlayerContext['setQueue'] = useCallback(
        (tracks, context = null, autoPlay = false) => {
            dispatch({ type: 'SET_QUEUE', payload: { tracks, context } });
            if (autoPlay) schedulePlay(500);
        },
        [schedulePlay]
    );

    const addToQueue: T_AudioPlayerContext['addToQueue'] = useCallback((tracks, context = null) => {
        dispatch({ type: 'ADD_TO_QUEUE', payload: { tracks, context } });
    }, []);

    const clearQueue = useCallback(() => {
        pause();
        dispatch({ type: 'CLEAR_QUEUE' });
    }, [pause]);

    const playNext: T_AudioPlayerContext['playNext'] = useCallback(() => dispatch({ type: 'NEXT_TRACK' }), []);

    const playPrevious: T_AudioPlayerContext['playPrevious'] = useCallback(() => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.currentTime > 5 || queue.length <= 1) audio.currentTime = 0;
        else dispatch({ type: 'PREV_TRACK' });
    }, [queue]);

    const toggleShuffle: T_AudioPlayerContext['toggleShuffle'] = useCallback(() => dispatch({ type: 'TOGGLE_SHUFFLE' }), []);

    const onError = useCallback(() => {
        retryCountRef.current += 1;

        if (retryCountRef.current < sortedUrls.length) {
            console.warn(`Retrying with fallback URL #${retryCountRef.current}`);
            initAudioSource();
            setTimeout(play, 200);
        } else {
            toast.error('Failed to play track. Please try downloading it.');
            retryCountRef.current = 0;
            playNext();
        }
    }, [sortedUrls.length, initAudioSource, play, playNext]);

    // Setup audio source + events
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio || !sortedUrls.length) return;

        retryCountRef.current = 0;
        initAudioSource();

        const onLoadedMetadata = () => updateAudioState({ duration: audio.duration, loading: false });
        const onPlaying = () => updateAudioState({ loading: false, playing: true });
        const onWaiting = () => updateAudioState({ loading: true });
        const onRateChange = () => updateAudioState({ playbackRate: audio.playbackRate });
        const onEnded = () => {
            if (!audio.loop) playNext();
        };

        const events: [keyof HTMLMediaElementEventMap, EventListener][] = [
            ['loadedmetadata', onLoadedMetadata],
            ['playing', onPlaying],
            ['ratechange', onRateChange],
            ['waiting', onWaiting],
            ['error', onError],
            ['ended', onEnded],
        ];

        events.forEach(([event, handler]) => audio.addEventListener(event, handler));

        return () => {
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
            events.forEach(([event, handler]) => audio.removeEventListener(event, handler));
        };
    }, [initAudioSource, onError, playNext, updateAudioState, sortedUrls]);

    useEffect(() => {
        if (audioState.playing) setTimeout(play, 100);
        if (audioRef.current) audioRef.current.playbackRate = audioState.playbackRate;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentTrack]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const pauseIfLastTrack = () => {
            if (isLastTrackInQueue && !audio.loop) updateAudioState({ playing: false });
        };

        audio.addEventListener('ended', pauseIfLastTrack);

        return () => audio.removeEventListener('ended', pauseIfLastTrack);
    }, [isLastTrackInQueue, updateAudioState]);

    // MediaSession API
    useMediaSession(
        {
            title: currentTrack?.title || '',
            artist: currentTrack?.artists || '',
            album: currentTrack?.album || '',
            covers: currentTrack?.covers,
        },
        {
            play,
            pause,
            next: playNext,
            previous: playPrevious,
            getAudioElement: () => audioRef.current,
        }
    );

    // Keyboard Controls
    useKeyboardControls({
        togglePlay,
        playNext,
        playPrevious,
        toggleMute,
        toggleLoop,
        toggleShuffle,
        setVolume,
        seekTo,
        getAudioElement: () => audioRef.current,
        volume: audioState.volume,
    });

    const getAudioElement = useCallback(() => audioRef.current, []);

    const contextValue = useMemo<T_AudioPlayerContext>(
        () => ({
            getAudioElement,
            currentTrack,
            ...playerState,
            ...audioState,
            play,
            pause,
            playTrackByIndex,
            playTrackById,
            togglePlay,
            toggleFadePlay,
            playNext,
            playPrevious,
            clearQueue,
            setQueue,
            addToQueue,
            toggleShuffle,
            toggleLoop,
            setVolume,
            setPlaybackRate,
            toggleMute,
            seekTo,
        }),
        [
            getAudioElement,
            currentTrack,
            playerState,
            audioState,
            play,
            pause,
            playTrackByIndex,
            playTrackById,
            togglePlay,
            toggleFadePlay,
            playNext,
            playPrevious,
            clearQueue,
            setQueue,
            addToQueue,
            toggleShuffle,
            toggleLoop,
            setVolume,
            setPlaybackRate,
            toggleMute,
            seekTo,
        ]
    );

    return <AudioPlayerContext.Provider value={contextValue}>{children}</AudioPlayerContext.Provider>;
};
