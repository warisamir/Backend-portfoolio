// The robot's voice: records a question, and reads the answer aloud.
const MAX_MS = 20_000;
const NOTHING_SAID_MS = 6_000;
const PAUSE_MS = 1_400;
const SPEECH_LEVEL = 0.018;

let context;

export const canRecord = () => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.AudioContext);

/** Call from a tap: browsers only allow sound that a tap has started. */
export function unlockAudio() {
  context ??= new AudioContext();
  return context.resume();
}

/** Reports how loud `source` is, 0 to 1, on every frame until the returned function is called. */
function watchLevel(source, onLevel) {
  const meter = context.createAnalyser();
  meter.fftSize = 1024;
  source.connect(meter);
  const samples = new Float32Array(meter.fftSize);
  let frame = requestAnimationFrame(function measure() {
    meter.getFloatTimeDomainData(samples);
    onLevel(Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length));
    frame = requestAnimationFrame(measure);
  });
  return () => {
    cancelAnimationFrame(frame);
    source.disconnect(meter);
  };
}

/**
 * Starts recording. `finished` resolves to a Blob, or null when nothing was said.
 * Recording ends after a pause, after 20 seconds, or on stop(). The mic is then switched off.
 */
export async function record(onLevel) {
  await unlockAudio();
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
  const chunks = [];
  const startedAt = performance.now();
  let spokeAt = 0;
  let cancelled = false;

  const stop = () => { if (recorder.state !== "inactive") recorder.stop(); };
  const source = context.createMediaStreamSource(stream);
  const unwatch = watchLevel(source, (level) => {
    const now = performance.now();
    if (level > SPEECH_LEVEL) spokeAt = now;
    onLevel(Math.min(1, level * 8));
    if (spokeAt ? now - spokeAt > PAUSE_MS : now - startedAt > NOTHING_SAID_MS) stop();
  });
  // A timer as well, because frames pause while the tab is hidden.
  const limit = setTimeout(stop, MAX_MS);

  const finished = new Promise((resolve) => {
    recorder.addEventListener("dataavailable", (event) => { if (event.data.size) chunks.push(event.data); });
    recorder.addEventListener("stop", () => {
      clearTimeout(limit);
      unwatch();
      for (const track of stream.getTracks()) track.stop();
      onLevel(0);
      resolve(spokeAt && !cancelled ? new Blob(chunks, { type: recorder.mimeType }) : null);
    }, { once: true });
  });
  recorder.start();
  return { finished, stop, cancel: () => { cancelled = true; stop(); } };
}

const isHindi = (text) => /[\u0900-\u097F]/.test(text);

// The danda ends a Hindi sentence. "B.Tech" is not split, because no space follows its dot.
export const sentencesOf = (text) => text.split(/(?<=[.!?।])\s+/).filter(Boolean);

async function fetchSpeech(text, signal) {
  const response = await fetch("/api/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
  });
  if (!response.ok) throw new Error(`speak ${response.status}`);
  return context.decodeAudioData(await response.arrayBuffer());
}

function playBuffer(buffer, onLevel, signal) {
  return new Promise((resolve) => {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const unwatch = watchLevel(source, (level) => onLevel(Math.min(1, level * 6)));
    const stop = () => source.stop();
    signal.addEventListener("abort", stop, { once: true });
    source.addEventListener("ended", () => {
      signal.removeEventListener("abort", stop);
      unwatch();
      resolve();
    }, { once: true });
    source.start();
  });
}

/** Uses the visitor's own device voice. Does nothing when it has none for the language. */
function playDeviceVoice(text, onLevel, signal) {
  const language = isHindi(text) ? "hi" : "en";
  const voices = window.speechSynthesis?.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith(language)) ?? [];
  const voice = voices.find((option) => /in$/i.test(option.lang)) ?? voices[0];
  if (!voice) return Promise.resolve(false);
  return new Promise((resolve) => {
    const speech = new SpeechSynthesisUtterance(text);
    speech.voice = voice;
    speech.lang = voice.lang;
    // The browser does not share this sound, so move the mouth on a rhythm instead.
    const mouth = setInterval(() => onLevel(0.2 + Math.random() * 0.6), 110);
    const stop = () => speechSynthesis.cancel();
    const end = (spoken) => {
      clearInterval(mouth);
      signal.removeEventListener("abort", stop);
      resolve(spoken);
    };
    speech.addEventListener("end", () => end(true), { once: true });
    speech.addEventListener("error", () => end(false), { once: true });
    signal.addEventListener("abort", stop, { once: true });
    speechSynthesis.speak(speech);
  });
}

/** Reads `text` aloud, fetching all its sentences at once so there are no gaps. Resolves to whether it was heard. */
export async function say(text, onLevel, signal) {
  const parts = sentencesOf(text).map((sentence) => ({
    sentence,
    // The speech model speaks English only, so Hindi uses the visitor's device.
    speech: isHindi(sentence) ? null : fetchSpeech(sentence, signal).catch(() => null),
  }));
  let heard = false;
  for (const { sentence, speech } of parts) {
    const buffer = await speech;
    if (signal.aborted) break;
    if (buffer) {
      await playBuffer(buffer, onLevel, signal);
      heard = true;
    } else {
      heard = (await playDeviceVoice(sentence, onLevel, signal)) || heard;
    }
    if (signal.aborted) break;
  }
  onLevel(0);
  return heard;
}

export async function transcribe(recording) {
  const response = await fetch("/api/listen", {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: recording,
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`listen ${response.status}`);
  return (await response.json()).question;
}
