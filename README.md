# Omar Nouh’s portfolio

[Live site](https://onouh.vercel.app)

A portfolio of engineering projects, work experience, and education. Project case studies pair typed project data with MDX write-ups.

Built with Next.js App Router, React, TypeScript, and Tailwind CSS. GitHub Actions runs TypeScript, ESLint, and Playwright end-to-end tests on pull requests and pushes to `main`.

## Local development

Use Node.js 26 to match CI. No API keys are required for local development.

```sh
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). Optional contact form and canonical URL settings are in [`.env.example`](.env.example).

## Build and test

```sh
npx next typegen
npx tsc --noEmit
npm run lint
npm run build
```

Install Chromium once, then run the suite. Playwright builds and serves the production site on port 3111 with email delivery disabled.

```sh
npx playwright install chromium
npx playwright test
```

## Directory layout

- `app/` contains pages, API routes, metadata, and global styles.
- `components/` holds shared UI and interactions.
- `content/` contains profile data, project details, and MDX case studies.
- `lib/` handles MDX rendering, structured data, analytics, and contact logic.
- `public/` serves project images and résumé PDFs.
- `tests/e2e/` contains the Playwright suite.
