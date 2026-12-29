'use client';

import { Suspense } from 'react';

import { useSearchParams } from 'next/navigation';

import { LinkedAccountProvider } from '@prisma/client';

import ErrorCard from '@/components/layout/ErrorCard';
import { Button } from '@/components/ui/Button';
import { ConnectAccount } from '@/components/ui/LinkedAccountButtons';
import APP_ROUTES from '@/constants/routes/app.routes';
import ErrorHandler from '@/lib/utils/ErrorHandler.utils';

const Page = () => {
    return (
        <main className="h-calc-full-height grid place-items-center">
            <Suspense fallback={<div>Loading...</div>}>
                <LinkAccountError />
            </Suspense>
        </main>
    );
};

const LinkAccountError = () => {
    const searchParams = useSearchParams();
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');
    const linkAccountType = searchParams.get('linkAccountType');
    const isValidProvider =
        linkAccountType !== null && Object.values(LinkedAccountProvider).includes(linkAccountType as LinkedAccountProvider);
    const errorMessage = ErrorHandler.getMessage(error);

    return (
        <ErrorCard message={errorDescription || errorMessage}>
            {isValidProvider && (
                <Button asChild>
                    <ConnectAccount className="button" account={linkAccountType as LinkedAccountProvider} callBackUrl={APP_ROUTES.ROOT} />
                </Button>
            )}
        </ErrorCard>
    );
};

export default Page;
