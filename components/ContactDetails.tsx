import { CopyEmail } from "@/components/CopyEmail";
import { profile } from "@/content/profile";
import { TrackedLink } from "@/components/TrackedLink";

export function LocationName() {
  return profile.phones.map(({ region, location }) => (
    <span key={region} data-contact-region={region}>{location}</span>
  ));
}

export function ContactDetails({
  placement,
}: {
  placement: "contact" | "about" | "resume" | "footer";
}) {
  return (
    <>
      {profile.phones.map(({ region, location, tel, display }) => (
        <li key={region} data-contact-region={region} className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span>{location}</span>
          <a className="whitespace-nowrap hover:text-[var(--amber)]" href={`tel:${tel}`}>
            {display}
          </a>
        </li>
      ))}
      {[profile.email, profile.secondaryEmail].map((address) => (
        <li key={address} className={placement === "contact" ? "flex flex-wrap items-center gap-2" : undefined}>
          <TrackedLink
            event="email_click"
            properties={{ placement }}
            className="contact-email hover:text-[var(--amber)]"
            href={`mailto:${address}`}
          >
            {address}
          </TrackedLink>
          {placement === "contact" && <CopyEmail address={address} />}
        </li>
      ))}
    </>
  );
}
