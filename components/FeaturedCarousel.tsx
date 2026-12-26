"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type {
  CSSProperties,
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
} from "react";
import { ProjectCard } from "@/components/ProjectCard";
import { useReducedMotion } from "@/components/useMediaQuery";
import type { Project } from "@/content/types";

const DRAG_THRESHOLD = 10;
const SWIPE_FRACTION = 0.18;
const SWIPE_VELOCITY = 450;
const AUTO_ADVANCE_MS = 6000;
const SLIDE_DURATION_MS = 620;
const SLIDE_TRANSITION =
  "transform 620ms cubic-bezier(0.22, 1, 0.36, 1)";

function wrapIndex(index: number, count: number) {
  return ((index % count) + count) % count;
}

function nearestWrap(target: number, current: number, count: number) {
  const nearest = target + count * Math.round((current - target) / count);
  // Only the first and last slides have clones.
  return nearest < -1 || nearest > count ? target : nearest;
}

/** Read the current presentation value, including while a CSS transition is running. */
function liveX(element: HTMLElement) {
  const transform = getComputedStyle(element).transform;
  if (!transform || transform === "none") return 0;
  const matrix = transform.match(/^matrix\(([^)]+)\)$/);
  if (matrix) return Number.parseFloat(matrix[1].split(",")[4]) || 0;
  const matrix3d = transform.match(/^matrix3d\(([^)]+)\)$/);
  if (matrix3d) return Number.parseFloat(matrix3d[1].split(",")[12]) || 0;
  return 0;
}

type Flight = {
  token: number;
  index: number;
  timeout: number;
};

type Drag = {
  active: boolean;
  pointerId: number;
  startX: number;
  startY: number;
  startTrackX: number;
  step: number;
};

