# MIVLO frontend

Next.js 16 (App Router) + Tailwind CSS v4 + Redux Toolkit / RTK Query, talking to the Express API in `../backend`.

## Run

```bash
# 1. backend (in ../backend):  npm run dev     → http://localhost:5000
# 2. frontend (here):
npm install
npm run dev                                   # → http://localhost:3000
```

The API URL is in `.env.local` (`NEXT_PUBLIC_API_URL=http://localhost:5000/api`).

## Folder map

```
src/
  app/
    layout.tsx            root: fonts, theme script (no dark-mode flash), <Providers> in <Suspense>
    icon.svg / icon.png / apple-icon.png / manifest.ts   app icon + installable PWA
    (auth)/login, signup  guest-only pages
    (main)/               pages behind login (AppShell = sidebar / mobile nav)
      page.tsx            home feed (infinite scroll)
      search/ create/ inbox/ settings/
      p/[postId]/         one post: likes, comments, edit/delete, send
      u/[username]/       profile: follow, followers/following, post grid
    store/                Redux (same layout as PLUMP)
      index.ts            makeStore()
      hooks.ts            useAppDispatch / useAppSelector
      slices/             userSlice (token + me), uiSlice (theme, toasts, share modal)
      services/           RTK Query: api.ts (base + 401 → logout) and one file per
                          backend feature (authApi, postApi, likeApi, commentApi,
                          followApi, userApi, feedApi, shareApi)
      types.ts            response shapes from backend/src/docs/openapi.ts
  components/             ui/ (Button, Modal, Avatar, Logo…), layout/, post/, user/, auth/
  lib/                    providers.tsx, utils.ts, useDebounce.ts
scripts/make-icons.mjs    regenerates the PNG icons from src/app/icon.svg
```

## Colours

Defined once in `src/app/globals.css` as CSS variables (light + `.dark`), used as
Tailwind classes: `bg-bg`, `bg-surface`, `text-fg`, `text-muted`, `border-line`,
`bg-accent`, `bg-story` (amber → pink → violet gradient), `text-story`.
