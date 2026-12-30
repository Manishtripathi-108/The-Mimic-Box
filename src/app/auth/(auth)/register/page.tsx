import { Metadata } from 'next';

import RegisterForm from '@/app/auth/_components/Register';
import APP_ROUTES from '@/constants/routes/app.routes';

export const metadata: Metadata = {
    title: 'Register',
    description: 'Create an account on Songsmith to get started. Join us today!',
    openGraph: {
        title: 'Register',
        description: 'Create an account on Songsmith to get started. Join us today!',
        url: `${process.env.NEXT_PUBLIC_URL}${APP_ROUTES.AUTH.REGISTER}`,
        type: 'website',
        images: [
            {
                url: `${process.env.NEXT_PUBLIC_URL}/web-app-manifest-512x512.png`,
                width: 512,
                height: 512,
                alt: 'Songsmith Logo',
            },
        ],
        siteName: 'Songsmith',
        locale: 'en_US',
    },
};

const Page = () => {
    return <RegisterForm />;
};

export default Page;