export function FeaturedCarousel({ projects }: { projects: Project[] }) {
  const id = useId();
  const count = projects.length;
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const indexRef = useRef(0);
  const motionTokenRef = useRef(0);
  const flightRef = useRef<Flight | null>(null);
  const dragRef = useRef<Drag>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startTrackX: 0,
    step: 1,
  });
  const historyRef = useRef<{ x: number; t: number }[]>([]);
  const draggedRef = useRef(false);
  const endGestureRef = useRef<((event: globalThis.PointerEvent) => void) | null>(null);
  const finishPointerRef = useRef<(pointerId: number) => void>(() => {});

  const [active, setActive] = useState(0);
  const [logical, setLogical] = useState(0);
  const reducedMotion = useReducedMotion();
  const [autoEnabled, setAutoEnabled] = useState(true);
  // Until the first observation the server-rendered controls aren't interactive.
  const [visible, setVisible] = useState<boolean | null>(null);
  const [held, setHeld] = useState(false);
  const [actionHovered, setActionHovered] = useState(false);
  const [keyboardFocused, setKeyboardFocused] = useState(false);

  const geometry = useCallback(() => {
    const track = trackRef.current;
    const firstSlide = track?.querySelector<HTMLElement>(".carousel-slide");
    if (!track || !firstSlide) return { step: 0, base: 0 };
    // Slot -1 is the leading clone. Measure the track inside the gutters,
    // and use layout widths so a neighbor's scale doesn't change the step.
    const width = parseFloat(getComputedStyle(firstSlide).width);
    const step = width + parseFloat(getComputedStyle(track).columnGap);
    return { step, base: (track.clientWidth - width) / 2 - step };
  }, []);

  const xForIndex = useCallback(
    (index: number) => {
      const { step, base } = geometry();
      return base - index * step;
    },
    [geometry],
  );

  const setTrackX = useCallback((track: HTMLElement, x: number) => {
    track.style.transform = `translate3d(${x}px, 0, 0)`;
  }, []);

  /** Stop at the live presentation value so a new slide always starts where the eye sees it. */
  const stopMotion = useCallback(() => {
    const track = trackRef.current;
    motionTokenRef.current += 1;
    const flight = flightRef.current;
    if (flight) window.clearTimeout(flight.timeout);
    flightRef.current = null;
    if (!track) return;
    const current = liveX(track);
    track.style.transition = "none";
    setTrackX(track, current);
  }, [setTrackX]);

  /** Normalize only after the clone has been painted at the end of the flight.
   * React state and inline transforms can otherwise race the browser's final
   * transition frame, making a boundary wrap snap back or briefly expose the
   * wrong clone. */
  const normalizeAfterWrap = useCallback(
    (track: HTMLElement, index: number, token: number) => {
      const wrapped = wrapIndex(index, count);
      if (wrapped === index) return;

      const realX = xForIndex(wrapped);
      track.style.transition = "none";
      setTrackX(track, realX);
      indexRef.current = wrapped;
      setLogical(wrapped);

      // Keep the transition disabled until the browser has committed the
      // real-slot position. Two frames cover both the style flush and paint
      // boundary in Chromium/WebKit without adding a visible pause.
      window.requestAnimationFrame(() => {
        if (motionTokenRef.current !== token) return;
        window.requestAnimationFrame(() => {
          if (motionTokenRef.current === token) track.style.transition = "";
        });
      });
    },
    [count, setTrackX, xForIndex],
  );

  const finishMotion = useCallback(
    (token: number) => {
      const flight = flightRef.current;
      const track = trackRef.current;
      if (!track || !flight || flight.token !== token) return;

      flightRef.current = null;
      track.style.transition = "none";
      setTrackX(track, xForIndex(flight.index));

      const wrapped = wrapIndex(flight.index, count);
      if (wrapped !== flight.index) {
        normalizeAfterWrap(track, flight.index, token);
        return;
      }

      window.requestAnimationFrame(() => {
        if (motionTokenRef.current === token) track.style.transition = "";
      });
    },
    [count, normalizeAfterWrap, setTrackX, xForIndex],
  );

  /** One animation path for dots, keyboard, taps, auto-advance, and swipes. */
  const goTo = useCallback(
    (requestedIndex: number) => {
      const track = trackRef.current;
      if (!track) return;

      stopMotion();
      const index = requestedIndex < -1 || requestedIndex > count
        ? wrapIndex(requestedIndex, count)
        : requestedIndex;
      const wrapped = wrapIndex(index, count);
      indexRef.current = index;
      setActive(wrapped);
      setLogical(index);

      if (reducedMotion) {
        indexRef.current = wrapped;
        setLogical(wrapped);
        setTrackX(track, xForIndex(wrapped));
        return;
      }

      const token = motionTokenRef.current + 1;
      motionTokenRef.current = token;
      const target = xForIndex(index);
      track.style.transition = SLIDE_TRANSITION;
      // Force the current inline position to be committed before changing the
      // target; this makes interrupted transitions continue fluidly.
      void track.offsetWidth;
      setTrackX(track, target);

      const timeout = window.setTimeout(
        () => finishMotion(token),
        SLIDE_DURATION_MS + 80,
      );
      flightRef.current = { token, index, timeout };
    },
    [count, finishMotion, reducedMotion, setTrackX, stopMotion, xForIndex],
  );

  // Manual navigation stops rotation until Play. Transient pauses instead
  // restart a full reading interval when the card becomes available again.
  const stopAuto = useCallback(() => setAutoEnabled(false), []);
  const dwell =
    !autoEnabled || reducedMotion || count < 2
      ? "off"
      : !visible || held || actionHovered || keyboardFocused
        ? "paused"
        : "running";

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    let inView = false;
    const updateVisibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.25;
        updateVisibility();
      },
      { threshold: 0.25 },
    );
    observer.observe(viewport);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, [count]);

  useEffect(() => {
    if (dwell !== "running") return;
    const timer = window.setTimeout(() => goTo(active + 1), AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [active, dwell, goTo]);

  const releaseEndGesture = useCallback(() => {
    if (!endGestureRef.current) return;
    window.removeEventListener("pointerup", endGestureRef.current);
    window.removeEventListener("pointercancel", endGestureRef.current);
    endGestureRef.current = null;
  }, []);

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!event.isPrimary || event.button !== 0) return;
      if (!(event.target as Element).closest("a")) return;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!viewport || !track) return;

      setHeld(true);
      stopMotion();
      const { step } = geometry();
      dragRef.current = {
        active: true,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTrackX: liveX(track),
        step,
      };
      historyRef.current = [{ x: event.clientX, t: performance.now() }];
      draggedRef.current = false;
      track.style.transition = "none";
      releaseEndGesture();

      const endGesture = (pointerEvent: globalThis.PointerEvent) => {
        if (
          dragRef.current.active &&
          pointerEvent.pointerId !== dragRef.current.pointerId
        ) {
          return;
        }
        releaseEndGesture();
        finishPointerRef.current(pointerEvent.pointerId);
      };
      endGestureRef.current = endGesture;
      window.addEventListener("pointerup", endGesture);
      window.addEventListener("pointercancel", endGesture);
    },
    [geometry, releaseEndGesture, stopMotion],
  );

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      const track = trackRef.current;
      if (!drag.active || !track || event.pointerId !== drag.pointerId) return;

      const delta = event.clientX - drag.startX;
      if (!draggedRef.current) {
        if (
          Math.abs(delta) <= DRAG_THRESHOLD ||
          Math.abs(delta) <= Math.abs(event.clientY - drag.startY)
        ) return;
        // Capturing on pointerdown steals the click from the card link.
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // The window listeners still settle a pointer released outside.
        }
        draggedRef.current = true;
        stopAuto();
        track.dataset.dragging = "true";
      }

      historyRef.current.push({ x: event.clientX, t: performance.now() });
      const cutoff = performance.now() - 120;
      while (
        historyRef.current.length > 2 &&
        historyRef.current[0].t < cutoff
      ) {
        historyRef.current.shift();
      }

      setTrackX(track, drag.startTrackX + delta);
    },
    [setTrackX, stopAuto],
  );

  const finishPointer = useCallback(
    (pointerId: number) => {
      const drag = dragRef.current;
      const track = trackRef.current;
      if (!drag.active || !track || pointerId !== drag.pointerId) return;

      drag.active = false;
      setHeld(false);
      releaseEndGesture();
      delete track.dataset.dragging;
      track.style.transition = "none";
      if (!draggedRef.current) {
        goTo(indexRef.current);
        return;
      }

      const current = liveX(track);
      const delta = current - drag.startTrackX;
      const history = historyRef.current;
      let velocity = 0;
      if (history.length >= 2) {
        const first = history[0];
        const last = history[history.length - 1];
        const elapsed = last.t - first.t;
        if (elapsed > 0) velocity = ((last.x - first.x) / elapsed) * 1000;
      }

      const distanceThreshold = drag.step * SWIPE_FRACTION;
      const committed =
        Math.abs(delta) > distanceThreshold || Math.abs(velocity) > SWIPE_VELOCITY;
      const direction = (Math.abs(delta) > distanceThreshold ? delta : velocity) < 0 ? 1 : -1;
      const target = committed ? indexRef.current + direction : indexRef.current;
      goTo(target);
    },
    [goTo, releaseEndGesture],
  );

  useEffect(() => {
    finishPointerRef.current = finishPointer;
  }, [finishPointer]);

  const settle = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      finishPointerRef.current(event.pointerId);
    },
    [],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();
      // Keep focus off the outgoing link when the next slide becomes active.
      event.currentTarget.focus({ preventScroll: true });
      stopAuto();
      const current = indexRef.current;
      if (event.key === "ArrowRight") goTo(current + 1);
      if (event.key === "ArrowLeft") goTo(current - 1);
      if (event.key === "Home") goTo(0);
      if (event.key === "End") goTo(count - 1);
    },
    [count, goTo, stopAuto],
  );

  const onClickCapture = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (draggedRef.current && event.detail !== 0) {
        event.preventDefault();
        event.stopPropagation();
        draggedRef.current = false;
        return;
      }

      const slide = (event.target as Element).closest("a")?.closest<HTMLElement>(
        "[data-slide-index]",
      );
      if (!slide) return;
      const slot = Number(slide.dataset.slideIndex);
      const target = nearestWrap(wrapIndex(slot, count), indexRef.current, count);
      if (target === indexRef.current) return;

      event.preventDefault();
      event.stopPropagation();
      stopAuto();
      goTo(target);
    },
    [count, goTo, stopAuto],
  );

  const onFocusCapture = useCallback(
    (event: FocusEvent<HTMLDivElement>) => {
      const slide = (event.target as HTMLElement).closest<HTMLElement>(
        "[data-slide-index]",
      );
      if (!slide) return;
      const slot = Number(slide.dataset.slideIndex);
      if (slot !== indexRef.current && event.target.matches(":focus-visible")) {
        stopAuto();
        goTo(slot);
      }
    },
    [goTo, stopAuto],
  );

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const pinActive = () => {
      stopMotion();
      indexRef.current = wrapIndex(indexRef.current, count);
      setLogical(indexRef.current);
      setTrackX(track, xForIndex(indexRef.current));
      window.requestAnimationFrame(() => {
        if (trackRef.current === track) track.style.transition = "";
      });
    };
    const observer = new ResizeObserver(pinActive);
    observer.observe(viewport);
    pinActive();
    return () => observer.disconnect();
  }, [count, setTrackX, stopMotion, xForIndex]);

  useEffect(
    () => () => {
      stopMotion();
      releaseEndGesture();
    },
    [releaseEndGesture, stopMotion],
  );

  if (count === 0) return null;

  const toggleLabel = autoEnabled ? "Pause auto-rotation" : "Play auto-rotation";

  return (
    <div
      className="featured-carousel"
      onFocusCapture={({ target }) => {
        setKeyboardFocused(target.matches(":focus-visible:not(.carousel-auto-toggle)"));
      }}
      onBlurCapture={() => setKeyboardFocused(false)}
    >
      <div
        ref={viewportRef}
        role="group"
        aria-roledescription="carousel"
        aria-label="Featured projects"
        tabIndex={0}
        className="carousel-viewport -mx-[var(--gutter)] cursor-grab touch-pan-y px-[var(--gutter)] py-2 outline-offset-4 focus-visible:outline-2 focus-visible:outline-[var(--quantum)] active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerOver={(event) => {
          // A stationary pointer anywhere else in the deck must allow playback.
          if (event.pointerType === "mouse") {
            const action = (event.target as Element).closest(
              '.carousel-slide[aria-hidden="false"] [data-case-study-action]',
            );
            setActionHovered(!!action);
          }
        }}
        onPointerLeave={() => setActionHovered(false)}
        onDragStart={(event) => event.preventDefault()}
        onPointerMove={onPointerMove}
        onPointerUp={settle}
        onPointerCancel={settle}
        onLostPointerCapture={(event) => {
          // Touch implicitly captures the original child until our drag starts.
          if (event.target === event.currentTarget) settle(event);
        }}
        onKeyDown={onKeyDown}
        onClickCapture={onClickCapture}
        onFocusCapture={onFocusCapture}
      >
        <div ref={trackRef} className="carousel-track flex gap-6">
          {[
            {
              key: `clone-last-${projects[count - 1].slug}`,
              slot: -1,
              project: projects[count - 1],
            },
            ...projects.map((project, index) => ({
              key: project.slug,
              slot: index,
              project,
            })),
            {
              key: `clone-first-${projects[0].slug}`,
              slot: count,
              project: projects[0],
            },
          ].map(({ key, slot, project }) => {
            const real = slot >= 0 && slot < count;
            const focused = slot === logical;
            return (
              <div
                key={key}
                data-slide-index={slot}
                id={real ? `${id}-slide-${slot}` : undefined}
                role={real ? "tabpanel" : undefined}
                aria-roledescription={real ? "slide" : undefined}
                aria-label={
                  real ? `${slot + 1} of ${count}: ${project.name}` : undefined
                }
                aria-hidden={!real || slot !== active}
                className="carousel-slide shrink-0"
                data-neighbor={focused ? undefined : ""}
              >
                <ProjectCard
                  project={project}
                  tabIndex={real && slot === active ? undefined : -1}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div
        key={active}
        className="carousel-progress"
        data-dwell={dwell}
        style={{ "--dwell-ms": `${AUTO_ADVANCE_MS}ms` } as CSSProperties}
        aria-hidden
      />

      <div className="mt-6 flex items-center justify-center gap-3">
        <div className="flex gap-2" role="tablist" aria-label="Choose slide">
          {projects.map((project, index) => (
            <button
              key={project.slug}
              type="button"
              role="tab"
              disabled={visible === null}
              tabIndex={index === active ? 0 : -1}
              aria-controls={`${id}-slide-${index}`}
              aria-selected={index === active}
              aria-label={`Go to slide ${index + 1}: ${project.name}`}
              className={`carousel-dot ${index === active ? "carousel-dot--active" : ""}`}
              onKeyDown={(event) => {
                const next = {
                  ArrowLeft: wrapIndex(index - 1, count),
                  ArrowRight: wrapIndex(index + 1, count),
                  Home: 0,
                  End: count - 1,
                }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                const dot = event.currentTarget.parentElement?.querySelectorAll("button")[next];
                dot?.focus();
                dot?.click();
              }}
              onClick={() => {
                stopAuto();
                goTo(nearestWrap(index, indexRef.current, count));
              }}
            />
          ))}
        </div>
        <button
          type="button"
          className="carousel-auto-toggle flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-dim)] transition-[color,transform] duration-150 hover:text-[var(--text)] active:scale-90"
          disabled={visible === null}
          aria-pressed={autoEnabled}
          aria-label={toggleLabel}
          data-tip={toggleLabel}
          title={toggleLabel}
          onClick={() => setAutoEnabled((enabled) => !enabled)}
        >
          {autoEnabled ? (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
              <path d="M1.5 1h2.4v8H1.5zM6.1 1h2.4v8H6.1z" fill="currentColor" />
            </svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
              <path d="M1.5 0.5 9 5 1.5 9.5z" fill="currentColor" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
