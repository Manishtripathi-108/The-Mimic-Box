'use client';

import { useCallback, useEffect, useState } from 'react';

const OVERLAY_STATE_KEY = '__songsmithOverlayStack';
const OVERLAY_EVENT = 'songsmith:overlay-change';

// Ref-counted body/html scroll lock so nested overlays keep background scrolling disabled
// until every locking overlay closes.
let activeScrollLocks = 0;
let prevBodyOverflow = '';
let prevHtmlOverflow = '';

const acquireScrollLock = () => {
    if (typeof document === 'undefined') return;
    if (activeScrollLocks === 0) {
        prevBodyOverflow = document.body.style.overflow;
        prevHtmlOverflow = document.documentElement.style.overflow;
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
    }
    activeScrollLocks += 1;
};

const releaseScrollLock = () => {
    if (typeof document === 'undefined' || activeScrollLocks === 0) return;
    activeScrollLocks -= 1;
    if (activeScrollLocks === 0) {
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
    }
};

const readStackFromHistory = (): string[] => {
    if (typeof window === 'undefined') return [];
    const raw = window.history.state?.[OVERLAY_STATE_KEY];
    return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : [];
};

const notifyOverlayChange = () => {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(OVERLAY_EVENT));
    }
};

const buildUrlWithHash = (hash?: string) => {
    const { pathname, search } = window.location;
    return `${pathname}${search}${hash ? `#${hash}` : ''}`;
};

/**
 * Tracks a named overlay (e.g. fullscreen player, queue, lyrics, download)
 * in browser history so pressing Back / hardware Back closes the overlay
 * before leaving the current route.
 *
 * Multiple components share the same history stack via window.history.state,
 * so nested overlays (e.g. queue inside fullscreen player) unwind one by one.
 */
const useHistoryOverlay = (id: string, options?: { hash?: string; closeOnEscape?: boolean; lockScroll?: boolean }) => {
    const hash = options?.hash ?? id;
    const closeOnEscape = options?.closeOnEscape ?? true;
    const lockScroll = options?.lockScroll ?? false;

    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!lockScroll || !isOpen) return;
        acquireScrollLock();
        return () => {
            releaseScrollLock();
        };
    }, [lockScroll, isOpen]);

    const syncFromHistory = useCallback(() => {
        setIsOpen(readStackFromHistory().includes(id));
    }, [id]);

    useEffect(() => {
        syncFromHistory();
        window.addEventListener('popstate', syncFromHistory);
        window.addEventListener(OVERLAY_EVENT, syncFromHistory);
        return () => {
            window.removeEventListener('popstate', syncFromHistory);
            window.removeEventListener(OVERLAY_EVENT, syncFromHistory);
        };
    }, [syncFromHistory]);

    const open = useCallback(() => {
        const currentStack = readStackFromHistory();
        if (currentStack.includes(id)) return;

        const nextStack = [...currentStack, id];
        const nextState = {
            ...(window.history.state ?? {}),
            [OVERLAY_STATE_KEY]: nextStack,
        };

        window.history.pushState(nextState, '', buildUrlWithHash(hash));
        notifyOverlayChange();
    }, [id, hash]);

    const close = useCallback(() => {
        const currentStack = readStackFromHistory();
        if (!currentStack.includes(id)) {
            setIsOpen(false);
            return;
        }

        if (currentStack[currentStack.length - 1] === id) {
            window.history.back();
        } else {
            const nextStack = currentStack.filter((entry) => entry !== id);
            const nextHash = nextStack.length > 0 ? nextStack[nextStack.length - 1] : '';
            const nextState = {
                ...(window.history.state ?? {}),
                [OVERLAY_STATE_KEY]: nextStack,
            };
            window.history.replaceState(nextState, '', buildUrlWithHash(nextHash || undefined));
            notifyOverlayChange();
        }
    }, [id]);

    const toggle = useCallback(() => {
        if (readStackFromHistory().includes(id)) {
            close();
        } else {
            open();
        }
    }, [id, open, close]);

    useEffect(() => {
        if (!closeOnEscape || !isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            const currentStack = readStackFromHistory();
            if (currentStack[currentStack.length - 1] === id) {
                e.preventDefault();
                window.history.back();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [closeOnEscape, id, isOpen]);

    return { isOpen, open, close, toggle };
};

export default useHistoryOverlay;
