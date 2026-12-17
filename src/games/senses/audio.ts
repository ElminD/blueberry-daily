// A tiny tap sound for the beat round. Safari only lets sound start from a tap, so the audio is created
// or resumed inside tap handlers (unlockAudio) and never on its own. The round works with the sound off.
type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

let context: AudioContext | null = null;

/** Call inside a tap or click. Returns null when the phone has no Web Audio. */
export function unlockAudio(): AudioContext | null {
  try {
    if (!context) {
      const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
    return context;
  } catch {
    return null;
  }
}

/** A short soft blip `delaySeconds` from now. Does nothing if the audio was never unlocked. */
export function blip(delaySeconds: number, frequency: number): void {
  const ctx = context;
  if (!ctx || ctx.state !== 'running') return;
  try {
    const start = ctx.currentTime + Math.max(0, delaySeconds);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.08, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.1);
  } catch {
    // Sound is a bonus.
  }
}
