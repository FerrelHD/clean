// A tiny step sequencer. Every track is synthesized with Web Audio, so there are no
// audio files to load or license.

export type Track = {
  title: string;
  mood: { en: string; id: string };
  bpm: number;
  colors: [string, string, string];
  chords: number[][]; // MIDI notes, one chord per bar
  arp: (number | null)[]; // chord-tone index per 16th step
  kick: number[];
  hat: number[];
};

export const tracks: Track[] = [
  {
    title: "Depok, 2 AM",
    mood: { en: "Late-night coding", id: "Ngoding tengah malam" },
    bpm: 76,
    colors: ["#1d2b64", "#7b5cff", "#f8cdda"],
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 66]],
    arp: [0, null, 2, null, 3, null, 1, null, 2, null, null, 3, null, 1, null, null],
    kick: [0, 7, 10],
    hat: [4, 12],
  },
  {
    title: "Surya Kencana",
    mood: { en: "Morning mist on the summit", id: "Kabut pagi di puncak" },
    bpm: 62,
    colors: ["#0f6b4f", "#9fd356", "#fff3b0"],
    chords: [[50, 57, 62, 66], [47, 54, 62, 66], [43, 50, 59, 62], [45, 52, 61, 64]],
    arp: [3, null, null, 2, null, null, 1, null, 3, null, null, null, 2, null, null, null],
    kick: [],
    hat: [],
  },
  {
    title: "Redline",
    mood: { en: "Last lap", id: "Lap terakhir" },
    bpm: 122,
    colors: ["#5b0000", "#ff2a1f", "#ffd000"],
    chords: [[45, 52, 57, 60], [45, 52, 57, 60], [41, 48, 57, 60], [43, 50, 55, 59]],
    arp: [0, 2, 3, 2, 0, 2, 3, 1, 0, 2, 3, 2, 1, 3, 2, 3],
    kick: [0, 4, 8, 12],
    hat: [2, 6, 10, 14],
  },
];

const LOOPS = 8;
export const trackLength = (t: Track) => (LOOPS * t.chords.length * 4 * 60) / t.bpm;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

let ctx: AudioContext | null = null;
let master: GainNode;
let echo: DelayNode;
let noise: AudioBuffer;
let timer: ReturnType<typeof setInterval> | undefined;

function setup() {
  ctx = new AudioContext();
  const limiter = ctx.createDynamicsCompressor();
  limiter.connect(ctx.destination);
  master = ctx.createGain();
  master.connect(limiter);
  echo = ctx.createDelay(1);
  echo.delayTime.value = 0.38;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.35;
  echo.connect(feedback).connect(echo);
  echo.connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate / 10, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

function tone(c: AudioContext, type: OscillatorType, f: number, at: number, len: number, vol: number, cut: number, attack: number, wet = false) {
  const osc = c.createOscillator();
  const filter = c.createBiquadFilter();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.value = f;
  filter.type = "lowpass";
  filter.frequency.value = cut;
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.linearRampToValueAtTime(vol, at + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + len);
  osc.connect(filter).connect(amp).connect(master);
  if (wet) amp.connect(echo);
  osc.start(at);
  osc.stop(at + len + 0.05);
}

function step(c: AudioContext, t: Track, n: number, at: number) {
  const s = n % 16;
  const chord = t.chords[Math.floor(n / 16) % t.chords.length];
  const sixteenth = 15 / t.bpm;
  if (s === 0) {
    for (const note of chord) tone(c, "sawtooth", hz(note), at, sixteenth * 17, 0.035, 700, sixteenth * 3);
    tone(c, "triangle", hz(chord[0] - 12), at, sixteenth * 14, 0.2, 400, 0.02);
  }
  const a = t.arp[s];
  if (a !== null) tone(c, "triangle", hz(chord[a] + 12), at, 0.5, 0.11, 2600, 0.005, true);
  if (t.kick.includes(s)) {
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.frequency.setValueAtTime(130, at);
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.12);
    amp.gain.setValueAtTime(0.5, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
    osc.connect(amp).connect(master);
    osc.start(at);
    osc.stop(at + 0.3);
  }
  if (t.hat.includes(s)) {
    const src = c.createBufferSource();
    const filter = c.createBiquadFilter();
    const amp = c.createGain();
    src.buffer = noise;
    filter.type = "highpass";
    filter.frequency.value = 6500;
    amp.gain.setValueAtTime(0.09, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    src.connect(filter).connect(amp).connect(master);
    src.start(at);
  }
}

/** Starts a track and returns a function that reads the elapsed seconds. */
export function play(t: Track, from: number, onEnd: () => void) {
  const c = ctx ?? setup();
  void c.resume();
  clearInterval(timer);
  const sixteenth = 15 / t.bpm;
  const total = Math.round(trackLength(t) / sixteenth);
  let n = Math.ceil(from / sixteenth);
  const start = c.currentTime + 0.06 - n * sixteenth;
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.setTargetAtTime(0.7, c.currentTime, 0.04);
  timer = setInterval(() => {
    // Skip ahead instead of piling up notes after the tab was throttled.
    n = Math.max(n, Math.floor((c.currentTime - start) / sixteenth));
    while (n < total && start + n * sixteenth < c.currentTime + 1.2) {
      step(c, t, n, Math.max(c.currentTime, start + n * sixteenth));
      n++;
    }
    if (c.currentTime - start >= trackLength(t)) onEnd();
  }, 200);
  return () => Math.max(0, c.currentTime - start);
}

export function stop() {
  clearInterval(timer);
  if (ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
}
