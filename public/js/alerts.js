// @ts-check
// Alerts (concept.md 3.1; UX-126 to UX-130, UX-191, UX-222 to UX-224): the bell, and a two-tone chime
// when a new ask arrives with alerts on. Alerts start on (UX-222). The browser allows sound only after
// a tap, so the first tap anywhere unlocks it (UX-223) and the bell is dimmed until then (UX-224).
// WebKit has no vibration API (UX-128).

import { ui } from "./dom.js";
import { BELL } from "./format.js";
import { asksNow } from "./words.js";

/** @import { View } from "./view.js" */

let soundOn = true;
/** @type {AudioContext|null} */
let audio = null;
/**
 * How long a dimmed bell waits for sound after a tap on it before another tap on it turns alerts off
 * (UX-224). A browser that will never give sound cannot be told from a slow one any other way.
 */
const BELL_WAIT_MS = 1500;
/**
 * When a tap on the dimmed bell first asked for sound, on performance.now()'s clock; null when no
 * such tap is waiting (UX-224).
 * @type {number|null}
 */
let bellAskedAt = null;
/** @type {Set<string>|null} */
let knownNeeds = null;

/**
 * One note of the two-tone chime.
 * @param {AudioContext} ctx
 * @param {number} delay   seconds from now
 * @param {number} hz
 */
function note(ctx, delay, hz) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const at = ctx.currentTime + delay;
  osc.frequency.value = hz;
  osc.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
  osc.start(at);
  osc.stop(at + 0.22);
}

/** Whether the browser will play a chime now: a tap has unlocked the audio system and it is running. */
function live() {
  return audio !== null && audio.state === "running";
}

function chime() {
  if (!soundOn || audio === null) {
    return;
  }
  note(audio, 0, 740);
  note(audio, 0.22, 990);
  // WebKit has no vibration API (UX-128); elsewhere it is a bonus.
  if (typeof navigator.vibrate === "function") {
    navigator.vibrate([200, 100, 200]);
  }
}

/**
 * The audio system started or stopped: redraw the bell. Once sound is live the bell's tap has done
 * its asking, so a bell that dims again later gets a fresh first tap (UX-224).
 */
function onSoundChange() {
  if (live()) {
    bellAskedAt = null;
  }
  paintBell();
}

/**
 * Asks the browser for sound, from inside a tap or a key press (UX-223). Does nothing while alerts
 * are off or sound is already live. The audio system can also stop later (iOS interrupts it when the
 * app leaves the screen), so every tap asks again, and every change of its state redraws the bell.
 */
export function unlockSound() {
  if (!soundOn || live()) {
    return;
  }
  if (audio === null) {
    // Older Safari only has the prefixed constructor.
    const Ctor = globalThis.AudioContext ?? Reflect.get(globalThis, "webkitAudioContext");
    if (typeof Ctor !== "function") {
      return;
    }
    audio = new Ctor();
    audio.onstatechange = onSoundChange;
  }
  audio.resume().then(onSoundChange, reportError);
}

/**
 * Draws the bell: slashed while alerts are off, inverted and bold while on (UX-191), and dimmed
 * while on with sound still waiting for a tap (UX-224). Writes only what changed.
 */
export function paintBell() {
  const snd = ui("#snd");
  const waiting = soundOn && !live();
  let label = "Alerts off";
  if (waiting) {
    label = "Alerts on, tap anywhere for sound";
  } else if (soundOn) {
    label = "Alerts on";
  }
  if (snd.getAttribute("aria-label") === label && snd.firstChild !== null) {
    return;
  }
  snd.innerHTML = BELL(soundOn);
  snd.classList.toggle("on", soundOn);
  snd.classList.toggle("wait", waiting);
  snd.setAttribute("aria-label", label);
}

/**
 * A tap or a key press anywhere but the bell: asks for sound (UX-223). The bell's own tap is left
 * to onBell, which has to know whether the bell was dimmed when the tap landed.
 * @param {Event} event
 */
export function onGesture(event) {
  // A scripted event is not a tap: the browser would refuse it sound anyway.
  if (!event.isTrusted) {
    return;
  }
  if (event.target instanceof Element && event.target.closest("#snd") !== null) {
    return;
  }
  unlockSound();
}

/**
 * The bell's tap. On a dimmed bell it brings sound to life and alerts stay on (UX-224); otherwise it
 * turns alerts on or off. A bell still dimmed BELL_WAIT_MS after such a tap (no audio system, or iOS
 * holding it during a call) turns off on the next, so off is always within reach; a tap sooner than
 * that only asks again. It chimes once when it turns alerts on or first asks for sound.
 */
export function onBell() {
  const now = performance.now();
  const dimmed = soundOn && !live();
  const first = dimmed && bellAskedAt === null;
  if (first) {
    bellAskedAt = now;
  } else if (!dimmed || now - (bellAskedAt ?? now) >= BELL_WAIT_MS) {
    soundOn = !soundOn;
    bellAskedAt = null;
  }
  unlockSound();
  // Turned on with sound not live: this tap did the asking, so the wait runs from it.
  if (!(first || dimmed) && soundOn && !live()) {
    bellAskedAt = now;
  }
  paintBell();
  if (first || !dimmed) {
    chime();
  }
}

/**
 * Chimes when a new ask arrives with alerts on (UX-126, UX-130). The caller then jumps to the
 * overview (UX-127), which it does even while sound still waits for a tap (UX-223).
 * @param {View} view
 * @returns {boolean}   whether it alerted
 */
export function alertOnNewAsk(view) {
  const needs = needKeys(view);
  const known = knownNeeds;
  knownNeeds = needs;
  if (known !== null && soundOn && [...needs].some((k) => !known.has(k))) {
    chime();
    return true;
  }
  return false;
}

/**
 * One key per open ask, the card and its words, so a new ask on the same card alerts again. A finished
 * milestone has none (UX-280); one that is taken up again with an ask has a new one.
 * @param {View} view
 * @returns {Set<string>}
 */
export function needKeys(view) {
  return new Set(view.cards.filter(asksNow).map((c) => `${c.key}|${c.needsMe}`));
}
