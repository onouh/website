This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Portfolio activity

Run `npm run funnel` with the authenticated Vercel CLI to compare the last 30 minutes of production activity. Each row groups events by the most recently viewed case study in the current tab. Attribution expires after 30 minutes. `direct` includes visits without a recent project or without session storage. The totals count actions, so one person can contribute multiple views or downloads.

- `case_study_view`, `demo_open`, `pdf_download` and `email_copy` count visits, demo clicks, download requests and successful clipboard writes.
- `contact_submit` counts submissions that pass server validation, the honeypot and the timing check.
- `contact_accepted` means Resend accepted a message for sending.
- `contact_delivered` means Resend received confirmation from the receiving mail server. The subsequent Gmail forwarding rule is separate. Only a check of both inboxes can confirm the second copy.

The report reads the hosting plan’s short-lived runtime logs. It deduplicates retries within the selected window by event type and message ID. A delivery may fall in a later window than its submission. The event records contain a project slug, event type and opaque event or mail ID. They exclude names, addresses, email subjects and form text.

To configure delivery tracking for another deployment, subscribe to `email.delivered` at `https://<your-domain>/api/resend` in Resend and store its signing secret in the production `RESEND_WEBHOOK_SECRET` variable before deploying. The endpoint verifies the signature on the original request body. Only mail tagged `source=portfolio_contact` with the portfolio subject prefix counts. The existing Gmail filter matches the sender, recipient and that subject prefix.
