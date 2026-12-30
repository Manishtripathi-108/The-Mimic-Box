import { redirect } from 'next/navigation';

import APP_ROUTES from '@/constants/routes/app.routes';

export default function LegacyLyricsPage() {
    redirect(APP_ROUTES.MUSIC.LYRICS);
}
