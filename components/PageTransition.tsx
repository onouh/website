"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

/** Direction of a route change, in iOS navigation-stack terms. */
type Direction = "push" | "pop" | "lateral" | "none";

/** Navigation depth: home < top-level pages < project case studies. */
function depthOf(path: string): number {
  if (path === "/") return 0;
  if (/^\/projects\/.+/.test(path)) return 2;
  return 1;
}

function directionBetween(from: string, to: string): Direction {
  const fromDepth = depthOf(from);
  const toDepth = depthOf(to);
  if (fromDepth !== toDepth) return toDepth > fromDepth ? "push" : "pop";
  return from === to ? "none" : "lateral";
}

// Keep the direction of travel without sliding text across the viewport.
const ENTER_X = { push: 16, pop: -16, lateral: 10, none: 0 };

// Layout effect so the from-transform lands before the new page paints
// (no flash of the page at rest). SSR-safe variant.
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** This tab's in-app journey stack (sessionStorage), maintained across ALL
 * route changes. EdgeSwipeBack reads it at commit time to decide between
 * history.back() (in-app arrival — preserves scroll/filter state) and a
 * push to the gallery (deep link). */
export const JOURNEY_KEY = "on-journey";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement | null>(null);
  const prevPathRef = useRef<string | null>(null);

  useIsomorphicLayoutEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    const el = ref.current;
    if (!el || prev === pathname) return;

    // A fresh document starts its own journey. Seed the first route too, so
    // swiping back after following a filtered gallery link preserves it.
    try {
      const arr: string[] = prev === null ? [] : JSON.parse(
        sessionStorage.getItem(JOURNEY_KEY) ?? "[]",
      );
      if (arr.length >= 2 && arr[arr.length - 2] === pathname) arr.pop();
      else arr.push(pathname);
      sessionStorage.setItem(JOURNEY_KEY, JSON.stringify(arr));
    } catch {
      // Storage unavailable: EdgeSwipeBack falls back to the gallery.
    }

    if (prev === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const direction = directionBetween(prev, pathname);
    const enter = ENTER_X[direction];
    const animation = el.animate(
      [
        { transform: `translateX(${enter}px)`, opacity: 0.7 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 250, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    return () => animation.cancel();
  }, [pathname]);

  return (
    <div ref={ref} className="flex flex-1 flex-col">
      {children}
    </div>
  );
}
