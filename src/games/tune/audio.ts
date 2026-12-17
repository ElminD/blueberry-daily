// A tiny chiptune player on plain Web Audio oscillators. Nothing here makes sound until `play` is called
// from a tap: the audio context is created or resumed inside that call, which is what Safari needs.
import { frequency, sixteenthSeconds, type Note } from './melody';

interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

function contextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return window.AudioContext ?? (window as WebkitWindow).webkitAudioContext ?? null;
}

/** When a sounding note starts and ends, in audio-clock seconds, and which of the played notes it is. */
export interface ScheduledNote {
  index: number;
  start: number;
  end: number;
}

/** Notes this loud do not clip even when several overlap at a tie. */
const LOUDNESS = 0.22;
const ATTACK = 0.01;
const RELEASE = 0.03;
/** A short silence between notes of the same pitch so they do not run together. */
const GAP = 0.025;
const LEAD_IN = 0.06;
/** How long Stop takes to fade a sounding note out. */
const STOP_FADE = 0.015;

interface Voice {
  osc: OscillatorNode;
  gain: GainNode;
}

export class TunePlayer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voices: Voice[] = [];

  /** False where the browser has no Web Audio at all. */
  get supported(): boolean {
    return contextConstructor() !== null;
  }

  /** Seconds on the audio clock, or 0 before anything has played. */
  get now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  /** Create the context on first use and wake it if the browser put it to sleep. Call from a tap. */
  private ensure(): AudioContext | null {
    const Ctor = contextConstructor();
    if (!Ctor) return null;
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2400;
      this.master.connect(filter);
      filter.connect(this.ctx.destination);
    }
    // Safari also has an "interrupted" state, after a call or the screen locking; anything but running needs a
    // resume, and it has to be asked for inside the tap.
    if ((this.ctx.state as string) !== 'running') {
      // Not awaited: the schedule below is on the audio clock, which starts moving when this resolves.
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  /**
   * Play the notes from now, every one scheduled ahead on the audio clock. Returns when each sounding note
   * starts and ends, or null if there is no sound on this device.
   */
  play(notes: readonly Note[], bpm: number): ScheduledNote[] | null {
    this.stop();
    const ctx = this.ensure();
    if (!ctx || !this.master) return null;
    const unit = sixteenthSeconds(bpm);
    const t0 = ctx.currentTime + LEAD_IN;
    const scheduled: ScheduledNote[] = [];
    notes.forEach((note, index) => {
      if (note.midi === null) return;
      const start = t0 + note.start * unit;
      const end = start + note.len * unit;
      const stopAt = Math.max(start + ATTACK + RELEASE, end - GAP);
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(frequency(note.midi), start);
      const gain = ctx.createGain();
      // Silent, a quick rise, a hold, and a quick fall: no click at either edge.
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(LOUDNESS, start + ATTACK);
      gain.gain.setValueAtTime(LOUDNESS, stopAt - RELEASE);
      gain.gain.linearRampToValueAtTime(0, stopAt);
      osc.connect(gain);
      gain.connect(this.master as GainNode);
      osc.start(start);
      osc.stop(stopAt + 0.02);
      this.voices.push({ osc, gain });
      scheduled.push({ index, start, end });
    });
    return scheduled;
  }

  /** Silence everything still scheduled, with a short fade so a note cut off does not click. */
  stop(): void {
    const ctx = this.ctx;
    const now = ctx ? ctx.currentTime : 0;
    for (const { osc, gain } of this.voices) {
      const letGo = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Already disconnected.
        }
      };
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + STOP_FADE);
        osc.onended = letGo;
        osc.stop(now + STOP_FADE + 0.005);
      } catch {
        // Already stopped, or never started.
        letGo();
      }
    }
    this.voices = [];
  }

  /** Let go of the audio device. */
  close(): void {
    this.stop();
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => undefined);
  }
}
