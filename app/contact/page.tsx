import type { Metadata } from "next";
import { TrackedLink } from "@/components/TrackedLink";
import { ContactForm } from "@/components/ContactForm";
import { PageShell, SectionHeader } from "@/components/PageChrome";
import { Reveal } from "@/components/motion";
import { profile } from "@/content/profile";
import { routeMetadata } from "@/content/seo";

export const metadata: Metadata = routeMetadata("/contact", {
  title: "Contact",
  description: `Get in touch with ${profile.name} — email, LinkedIn, and GitHub.`,
});

export default function ContactPage() {
  return (
    <PageShell muted>
      <SectionHeader index="06" label="Contact" title="Get in touch" />
      <div className="grid gap-12 md:grid-cols-2">
        <Reveal>
          <p className="mb-6 text-[var(--text-mid)]">
            Have a role or project in mind? Tell me what you’re building and how I can help.
          </p>
          <ul className="space-y-3">
            {[profile.email, profile.secondaryEmail].map((address) => (
              <li key={address}>
                <TrackedLink
                  event="email_click"
                  properties={{ placement: "contact" }}
                  className="font-[family-name:var(--font-jetbrains)] text-sm text-[var(--text-mid)] hover:text-[var(--amber)]"
                  href={`mailto:${address}`}
                >
                  {address}
                </TrackedLink>
              </li>
            ))}
            {profile.phones.map((phone) => (
              <li key={phone.tel}>
                <a
                  className="font-[family-name:var(--font-jetbrains)] text-sm text-[var(--text-mid)] hover:text-[var(--amber)]"
                  href={`tel:${phone.tel}`}
                >
                  {phone.display}
                </a>
              </li>
            ))}
            {profile.social.map((link) => (
              <li key={link.href}>
                <TrackedLink
                  event="social_click"
                  properties={{ network: link.label, placement: "contact" }}
                  className="font-[family-name:var(--font-jetbrains)] text-sm text-[var(--text-mid)] hover:text-[var(--amber)]"
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.short ?? link.label}
                </TrackedLink>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.1}>
          <ContactForm />
        </Reveal>
      </div>
    </PageShell>
  );
}
