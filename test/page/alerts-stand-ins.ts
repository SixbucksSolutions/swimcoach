// The stand-ins alerts.test.ts uses: an audio system that is suspended until resume(), as a browser's
// is until a tap, and that can grant sound at once, later or never. No tests live here.

interface Fake {
  state: string;
  currentTime: number;
  destination: object;
  onstatechange: (() => void) | null;
  resume: () => Promise<void>;
  createGain: () => unknown;
  createOscillator: () => unknown;
}

/** Every audio system the page has made, and how many tones it has started. */
interface Stage {
  made: Fake[];
  tones: number;
  /** Whether resume() brings sound to life: at once, later as on a real iPad, or never. */
  resumes: "now" | "later" | "never";
  /** The page's clock, in ms. */
  clock: number;
}

const stage: Stage = { made: [], tones: 0, resumes: "now", clock: 0 };
/** The wait after which a still-dimmed bell's tap turns alerts off (UX-224). */
const BELL_WAIT_MS = 1500;

/** The browser granting sound some time after the tap, with its statechange event. */
function grant(fake: Fake | undefined): void {
  if (fake === undefined) {
    throw new Error("No audio system was made.");
  }
  fake.state = "running";
  fake.onstatechange?.();
}

function nothing(): void {
  // A stand-in for the audio calls whose effect these tests do not read.
}

function startTone(): void {
  stage.tones += 1;
}

function gain(): unknown {
  return {
    connect: nothing,
    gain: { setValueAtTime: nothing, exponentialRampToValueAtTime: nothing },
  };
}

function oscillator(): unknown {
  return { connect: nothing, frequency: { value: 0 }, start: startTone, stop: nothing };
}

/** The audio system's stand-in: suspended until resume(), as a browser's is until a tap. */
function FakeAudio(): Fake {
  const fake: Fake = {
    state: "suspended",
    currentTime: 0,
    destination: {},
    onstatechange: null,
    resume: () => {
      if (stage.resumes !== "now") {
        // A browser holds the promise until it allows sound.
        return new Promise<void>(nothing);
      }
      fake.state = "running";
      return Promise.resolve();
    },
    createGain: gain,
    createOscillator: oscillator,
  };
  stage.made.push(fake);
  return fake;
}

/** iOS stopping the audio system, as when the app leaves the screen. */
function interrupt(fake: Fake | undefined): void {
  if (fake === undefined) {
    throw new Error("No audio system was made.");
  }
  fake.state = "interrupted";
  fake.onstatechange?.();
}

/** Puts the stage back to its start: no audio system made, sound granted at once, the clock at 0. */
function resetStage(): void {
  stage.made = [];
  stage.tones = 0;
  stage.resumes = "now";
  stage.clock = 0;
}

export { BELL_WAIT_MS, FakeAudio, grant, interrupt, resetStage, stage };
