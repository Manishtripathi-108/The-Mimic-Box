# Songsmith

Songsmith is a web app for listening to music, working with audio files, tracking anime and manga, and playing Tic-Tac-Toe. Its **lyrics sync editor** turns a local audio file and a few lines of text into a timed `.lrc` file you can use in a compatible player.

[GitHub repository](https://github.com/Manishtripathi-108/songsmith)

## Explore the app

| Area | What you can do | Where to start |
| --- | --- | --- |
| Music | Search JioSaavn for tracks, albums, artists, and playlists. Manage the playback queue and use the mini player while browsing. | `/music/js` |
| Lyrics | Search LRCLIB by song or artist, narrow results by album and duration, and copy plain or synced lyrics. Create your own timestamps in the Sync editor. | `/music/lyrics` |
| Audio tools | Convert multiple files, adjust output settings, and edit tags, cover art, and lyrics. | `/audio/converter` and `/audio/tags-editor` |
| Spotify | Browse personal listening stats and playlists, then review duplicate tracks before removing them. Requires a linked account and enabled Spotify access. | `/music/dashboard` and `/tune-sync/remove-duplicates` |
| AniList | Browse anime and manga, open title details, and update entries in your linked lists. | `/anilist/search/anime` and `/anilist/search/manga` |
| Games | Play Classic or Ultimate Tic-Tac-Toe locally. Online matches use Socket.IO. | `/games/tic-tac-toe` |

**Try it without an account:** Open [Classic Tic-Tac-Toe](http://localhost:3000/games/tic-tac-toe/classic) or [Ultimate Tic-Tac-Toe](http://localhost:3000/games/tic-tac-toe/ultimate) once the dev server is running. Music, audio tools, AniList, and online games require sign-in.

### Create a synced lyrics file

1. Sign in and open **Music → Lyrics → Sync editor**. You can use the editor without linking Spotify.
2. Choose an audio file from your device and paste your text, one line per phrase. The editor plays the audio locally.
3. Start playback and press **Mark line** at the beginning of each phrase. Use **Undo** to redo the last mark.
4. Once every line has a timestamp, replay the track to follow the highlighted line. Select a timestamped row to seek to that phrase.
5. Choose **Export .lrc** before leaving the page. The download uses the audio file’s base name and stores each timestamp in `[mm:ss.xx]` format.

The [timing editor](src/app/%28protected%29/%28tools%29/music/lyrics/TimingEditor.tsx) reads the browser’s playback clock, rejects duplicate or decreasing timestamps, and builds the download locally. The [search component](src/app/%28protected%29/%28tools%29/music/lyrics/SearchLyrics.tsx) also powers the audio tag editor’s lyrics picker.

## Run locally

Use Node.js 22 LTS, npm, and a PostgreSQL database for development. The app uses Next.js 15, React 19, TypeScript, Tailwind CSS, Auth.js, and Prisma.

### 1. Configure the environment

From the repository root, copy [.env.example](.env.example) to `.env`. In PowerShell, run:

```powershell
Copy-Item .env.example .env
```

On macOS or Linux, use `cp .env.example .env`. Set the following values before installing dependencies:

| Variable | Local value |
| --- | --- |
| `NEXT_PUBLIC_APP_NAME` | `"Songsmith"` |
| `NEXT_PUBLIC_URL` | `http://localhost:3000` |
| `DATABASE_URL` | A connection string for a dedicated development database, such as `postgresql://user:password@localhost:5432/songsmith_dev` |
| `AUTH_SECRET` | A random secret. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. |

### 2. Install and start

**Check the database URL first.** The [postinstall script](package.json) generates the Prisma client and applies pending migrations to the configured database. The database must be reachable during installation.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To try signed-in features, configure a sign-in method below. You can manage provider connections at `/user/linked-accounts`.

### 3. Configure the features you use

| Feature | Configuration |
| --- | --- |
| Email registration and password reset | Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS`. Set `SMTP_FROM` if the verified sender address differs from `SMTP_USER`. Password sign-in requires a verified email address. |
| Google or GitHub sign-in | Set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, or `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET`. Register the matching callback path below. |
| AniList | Set `AUTH_ANILIST_ID` and `AUTH_ANILIST_SECRET`, then link an AniList account. |
| Spotify | Set `AUTH_SPOTIFY_ID`, `AUTH_SPOTIFY_SECRET`, and `AUTH_SPOTIFY_SCOPES`. Set `SPOTIFY_PREMIUM_MEMBER=true` if the development account has Premium. |
| Audio conversion and tags | For the built-in server path, install `ffmpeg` and `ffprobe` on the server’s PATH and set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. To send files to a separate audio service, set `NEXT_PUBLIC_EXTERNAL_AUDIO_BASE_URL` to its base URL. |
| Online Tic-Tac-Toe | The [Socket.IO client](src/hooks/useSocket.ts) expects a compatible WebSocket server at `NEXT_PUBLIC_URL`. The development script starts Next.js only. |

Use the app’s origin followed by the callback path for each provider. For example, the local Spotify callback is `http://localhost:3000/api/auth-link-account/spotify/callback`.

| Provider | Callback path |
| --- | --- |
| Google | `/api/auth/callback/google` |
| GitHub | `/api/auth/callback/github` |
| Spotify | `/api/auth-link-account/spotify/callback` |
| AniList | `/api/auth-link-account/anilist/callback` |

By default, the [Spotify policy](src/lib/config/spotify-policy.config.ts) enforces the Premium check and redirects restricted pages to JioSaavn. See [the route list](src/constants/routes/spotify-blocked.routes.ts) for affected pages. The other switches are `SPOTIFY_ENFORCE_PREMIUM_REQUIREMENT`, `SPOTIFY_SHOW_POLICY_NOTICE`, and `SPOTIFY_DISABLE_REMOVED_ENDPOINTS`.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run lint` | Run the project lint script. |
| `npx tsc --noEmit` | Check TypeScript without emitting JavaScript. |
| `npm run build` | Build the app and run the sitemap generator. |
| `npm start` | Serve the production build. |
| `npm run db:generate` | Regenerate the Prisma client. |
| `npm run db:mig:dev -- describe_change` | Create and apply a named development migration. |
| `npm run db:mig:deploy` | Apply pending migrations. |
| `npm run db:studio` | Inspect development data in Prisma Studio. |

## Code map

- [Routes](src/app) and [access checks](src/middleware.ts) define public pages, sign-in redirects, and provider restrictions.
- [Server actions](src/actions) validate requests and call [services](src/lib/services) for external APIs and audio processing.
- [Contexts](src/contexts) manage shared state such as playback and downloads. [Components](src/components) contain shared controls and page views.
- [Prisma schema](prisma/schema.prisma) and [migrations](prisma/migrations) describe the PostgreSQL data model.
- [Next.js configuration](next.config.ts) builds the [Serwist worker](src/app/sw.ts) for production and precaches the FFmpeg assets in [public/download](public/download). The worker is disabled during development.

## Contributing

Create a feature branch, run the checks relevant to your change, and open a pull request against `main`. For UI changes, include a screenshot and the steps to reproduce the behavior.

## License

[MIT](LICENSE)
