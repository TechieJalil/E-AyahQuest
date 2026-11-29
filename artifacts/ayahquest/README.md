# AyahQuest

AyahQuest is a browser-only Quran learning companion. Preferences, quiz rounds, and completed practice-session activity are stored in this browser's local storage; there is no account, backend, or database.

## Run locally

From this folder, use the repository-installed workspace dependencies and provide the Vite port and base path required by the artifact config:

```sh
PORT=5173 BASE_PATH=/ npm run dev
```

For a production bundle, run `PORT=5173 BASE_PATH=/ npm run build`. Set `BASE_PATH` to the mount path used by your host when it is not `/`.

## Quran data and recitation

The app makes unauthenticated, public CORS requests to Quran.com API v4:

- `GET https://api.quran.com/api/v4/chapters?language=en`
- `GET https://api.quran.com/api/v4/verses/by_chapter/{chapterId}?fields=text_uthmani&per_page=50&page={page}`
- `GET https://api.quran.com/api/v4/recitations/7/by_chapter/{chapterId}?per_page=50&page={page}`
- `GET https://api.quran.com/api/v4/resources/recitations?language=en`

Audio URLs are taken only from returned `audio_files[].url` values and resolved against `https://verses.quran.com/`. Reciter id 7 is shown as returned by the API. Quran text is taken from the returned `text_uthmani` field.

## Offline behavior

Successful API responses are cached in browser local storage. If a network request fails, the app uses that cached response first. When there is no cached chapter or verse response, the verified local dataset at `src/data/quranFallback.js` is used and the interface labels it as offline fallback. The local fallback contains Quran text only and has no configured audio; in that case the quiz continues in text-identification mode. When no real cached/API audio URL is available, the app states that recitation audio is unavailable. No placeholder audio is used.

The listening quiz has Easy (identify the Surah), Medium (identify the verse reference), and Hard (choose the next verified Arabic verse) challenges. Correct answers award 10 points. Completed quiz logs preserve question count, correct/incorrect counts, points, source verse keys, and chapter metadata.

## Security and privacy

The current Quran Foundation Content API uses OAuth. This app intentionally uses public CORS v4 endpoints and sends no credentials. **Do not put a client secret or any other private API credential in this browser app.** User learning activity and preferences remain on the current device unless the user clears them.
