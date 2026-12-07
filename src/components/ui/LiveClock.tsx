"use client";

import { useRef, useSyncExternalStore } from "react";

interface LiveClockProps {
  /** Display label, e.g. "India" or "New Jersey, USA" — from Group 63.png */
  label: string;
  /** IANA time zone, e.g. "Asia/Kolkata" */
  timeZone: string;
  /** Dark bar uses white type. Light bar uses black type. */
  tone?: "dark" | "light";
  className?: string;
}

interface ClockParts {
  hour: string;
  minute: string;
  dayPeriod: string;
  offset: string;
}

const formatterCache = new Map<
  string,
  { time: Intl.DateTimeFormat; offset: Intl.DateTimeFormat }
>();

function getFormatters(timeZone: string) {
  let entry = formatterCache.get(timeZone);
  if (!entry) {
    entry = {
      time: new Intl.DateTimeFormat("en-US", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
      offset: new Intl.DateTimeFormat("en-US", {
        timeZone,
        timeZoneName: "shortOffset",
      }),
    };
    formatterCache.set(timeZone, entry);
  }
  return entry;
}

function getClockParts(timeZone: string): ClockParts {
  const now = new Date();
  const { time, offset } = getFormatters(timeZone);

  const timeParts = time.formatToParts(now);
  const offsetParts = offset.formatToParts(now);

  return {
    hour: timeParts.find((p) => p.type === "hour")?.value.padStart(2, "0") ?? "--",
    minute: timeParts.find((p) => p.type === "minute")?.value ?? "--",
    dayPeriod: (
      timeParts.find((p) => p.type === "dayPeriod")?.value ?? "AM"
    ).toUpperCase(),
    offset:
      offsetParts.find((p) => p.type === "timeZoneName")?.value ?? "GMT",
  };
}

function subscribe(onTick: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const scheduleNext = () => {
    const msToNextMinute = 60000 - (Date.now() % 60000) + 50;
    timer = setTimeout(() => {
      onTick();
      scheduleNext();
    }, msToNextMinute);
  };
  scheduleNext();
  return () => clearTimeout(timer);
}

/**
 * Live clock for the navbar (Group 63.png).
 *
 * Confirmed decisions:
 * - Correct live timezones (Asia/Kolkata, America/New_York) — not the
 *   inconsistent GMT+1/+2 literals in the Figma placeholder.
 * - Flip-clock digit chips match the zoomed export (HH and MM in separate
 *   rounded boxes), with AM/PM + real GMT offset beside them.
 * - Digits update live; no flip animation (page remains otherwise static).
 */
export function LiveClock({
  label,
  timeZone,
  tone = "dark",
  className = "",
}: LiveClockProps) {
  const cacheRef = useRef<ClockParts | null>(null);

  const getSnapshot = () => {
    const next = getClockParts(timeZone);
    const prev = cacheRef.current;
    if (
      prev &&
      prev.hour === next.hour &&
      prev.minute === next.minute &&
      prev.dayPeriod === next.dayPeriod &&
      prev.offset === next.offset
    ) {
      return prev;
    }
    cacheRef.current = next;
    return next;
  };

  const parts = useSyncExternalStore<ClockParts | null>(
    subscribe,
    getSnapshot,
    () => null,
  );

  const ink = tone === "light" ? "text-black" : "text-white";
  const chip = tone === "light" ? "bg-black/10" : "bg-white/10";

  return (
    <div className={`flex flex-col gap-1 leading-tight ${className}`}>
      <span className={`font-figtree text-[10px] uppercase tracking-wider ${ink}`}>
        {label}
      </span>
      <span className={`flex items-center gap-1 font-figtree text-xs ${ink}`}>
        <span className={`rounded-[3px] px-1 py-px font-doto font-black tabular-nums ${chip}`}>
          {parts?.hour ?? "--"}
        </span>
        <span className={`rounded-[3px] px-1 py-px font-doto font-black tabular-nums ${chip}`}>
          {parts?.minute ?? "--"}
        </span>
        <span className={`ml-1 text-[10px] uppercase ${ink}`}>
          {parts?.dayPeriod ?? "AM"} ({parts?.offset ?? "GMT"})
        </span>
      </span>
    </div>
  );
}
