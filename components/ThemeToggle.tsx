"use client";

import { useRef, type MouseEvent } from "react";

type ThemeChange = { theme: "light" | "dark"; transition?: ViewTransition };

/**
 * Light/dark toggle. The site's default follows the OS (no data-theme
 * attribute — the CSS media query owns it); clicking writes an explicit
 * <html data-theme> and persists it in localStorage. The intro-curtain
 * boot script re-applies the stored choice before first paint, so reloads
 * never flash the wrong palette.
 *
 * The icon (sun ↔ moon) is driven purely by CSS scoped to the same
 * dark-selection selectors the token block uses — no React state, no
 * hydration mismatch, correct icon even before hydration completes.
 */
export function ThemeToggle() {
  const pending = useRef<ThemeChange | null>(null);

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    // A second tap can arrive before the browser takes the first snapshot.
    const current = pending.current?.theme ?? root.dataset.theme ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const theme = current === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("theme", theme);
    } catch {}

    const instant = event.detail === 0 || window.matchMedia(
      "(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-contrast: more)"
    ).matches;

    // Reverse the old snapshot in place, without flashing a completed theme.
    if (!instant && pending.current?.transition) {
      const sweep = document.getAnimations().find(animation =>
        animation instanceof CSSAnimation && animation.animationName === "theme-sweep"
      );
      if (sweep && sweep.playState !== "finished") {
        pending.current.theme = theme;
        sweep.reverse();
        return;
      }
    }

    pending.current?.transition?.skipTransition();
    pending.current = null;
    delete root.dataset.themeMotion;
    if (instant) {
      root.dataset.theme = theme;
      return;
    }

    const change: ThemeChange = { theme };
    pending.current = change;
    const finish = () => {
      if (pending.current !== change) return;
      root.dataset.theme = change.theme;
      pending.current = null;
      delete root.dataset.themeMotion;
    };

    if (typeof document.startViewTransition !== "function" ||
        !CSS.supports("mask-image", "linear-gradient(black, transparent)")) {
      root.dataset.themeMotion = "fade";
      root.dataset.theme = theme;
      window.setTimeout(finish, 250);
      return;
    }

    change.transition = document.startViewTransition(() => {
      if (pending.current !== change) return;
      root.dataset.themeMotion = "sweep";
      root.dataset.theme = theme;
    });
    void change.transition.finished.then(finish, finish);
  };

  return (
    <button
      type="button"
      className="theme-toggle relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-[var(--border-2)] text-[var(--text)] transition-transform duration-100 ease-out motion-safe:active:scale-95"
      onClick={toggle}
      aria-label="Toggle color theme"
      title="Toggle color theme"
    >
      {/* Moon: shown on light (click → dark). Sun: shown on dark (click → light). */}
      <svg
        aria-hidden
        className="theme-toggle-moon h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
      <svg
        aria-hidden
        className="theme-toggle-sun h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
