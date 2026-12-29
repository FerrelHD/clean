// Real songs, played as the 30 second previews Apple Music publishes. They stream from
// Apple, so there are no audio files here. Each player links to the full song.
//
// To swap a song, look it up at https://itunes.apple.com/search?entity=song&term=<name> and
// copy `previewUrl`, `artworkUrl100` (with 600x600 in place of 100x100) and `trackViewUrl`.

export type Track = {
  title: string;
  artist: string;
  album: string;
  year: number;
  file: string;
  cover: string;
  link: string;
};

const preview = (path: string) => `https://audio-ssl.itunes.apple.com/itunes-assets/${path}.plus.aac.p.m4a`;
const art = (path: string) => `https://is1-ssl.mzstatic.com/image/thumb/${path}/600x600bb.jpg`;

export const tracks: Track[] = [
  {
    title: "I Really Want to Stay at Your House",
    artist: "Rosa Walton & Hallie Coggins",
    album: "Cyberpunk 2077: Radio, Vol. 2",
    year: 2020,
    file: preview("AudioPreview221/v4/41/34/56/4134564c-7b29-3107-55d8-9efe67b3d305/mzaf_6935030530292179362"),
    cover: art("Music114/v4/1b/41/2b/1b412bef-ba81-3173-6d26-41128c0f366c/780163581720.jpg"),
    link: "https://music.apple.com/us/album/i-really-want-to-stay-at-your-house/1540792622?i=1540793097",
  },
  {
    title: "Color Your Night",
    artist: "Lotus Juice & Azumi Takahashi",
    album: "Persona 3 Reload",
    year: 2024,
    file: preview("AudioPreview211/v4/32/75/ae/3275ae8f-b72b-a742-71f8-89c7a6edd7c4/mzaf_7866588247365893353"),
    cover: art("Music112/v4/d7/0e/72/d70e724e-d8c0-8043-516a-ba47299b1554/PA00136839_1_185077_jacket.jpg"),
    link: "https://music.apple.com/us/album/color-your-night/1733407068?i=1733407782",
  },
  {
    title: "Lose My Mind",
    artist: "Don Toliver ft. Doja Cat",
    album: "F1 The Album",
    year: 2025,
    file: preview("AudioPreview211/v4/dc/8a/52/dc8a52e0-2c48-6ee0-c8f0-7b7188924f83/mzaf_10698934003919409505"),
    cover: art("Music211/v4/a6/91/da/a691dac7-4cb7-82f5-0eda-e37b96f63f55/075679610720.jpg"),
    link: "https://music.apple.com/us/album/lose-my-mind-feat-doja-cat/1810796698?i=1810796700",
  },
  {
    title: "Evaluasi",
    artist: "Hindia",
    album: "Menari Dengan Bayangan",
    year: 2019,
    file: preview("AudioPreview221/v4/e5/85/71/e5857129-81fe-af96-6cfb-b65ff4ceece5/mzaf_14656300697032295530"),
    cover: art("Music123/v4/2a/da/57/2ada5765-472f-3193-11a3-861db06da99d/cover.jpg"),
    link: "https://music.apple.com/us/album/evaluasi/1481804269?i=1481804596",
  },
];

let audio: HTMLAudioElement | null = null;
let volumeLevel = 0.7;

/** Plays a track from `from` seconds. `onFail` runs when it can't, for example offline. */
export function play(track: Track, from: number, onEnd: () => void, onFail: () => void) {
  audio ??= new Audio();
  if (audio.src !== track.file) audio.src = track.file;
  audio.volume = volumeLevel;
  audio.currentTime = from;
  audio.onended = onEnd;
  audio.play().catch((error: Error) => {
    // Pausing or skipping while it loads also ends up here, and that is fine.
    if (error.name !== "AbortError") onFail();
  });
}

export const stop = () => audio?.pause();
export const elapsed = () => audio?.currentTime ?? 0;
/** In seconds, or null until the song has loaded. */
export const length = () => (audio && Number.isFinite(audio.duration) ? audio.duration : null);
export const seek = (to: number) => {
  if (audio) audio.currentTime = to;
};
export const setVolume = (v: number) => {
  volumeLevel = Math.min(1, Math.max(0, v));
  if (audio) audio.volume = volumeLevel;
};
