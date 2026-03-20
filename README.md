# PAWMATE Central

PAWMATE is a React + Vite storefront and CMS for dog owners, with Supabase powering auth, content, marketplace data, uploads, and admin management.

## Local development

Requirements:

- Node.js 20+
- npm
- a configured Supabase project

Setup:

```sh
npm install
cp .env.example .env
npm run dev
```

The app runs on `http://127.0.0.1:8080`.

## Main scripts

```sh
npm run dev
npm run build
npm test
npm run preview
```

## Render deployment

This repo is ready for Render static hosting.

- build command: `npm install && npm run build`
- publish directory: `dist`
- SPA rewrites are configured in [render.yaml](/d:/pawmate/pawmate-central/render.yaml) and [public/_redirects](/d:/pawmate/pawmate-central/public/_redirects)

Set these environment variables in Render:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## Supabase

The project expects these environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Database migrations live in [supabase/migrations](/d:/pawmate/pawmate-central/supabase/migrations).

## Tech stack

- Vite
- React
- TypeScript
- Tailwind CSS
- Radix UI
- Supabase
