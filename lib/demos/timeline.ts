export type Step = { at: number; run: () => void };

type Entry = { step: Step; done: boolean };

/**
 * A cancellable, skippable sequence of timed steps shared by the Record, Dictate and tile demos.
 * `skip()` runs every step that has not run yet, in order, so the demo reaches its final state.
 * When `instant()` is true (reduced motion) `play` runs all steps at once. It has no React in it,
 * so it is unit-tested with fake timers.
 */
export class Timeline {
  private timers: ReturnType<typeof setTimeout>[] = [];
  private entries: Entry[] = [];
  private generation = 0;
  private onEnd: (() => void) | undefined;

  constructor(private instant: boolean = false) {}

  /** Reduced motion: `play` runs every step at once. */
  setInstant(instant: boolean): void {
    this.instant = instant;
  }

  /** True while at least one step has not run yet. */
  get running(): boolean {
    return this.entries.some((e) => !e.done);
  }

  play(steps: readonly Step[], onEnd?: () => void): void {
    this.cancel();
    const generation = this.generation;
    this.onEnd = onEnd;
    this.entries = [...steps].sort((a, b) => a.at - b.at).map((step) => ({ step, done: false }));
    if (this.instant || this.entries.length === 0) {
      this.skip();
      return;
    }
    for (const entry of this.entries) {
      this.timers.push(
        setTimeout(() => {
          if (generation !== this.generation) return;
          this.runEntry(entry);
          this.finishIfDone();
        }, entry.step.at),
      );
    }
  }

  /** Runs what is left right now, in order, and stops the timers. */
  skip(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    for (const entry of this.entries) this.runEntry(entry);
    this.finishIfDone();
  }

  /** Stops the timers without running anything and forgets the end callback. */
  cancel(): void {
    this.generation++;
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.entries = [];
    this.onEnd = undefined;
  }

  private runEntry(entry: Entry): void {
    if (entry.done) return;
    entry.done = true;
    entry.step.run();
  }

  private finishIfDone(): void {
    if (this.entries.length > 0 && !this.running) {
      const end = this.onEnd;
      this.onEnd = undefined;
      end?.();
    }
  }
}
