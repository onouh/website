"use client";

import { useEffect, useRef } from "react";
import { profile } from "@/content/profile";

export function RegionSwitch() {
  const choices = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    const selected = document.documentElement.dataset.region ?? "EG";
    choices.current?.querySelectorAll("input").forEach(input => {
      input.checked = input.value === selected;
    });
  }, []);

  return (
    <fieldset ref={choices} className="region-switch flex h-10 rounded-[var(--radius)] border border-[var(--border-2)] p-0.5">
      <legend className="sr-only">Contact location</legend>
      {profile.phones.map(({ region, location }) => (
        <label key={region} className="relative flex" title={location}>
          <input
            type="radio"
            name="contact-region"
            value={region}
            defaultChecked={region === "EG"}
            aria-label={`${region} — ${location}`}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            onInput={() => {
              document.documentElement.dataset.region = region;
              try {
                localStorage.setItem("contact-region", region);
              } catch {
                // Switching still works in browsers that block storage.
              }
            }}
          />
          <span className="grid w-11 place-items-center rounded-md font-[family-name:var(--font-jetbrains)] text-xs font-medium text-[var(--text-mid)]">
            {region}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
