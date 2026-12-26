import { boot } from "./boot";

/**
 * Loads the page's 3D scenes strictly one after another, in page order. The
 * opening loader waits for the first one only; the rest follow quietly while
 * the visitor is already looking around. A scene that scrolls near jumps ahead.
 */
type Entry = { id: string; el: HTMLElement; start: () => void; started: boolean; done: boolean };

/** A scene that never reports back does not hold up the ones after it. */
const STALL = 30000;
/** Lets the loader finish its exit before the next scene compiles its shaders. */
const AFTER_FIRST = 1600;
/** Breathing room between scenes, so scrolling stays smooth. */
const BETWEEN = 400;

let queue: Entry[] = [];
let running: Entry | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let scheduled = false;
let assets = 0;

const byPage = (a: Entry, b: Entry) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

/** Only the first scene moves the loader: boot ignores reports once it has finished. */
const report = () => boot.report(running ? 0.1 + 0.85 * assets : 0);

function pump() {
  scheduled = false;
  if (running) return;
  const next = queue.filter((e) => !e.started).sort(byPage)[0];
  if (!next) return;
  running = next;
  assets = 0;
  next.started = true;
  next.start();
  report();
  timer = setTimeout(() => complete(next), STALL);
}

function schedule(delay = 0) {
  if (scheduled) return;
  scheduled = true;
  // Let every section on the page register before choosing the first.
  setTimeout(pump, delay);
}

function complete(e: Entry) {
  if (e.done) return;
  e.done = true;
  if (running === e) {
    running = null;
    clearTimeout(timer);
  }
  const opening = !boot.get().ready;
  boot.finish();
  schedule(opening ? AFTER_FIRST : BETWEEN);
}

const find = (id: string) => queue.find((e) => e.id === id);

export const warmup = {
  /** Queue a scene. `start` mounts it; call `done` once it has drawn, or failed. */
  add(id: string, el: HTMLElement, start: () => void) {
    queue = queue.filter((q) => q.id !== id);
    queue.push({ id, el, start, started: false, done: false });
    schedule();
  },
  /** The scene was needed early (it scrolled into view), so it loads now, outside the queue. */
  begin(id: string) {
    const e = find(id);
    if (!e || e.started) return;
    e.started = true;
    // If nothing else is loading, it takes the queue's slot so the next one waits for it.
    if (!running) {
      running = e;
      assets = 0;
      timer = setTimeout(() => complete(e), STALL);
    }
  },
  done(id: string) {
    const e = find(id);
    if (e) complete(e);
  },
  remove(id: string) {
    const e = find(id);
    if (!e) return;
    queue = queue.filter((q) => q !== e);
    if (running === e) {
      running = null;
      clearTimeout(timer);
    }
    schedule();
  },
  /** Download progress of the scene being loaded, 0 to 1. */
  assets(fraction: number) {
    if (!running || fraction <= assets) return;
    assets = Math.min(1, fraction);
    report();
  },
};
