'use client';

import React, { memo, useEffect, useId, useMemo, useRef, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { getLyrics } from '@/actions/lrclib.actions';
import { Button } from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { Tabs, TabsContent, TabsIndicator, TabsList, TabsPanel, TabsTrigger } from '@/components/ui/Tabs';
import ErrorAlert from '@/components/ui/form/ErrorAlert';
import FormField from '@/components/ui/form/FormField';
import IconInput from '@/components/ui/form/IconInput';
import Input from '@/components/ui/form/Input';
import { LYRICS_UNAVAILABLE_MESSAGES } from '@/constants/client.constants';
import { LyricsQuerySchema } from '@/lib/schema/audio.validations';
import type { T_LyricsQuery, T_LyricsRecord } from '@/lib/types/common.types';
import { copyToClipboard } from '@/lib/utils/client.utils';
import { formatTimeDuration } from '@/lib/utils/core.utils';

const CopyButton = ({
    content,
    label,
    onSelect,
    disabled,
    className,
    iconOnly = false,
}: {
    content: string;
    label: string;
    onSelect?: (lyrics: string) => void;
    disabled?: boolean;
    className?: string;
    iconOnly?: boolean;
}) => {
    const [copied, setCopied] = useState(false);

    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, []);

    const handleClick = async () => {
        if (!content || disabled) return;

        if (onSelect) {
            onSelect(content);

            return;
        }

        const ok = await copyToClipboard(content);

        if (ok) {
            setCopied(true);

            if (timeoutRef.current) clearTimeout(timeoutRef.current);

            timeoutRef.current = setTimeout(() => setCopied(false), 2000);
        }
    };

    if (iconOnly) {
        return (
            <Button
                type="button"
                variant={copied ? 'success' : 'secondary'}
                size="sm"
                icon={onSelect ? 'plus' : copied ? 'success' : 'copy'}
                disabled={disabled}
                onClick={handleClick}
                title={onSelect ? `Select ${label}` : copied ? 'Copied!' : `Copy ${label}`}
                aria-label={onSelect ? `Select ${label}` : copied ? 'Copied' : `Copy ${label}`}
                className={className}
            />
        );
    }

    return (
        <Button
            type="button"
            variant={copied ? 'success' : 'highlight'}
            size="sm"
            icon={onSelect ? 'plus' : copied ? 'success' : 'copy'}
            disabled={disabled}
            onClick={handleClick}
            className={className}>
            {onSelect ? `Select ${label}` : copied ? 'Copied!' : `Copy ${label}`}
        </Button>
    );
};

