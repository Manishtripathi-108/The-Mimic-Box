'use client';

import { Suspense, useCallback, useEffect, useRef, useState, useTransition } from 'react';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { AnimatePresence, motion } from 'motion/react';

import { saavnGlobalSearch } from '@/actions/saavn.actions';
import Icon from '@/components/ui/Icon';
import APP_ROUTES from '@/constants/routes/app.routes';
import { useClickOutside } from '@/hooks/useClickOutside';
import useDebouncedCallback from '@/hooks/useDebouncedCallback';
import useToggle from '@/hooks/useToggle';
import { T_SaavnSearchResponse } from '@/lib/types/saavn/search.types';

const SEARCH_PAGE_PATH = '/music/js/search';

const createLink = (id: string, type: string) => {
    switch (type) {
        case 'song':
            return APP_ROUTES.MUSIC.JS.TRACKS(id);
        case 'album':
            return APP_ROUTES.MUSIC.JS.ALBUMS(id);
        case 'playlist':
            return APP_ROUTES.MUSIC.JS.PLAYLISTS(id);
        case 'artist':
            return APP_ROUTES.MUSIC.JS.ARTISTS(id);
        default:
            return APP_ROUTES.MUSIC.JS.ROOT;
    }
};

const getTypeLabel = (type: string) => {
    switch (type) {
        case 'song':
            return 'Song';
        case 'album':
            return 'Album';
        case 'playlist':
            return 'Playlist';
        case 'artist':
            return 'Artist';
        default:
            return type;
    }
};

const PopoverSkeleton = () => (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, colIdx) => (
            <div key={colIdx} className="space-y-3">
                <div className="bg-primary/70 h-3 w-24 animate-pulse rounded" />
                {Array.from({ length: 3 }).map((__, rowIdx) => (
                    <div key={rowIdx} className="flex items-center gap-3 p-1.5">
                        <div className="bg-primary/70 size-10 shrink-0 animate-pulse rounded-lg" />
                        <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="bg-primary/70 h-3.5 w-3/4 animate-pulse rounded" />
                            <div className="bg-primary/50 h-2.5 w-1/2 animate-pulse rounded" />
                        </div>
                    </div>
                ))}
            </div>
        ))}
    </div>
);

