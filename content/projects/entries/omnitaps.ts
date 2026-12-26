import type { Project } from "../../types";

export const omnitaps: Project = {
  slug: "omnitaps",
  name: "Omnitaps",
  icon: "globe",
  lang: "React 19 / Serverless",
  contribution:
    "I built the guest and operator interfaces and routed the production APIs through one serverless function, including the payment webhooks.",
  thumbnail: {
    src: "/projects/omnitaps.png",
    caption: "In the Koffee Kulture demo, guests tap a price to add a drink to their order.",
    background: "#f1ead9",
  },
  demo: {
    href: "https://omnitaps.vercel.app/demo/koffee-kulture#menu",
    label: "Try the Koffee Kulture menu",
  },
  summary:
    "Cafés can publish a branded menu, take orders and manage guest Wi-Fi from one platform. Try the Koffee Kulture menu to see the guest experience.",
  tags: [
    "React 19",
    "Supabase",
    "Prisma",
    "Stripe",
    "Serverless",
    "Docker",
  ],
  filters: ["software"],
  featured: true,
  metrics: [
    { value: "1", label: "catch-all function under the 12-function cap" },
    { value: "3", label: "live integrations: Stripe, Resend, Twilio" },
    { value: "2", label: "arch image on GHCR (amd64 + arm64)" },
  ],
  repo: "https://github.com/amouriii/Omnitaps",
  bullets: [
    "Shipped a live multi-tenant platform (omnitaps.vercel.app) spanning guest-facing café sites, QR menus, reviews, chatbot, and a full operator console with Supabase Auth-scoped admin routes.",
    "Condensed all production APIs into a single catch-all Serverless Function (`api/[...path].js`) with an internal route table, staying under Vercel Hobby's 12-function cap while supporting Stripe webhooks (bodyParser off, 30s maxDuration).",
    "Implemented captive Wi-Fi onboarding with OTP delivery over email (Resend) and SMS (Twilio), Stripe checkout + webhooks, and graceful demo fallbacks when Prisma or the seed tenant is unavailable.",
    "Published a multi-arch (amd64 + arm64) Docker image to GHCR with build-time `VITE_*` arg handling, plus one-command setup (`npm run setup`) and deploy (`npm run launch`) scripts.",
  ],
};