const LyricsResult = memo(({ lyric, onSelect }: { lyric: T_LyricsRecord; onSelect?: (lyrics: string) => void }) => {
    const badgeText = lyric.instrumental ? 'Instrumental' : lyric.syncedLyrics ? 'Synced' : 'Plain';

    const badgeClass = lyric.instrumental
        ? 'text-accent border-accent/30 bg-accent/10'
        : lyric.syncedLyrics
          ? 'text-highlight border-highlight/30 bg-highlight/10'
          : 'text-text-secondary border-border bg-secondary/50';

    const defaultTab = lyric.syncedLyrics ? 'synced' : 'plain';

    const formattedDuration = lyric.duration ? formatTimeDuration(lyric.duration * 1000, lyric.duration >= 3600 ? 'hours' : 'minutes') : 'N/A';

    const fallbackMessage = useMemo(() => LYRICS_UNAVAILABLE_MESSAGES[Math.abs(lyric.id) % LYRICS_UNAVAILABLE_MESSAGES.length], [lyric.id]);

    return (
        <details className="group relative border-b py-4">
            <summary
                title={`${lyric.trackName} - ${lyric.artistName}`}
                className="text-text-primary flex cursor-pointer list-none items-center justify-between gap-3 select-none [&::-webkit-details-marker]:hidden">
                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-semibold">{lyric.trackName}</span>

                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium ${badgeClass}`}>{badgeText}</span>
                    </div>

                    <p className="text-text-secondary truncate text-sm">
                        {lyric.artistName} • {lyric.albumName || 'Unknown Album'} • {formattedDuration}
                    </p>
                </div>

                <Icon icon="down" className="text-text-secondary size-5 shrink-0 transition-transform duration-200 group-open:rotate-180" />
            </summary>

            {lyric.instrumental ? (
                <div className="text-text-secondary mt-3 rounded-lg border border-dashed p-4 text-center text-sm">
                    This track is marked as instrumental — no lyrics available.
                </div>
            ) : (
                <div className="mt-4 space-y-3">
                    <Tabs defaultValue={defaultTab}>
                        <TabsList className="w-full">
                            <TabsTrigger value="synced" className="flex-1 text-sm" disabled={!lyric.syncedLyrics && Boolean(lyric.plainLyrics)}>
                                Synced Lyrics
                            </TabsTrigger>

                            <TabsTrigger value="plain" className="flex-1 text-sm" disabled={!lyric.plainLyrics && Boolean(lyric.syncedLyrics)}>
                                Plain Lyrics
                            </TabsTrigger>

                            <TabsIndicator />
                        </TabsList>

                        <TabsContent>
                            <TabsPanel value="synced" className="space-y-3 p-0 pt-2">
                                <div className="relative">
                                    {lyric.syncedLyrics && (
                                        <CopyButton
                                            iconOnly
                                            content={lyric.syncedLyrics}
                                            label="Synced Lyrics"
                                            onSelect={onSelect}
                                            className="absolute top-2 right-2 z-10"
                                        />
                                    )}

                                    <pre className="shadow-pressed-xs text-text-secondary sm:scrollbar-thin bg-primary/50 font-karla max-h-80 overflow-y-auto rounded-lg border p-3 pr-12 text-sm leading-relaxed whitespace-pre-wrap">
                                        {lyric.syncedLyrics || fallbackMessage}
                                    </pre>
                                </div>

                                <div className="flex justify-center">
                                    <CopyButton
                                        content={lyric.syncedLyrics || ''}
                                        label="Synced Lyrics"
                                        onSelect={onSelect}
                                        disabled={!lyric.syncedLyrics}
                                    />
                                </div>
                            </TabsPanel>

                            <TabsPanel value="plain" className="space-y-3 p-0 pt-2">
                                <div className="relative">
                                    {lyric.plainLyrics && (
                                        <CopyButton
                                            iconOnly
                                            content={lyric.plainLyrics}
                                            label="Plain Lyrics"
                                            onSelect={onSelect}
                                            className="absolute top-2 right-2 z-10"
                                        />
                                    )}

                                    <pre className="shadow-pressed-xs text-text-secondary sm:scrollbar-thin bg-primary/50 font-karla max-h-80 overflow-y-auto rounded-lg border p-3 pr-12 text-sm leading-relaxed whitespace-pre-wrap">
                                        {lyric.plainLyrics || fallbackMessage}
                                    </pre>
                                </div>

                                <div className="flex justify-center">
                                    <CopyButton
                                        content={lyric.plainLyrics || ''}
                                        label="Plain Lyrics"
                                        onSelect={onSelect}
                                        disabled={!lyric.plainLyrics}
                                    />
                                </div>
                            </TabsPanel>
                        </TabsContent>
                    </Tabs>
                </div>
            )}
        </details>
    );
});

LyricsResult.displayName = 'LyricsResult';

const SearchLyrics = ({ defaultParams = {}, onSelect }: { defaultParams?: Partial<T_LyricsQuery>; onSelect?: (lyrics: string) => void }) => {
    const [lyrics, setLyrics] = useState<T_LyricsRecord[] | null>(null);

    const fieldPrefix = useId();
    const [showAdvanced, setShowAdvanced] = useState(Boolean(defaultParams.trackName));

    const {
        handleSubmit,
        setError,
        clearErrors,
        register,
        reset,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(LyricsQuerySchema),
        shouldUnregister: true,

        defaultValues: {
            q: '',
            trackName: '',
            artistName: '',
            albumName: '',
            ...defaultParams,
        },
    });

    function fieldProps(name: 'q' | 'trackName' | 'artistName' | 'albumName' | 'duration') {
        const id = fieldPrefix + '-' + name;
        return {
            ...register(name),
            id,
            'aria-invalid': Boolean(errors[name]),
            'aria-describedby': errors[name] ? id + '-error' : undefined,
        };
    }

    const submitSearchLyrics = async (data: T_LyricsQuery) => {
        if (isSubmitting) return;
        clearErrors();

        setLyrics(null);

        let res;
        try {
            res = await getLyrics(data);
        } catch {
            setError('root', { message: 'Could not reach the lyrics service. Check your connection and try again.' });
            return;
        }

        if (res.success) {
            const records = Array.isArray(res.payload) ? res.payload : [res.payload];

            setLyrics(records);
        } else {
            res.data?.forEach((err) => {
                const field = err.path[0];

                if (field === 'q' || field === 'trackName' || field === 'artistName' || field === 'albumName' || field === 'duration') {
                    setError(field, { message: err.message });
                }
            });

            setError('root', { message: res.message });
        }
    };

    const handleClear = () => {
        setShowAdvanced(false);
        reset({
            q: '',
            trackName: '',
            artistName: '',
            albumName: '',
            duration: undefined,
        });
        clearErrors();

        setLyrics(null);
    };

    return (
        <div className="space-y-5 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-text-primary text-lg font-semibold">Find lyrics</h2>

                <span className="text-text-secondary text-xs">Source: LRCLIB</span>
            </div>

            <form onSubmit={handleSubmit(submitSearchLyrics)} className="space-y-3">
                <fieldset disabled={isSubmitting} className="min-w-0 space-y-3 disabled:opacity-75">
                    <div className="flex flex-col items-start gap-3 sm:flex-row">
                        <FormField id={fieldPrefix + '-q'} error={errors.q?.message}>
                            <IconInput
                                aria-label="Song title or artist"
                                icon="search"
                                type="search"
                                placeholder="Song title or artist"
                                {...fieldProps('q')}
                            />
                        </FormField>

                        <Button type="submit" variant="highlight" className="w-full sm:w-auto" icon={isSubmitting ? 'loading' : 'search'}>
                            {isSubmitting ? 'Searching...' : 'Search'}
                        </Button>
                    </div>

                    <div className="flex items-center justify-between">
                        <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
                            Clear
                        </Button>

                        <Button
                            type="button"
                            onClick={() => setShowAdvanced((prev) => !prev)}
                            aria-expanded={showAdvanced}
                            variant="transparent"
                            size="sm"
                            icon={showAdvanced ? 'up' : 'down'}>
                            {showAdvanced ? 'Hide Advanced Search' : 'Advanced Search'}
                        </Button>
                    </div>

                    {showAdvanced && (
                        <div className="bg-secondary/30 grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
                            <FormField id={fieldPrefix + '-trackName'} label="Track Name" error={errors.trackName?.message}>
                                <Input placeholder="e.g. Departure Lane" disabled={isSubmitting} {...fieldProps('trackName')} />
                            </FormField>

                            <FormField id={fieldPrefix + '-artistName'} label="Artist Name" error={errors.artistName?.message}>
                                <Input placeholder="e.g. Umair & Talha Anjum" disabled={isSubmitting} {...fieldProps('artistName')} />
                            </FormField>

                            <FormField id={fieldPrefix + '-albumName'} label="Album Name" error={errors.albumName?.message}>
                                <Input placeholder="e.g. My Terrible Mind" disabled={isSubmitting} {...fieldProps('albumName')} />
                            </FormField>

                            <FormField id={fieldPrefix + '-duration'} label="Duration (sec)" error={errors.duration?.message}>
                                <Input placeholder="e.g. 167" type="number" min={1} disabled={isSubmitting} {...fieldProps('duration')} />
                            </FormField>
                        </div>
                    )}
                </fieldset>

                <ErrorAlert role="alert" text={errors.root?.message} />
            </form>

            {isSubmitting && (
                <div
                    role="status"
                    className="text-text-secondary flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-8 text-sm">
                    <Icon icon="loading" className="text-highlight size-8" />

                    <span>Searching lyrics...</span>
                </div>
            )}

            {!isSubmitting && lyrics && (
                <div className="space-y-3 pt-2">
                    <hr className="border-border/60" />

                    <div className="flex items-center justify-between">
                        <h3 className="font-aladin text-text-primary text-xl tracking-wider">Search Results</h3>

                        <span className="text-text-secondary bg-secondary/60 rounded-full border px-2.5 py-0.5 text-xs font-medium">
                            {lyrics.length} {lyrics.length === 1 ? 'result' : 'results'}
                        </span>
                    </div>

                    {lyrics.length > 0 ? (
                        <div className="space-y-3">
                            {lyrics.map((lyric) => (
                                <LyricsResult key={lyric.id} lyric={lyric} onSelect={onSelect} />
                            ))}
                        </div>
                    ) : (
                        <div className="text-text-secondary flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center text-sm">
                            <Icon icon="search" className="size-8 opacity-40" />

                            <p>No lyrics found. Try adjusting your search query or using Advanced Search.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default memo(SearchLyrics);