const MusicSearchInner = () => {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const router = useRouter();

    const isOnSearchPage = pathname === SEARCH_PAGE_PATH;
    const urlQuery = isOnSearchPage ? searchParams.get('q') || '' : '';

    const [search, setSearch] = useState(urlQuery);
    const [results, setResults] = useState<T_SaavnSearchResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isOpen, { setDefault: close, setAlternate: open }] = useToggle();
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const lastUrlQueryRef = useRef(urlQuery);
    const [isPending, startTransition] = useTransition();

    // Sync input when URL query changes on the search page (e.g. suggestion chips, back/forward)
    useEffect(() => {
        if (isOnSearchPage && urlQuery !== lastUrlQueryRef.current) {
            lastUrlQueryRef.current = urlQuery;
            setSearch(urlQuery);
        }
    }, [isOnSearchPage, urlQuery]);

    // Close popover automatically when navigating to search page
    useEffect(() => {
        if (isOnSearchPage && isOpen) {
            close();
        }
    }, [isOnSearchPage, isOpen, close]);

    // Escape closes popover
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                close();
                inputRef.current?.blur();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, close]);

    useClickOutside({
        targets: [containerRef],
        onClickOutside: () => {
            if (isOpen) close();
        },
        disabled: !isOpen,
    });

    const updateSearchRoute = useCallback(
        (query: string) => {
            const trimmed = query.trim();
            lastUrlQueryRef.current = trimmed;
            if (!trimmed) {
                router.replace(SEARCH_PAGE_PATH, { scroll: false });
            } else {
                router.replace(APP_ROUTES.MUSIC.JS.SEARCH(trimmed), { scroll: false });
            }
        },
        [router]
    );

    const {
        callback: debouncedAction,
        cancel: cancelDebounce,
    } = useDebouncedCallback((query: string, onSearchPage: boolean) => {
        const trimmed = query.trim();
        if (!trimmed) return;

        if (onSearchPage) {
            updateSearchRoute(trimmed);
            return;
        }

        setError(null);
        open();
        startTransition(async () => {
            const response = await saavnGlobalSearch(trimmed);
            if (response.success) {
                setResults(response.payload);
            } else {
                setResults(null);
                setError(response.message || 'Could not load search suggestions.');
            }
        });
    }, 350);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearch(value);

        if (!value.trim()) {
            cancelDebounce();
            setResults(null);
            setError(null);
            if (isOnSearchPage) {
                updateSearchRoute('');
            } else {
                close();
            }
            return;
        }

        debouncedAction(value, isOnSearchPage);
    };

    const handleClear = () => {
        cancelDebounce();
        setSearch('');
        setResults(null);
        setError(null);
        if (isOnSearchPage) {
            updateSearchRoute('');
        } else {
            close();
        }
        inputRef.current?.focus();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        cancelDebounce();
        const trimmed = search.trim();
        if (!trimmed) return;

        close();
        if (isOnSearchPage) {
            updateSearchRoute(trimmed);
        } else {
            router.push(APP_ROUTES.MUSIC.JS.SEARCH(trimmed));
        }
    };

    const nonEmptySections = results ? Object.entries(results).filter(([, section]) => section.results.length > 0) : [];
    const hasNoResults = !isPending && !error && results !== null && nonEmptySections.length === 0 && search.trim().length > 0;

    return (
        <div ref={containerRef} className="relative z-40 w-full">
            <form onSubmit={handleSubmit} className="mx-auto w-full max-w-2xl" role="search">
                <div className="form-field-wrapper bg-secondary border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all focus-within:border-highlight/50">
                    <button
                        type="submit"
                        className="form-icon cursor-pointer transition-transform active:scale-95"
                        aria-label="Search music">
                        <Icon icon={isPending && !isOnSearchPage ? 'loading' : 'search'} flip="horizontal" />
                    </button>
                    <input
                        ref={inputRef}
                        type="search"
                        onChange={handleChange}
                        onFocus={() => {
                            if (!isOnSearchPage && search.trim() && (results || error)) open();
                        }}
                        placeholder={isOnSearchPage ? 'Filter songs, albums, artists, playlists...' : 'Search songs, albums, artists, playlists...'}
                        value={search}
                        autoComplete="off"
                        className="form-field bg-inherit pr-10 [&::-webkit-search-cancel-button]:hidden"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={handleClear}
                            aria-label="Clear search"
                            className="text-text-secondary hover:text-text-primary mr-2 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors active:scale-95">
                            <Icon icon="close" className="size-4" />
                        </button>
                    )}
                </div>
            </form>

            {/* Popover/Modal (only on non-search pages) */}
            <AnimatePresence>
                {!isOnSearchPage && isOpen && (
                    <>
                        {/* Subtle mobile backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.18 }}
                            onClick={close}
                            className="fixed inset-0 -z-10 bg-black/25 backdrop-blur-[2px] sm:hidden"
                            aria-hidden="true"
                        />

                        <motion.div
                            role="dialog"
                            aria-label="Quick search results"
                            initial={{ opacity: 0, y: 12, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.99 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                            className="bg-secondary/95 border-border/60 shadow-floating-md absolute top-full left-1/2 mt-3 w-full max-w-5xl -translate-x-1/2 overflow-hidden rounded-2xl border backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                            <div className="sm:scrollbar-thin max-h-[68vh] overflow-y-auto p-5 sm:p-6">
                                {isPending ? (
                                    <PopoverSkeleton />
                                ) : error ? (
                                    <div className="text-danger flex flex-col items-center justify-center gap-2 py-10 text-center text-sm">
                                        <Icon icon="warning" className="size-8" />
                                        <p>{error}</p>
                                    </div>
                                ) : hasNoResults ? (
                                    <div className="text-text-secondary flex flex-col items-center justify-center gap-2 py-10 text-center text-sm">
                                        <Icon icon="search" className="size-8 opacity-40" />
                                        <p>No matches for &ldquo;{search.trim()}&rdquo;. Press Enter to run a full search.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                                        {nonEmptySections.map(([key, section]) => (
                                            <div key={key} style={{ order: section.position }} className="flex min-w-0 flex-col gap-1">
                                                <h3 className="text-highlight mb-1.5 px-2 text-xs font-semibold tracking-wider uppercase">
                                                    {key.replace(/_/g, ' ')}
                                                </h3>

                                                {section.results.map((item, i) => (
                                                    <Link
                                                        href={createLink(item.id, item.type)}
                                                        key={`${key}-${item.id}-${i}`}
                                                        onClick={close}
                                                        className="group hover:bg-primary/80 flex cursor-pointer items-center gap-3 rounded-xl p-2 transition-all active:scale-[0.98]">
                                                        <div
                                                            className={`bg-primary relative flex size-10 shrink-0 items-center justify-center overflow-hidden ${
                                                                item.type === 'artist' ? 'rounded-full' : 'rounded-lg'
                                                            }`}>
                                                            {item.image?.[0]?.url ? (
                                                                <Image
                                                                    width={40}
                                                                    height={40}
                                                                    src={item.image[0].url}
                                                                    alt={item.title}
                                                                    className="size-full object-cover"
                                                                />
                                                            ) : (
                                                                <Icon
                                                                    icon={item.type === 'artist' ? 'person' : 'audio'}
                                                                    className="text-text-secondary size-5"
                                                                />
                                                            )}
                                                        </div>

                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-text-primary truncate text-sm font-medium group-hover:underline">
                                                                {item.title}
                                                            </p>
                                                            <p className="text-text-secondary truncate text-xs">
                                                                {item.description || getTypeLabel(item.type)}
                                                            </p>
                                                        </div>
                                                    </Link>
                                                ))}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {search.trim() && (
                                <div className="border-border/50 bg-primary/40 flex items-center justify-between gap-4 border-t px-5 py-3">
                                    <span className="text-text-secondary hidden text-xs sm:inline">
                                        Press <kbd className="bg-secondary rounded border px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd> for all
                                        results
                                    </span>
                                    <Link
                                        href={APP_ROUTES.MUSIC.JS.SEARCH(search.trim())}
                                        onClick={close}
                                        className="text-highlight hover:text-text-primary ml-auto inline-flex items-center gap-1.5 text-sm font-medium transition-colors">
                                        View all results for &ldquo;{search.trim()}&rdquo;
                                        <Icon icon="right" className="size-4" />
                                    </Link>
                                </div>
                            )}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

const MusicSearch = () => (
    <Suspense
        fallback={
            <div className="mx-auto w-full max-w-2xl">
                <div className="bg-secondary h-11 w-full animate-pulse rounded-xl" />
            </div>
        }>
        <MusicSearchInner />
    </Suspense>
);

export default MusicSearch;
