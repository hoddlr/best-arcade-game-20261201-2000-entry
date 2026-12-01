// All sound is synthesised with Web Audio: no audio files, nothing fetched. A looping
// band-passed noise bed is the wind; cuts, pops, thuds and jingles are short oscillator and
// noise bursts. The context is created on the first user gesture and stays silent until then.

export function createAudio() {
  let context = null;
  let master = null;
  let windGain = null;
  let windFilter = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      // Wind bed: white noise through a band-pass filter, quiet until the kite moves.
      const length = context.sampleRate * 2;
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      windFilter = context.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 480;
      windFilter.Q.value = 0.6;
      windGain = context.createGain();
      windGain.gain.value = 0.0;
      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      noise.start();
      return true;
    } catch {
      return false;
    }
  }

  function resume() {
    if (ensure() && context.state === 'suspended') context.resume();
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (!ensure()) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, volume, fromFrequency, toFrequency) {
    if (!ensure()) return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(fromFrequency, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, toFrequency), now + duration);
    filter.Q.value = 1.2;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    /** Call on any user gesture; also unlocks the context. */
    unlock() {
      resume();
    },
    /** Wind bed follows the kite's speed, 0 (still) to 1 (full dive). */
    setWind(amount) {
      if (!ensure()) return;
      const target = 0.02 + amount * 0.16;
      windGain.gain.setTargetAtTime(target, context.currentTime, 0.12);
      windFilter.frequency.setTargetAtTime(380 + amount * 900, context.currentTime, 0.15);
    },
    /** The swish of a cut string. */
    cut() {
      noiseBurst(0.28, 0.5, 2600, 320);
      tone(880, 0.12, 'triangle', 0.18, 220);
    },
    /** The pop of a collected wind orb. */
    pop(multiplier) {
      const base = 620 + (multiplier - 1) * 90;
      tone(base, 0.14, 'sine', 0.3, base * 1.6);
    },
    /** The whoosh as the kite dives. */
    dive() {
      noiseBurst(0.22, 0.3, 500, 2400);
    },
    /** The dull snap of the player's own string being cut. */
    snap() {
      tone(160, 0.35, 'sawtooth', 0.3, 55);
      noiseBurst(0.18, 0.35, 900, 140);
    },
    /** A short rising arpeggio when a wave is cleared. */
    waveClear() {
      tone(523, 0.12, 'triangle', 0.25);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.25), 90);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.28), 180);
    },
    /** A low two-note sting for game over. */
    gameOver() {
      tone(392, 0.3, 'triangle', 0.25, 370);
      setTimeout(() => tone(262, 0.55, 'triangle', 0.28, 196), 220);
    },
    toggleMute() {
      muted = !muted;
      if (master !== null) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
