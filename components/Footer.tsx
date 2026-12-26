import { ContactDetails } from "@/components/ContactDetails";
import { IbmWordmark } from "@/components/IbmWordmark";
import { TrackedLink } from "@/components/TrackedLink";
import { profile } from "@/content/profile";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto flex flex-wrap items-start justify-between gap-6 border-t border-[var(--border)] px-[var(--gutter)] py-8">
      <div className="flex items-center gap-3">
        <IbmWordmark name={profile.name} />
        <span className="text-xs text-[var(--text-dim)]">© {year}</span>
      </div>
      <ul aria-label="Contact details" className="flex flex-wrap gap-x-5 gap-y-2 font-[family-name:var(--font-jetbrains)] text-xs text-[var(--text-mid)] md:max-w-sm">
        <ContactDetails placement="footer" />
      </ul>
      <div className="flex gap-5">
        {profile.social.map((link) => (
          <TrackedLink
            key={link.href}
            className="text-sm text-[var(--text-dim)] transition-colors hover:text-[var(--amber)]"
            href={link.href}
            target="_blank"
            rel="noreferrer"
            event="social_click"
            properties={{ network: link.label, placement: "footer" }}
          >
            {link.label}
          </TrackedLink>
        ))}
      </div>
    </footer>
  );
}
