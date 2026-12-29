// "Ask my robot": answers typed and spoken questions, with prewritten answers as a fallback.
import { canRecord, record, say, transcribe } from "/ask/voice.mjs";

const section = document.getElementById("ask");
const form = section.querySelector("form");
const input = form.querySelector("input");
const button = form.querySelector("[type=submit]");
const mic = form.querySelector(".ask-mic");
const status = section.querySelector(".ask-status");
const log = section.querySelector(".ask-log");
const asked = [];
let calm;
let recording;
let speaking;

const HINT = "Or tap the mic and ask out loud, in English or Hindi.";
const MIC = {
  idle: ["Ask by voice", HINT],
  starting: ["Waiting for the microphone", "Allow the microphone if your browser asks."],
  listening: ["Send my question", "Listening. I'll answer when you pause."],
  thinking: ["Thinking", "Thinking…"],
  speaking: ["Stop speaking", "Speaking. Tap the button to stop me."],
};

function robot(event, detail) {
  document.dispatchEvent(new CustomEvent(`robot:${event}`, { detail }));
}

function mood(name) {
  clearTimeout(calm);
  robot("mood", name);
}

function smile() {
  mood("happy");
  calm = setTimeout(mood, 3500, "idle");
}

function setMic(state, message) {
  const [label, hint] = MIC[state];
  mic.dataset.state = state;
  mic.setAttribute("aria-label", label);
  mic.disabled = state === "thinking";
  if (!mic.hidden) status.textContent = message ?? hint;
}

function showLevel(level) {
  mic.style.setProperty("--level", level.toFixed(2));
  robot("level", level);
}

function add(className, text) {
  const item = document.createElement("p");
  item.className = className;
  item.textContent = text;
  log.append(item);
  log.scrollTop = log.scrollHeight;
  return item;
}

async function getAnswer(question) {
  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, previous: asked.slice(-2) }),
      signal: AbortSignal.timeout(18_000),
    });
    if (response.ok) return { text: (await response.json()).answer, source: "Written by AI from the facts on this page." };
  } catch {
    // Offline or slow: use the prewritten answers.
  }
  const { answerFromFacts } = await import("/ask/profile.mjs");
  return { text: answerFromFacts(question), source: "Prewritten answer." };
}

/** Shows a question and its answer. Returns the answer, or null if it failed. */
async function ask(question) {
  if (button.disabled) return null;
  button.disabled = true;
  const ideas = section.querySelector(".ask-ideas");
  if (ideas.contains(document.activeElement)) log.focus({ preventScroll: true });
  ideas.hidden = true;
  mood("thinking");
  setMic("thinking");
  add("ask-q", question);
  const answer = add("ask-a", "Looking that up…");
  try {
    const { text, source } = await getAnswer(question);
    answer.textContent = text;
    const note = document.createElement("small");
    note.textContent = source;
    answer.append(note);
    asked.push(question);
    smile();
    return text;
  } catch {
    answer.textContent = "Something went wrong. Please try again, or email Waris from the Contact section.";
    mood("idle");
    return null;
  } finally {
    // Show the start of the answer, below its question.
    log.scrollTop = answer.previousElementSibling.offsetTop - log.offsetTop;
    button.disabled = false;
    setMic("idle");
  }
}

function stopVoice() {
  recording?.cancel();
  speaking?.abort();
}

async function readAloud(text) {
  speaking = new AbortController();
  const { signal } = speaking;
  setMic("speaking");
  mood("speaking");
  const heard = await say(text, showLevel, signal);
  // Another question may have started since, and it now owns the button and the robot.
  if (speaking?.signal !== signal) return;
  speaking = null;
  if (button.disabled) return;
  setMic("idle", heard || signal.aborted ? undefined : "Your device has no voice for this language, so the answer is only in writing.");
  smile();
}

async function askByVoice() {
  setMic("starting");
  let words;
  try {
    recording = await record(showLevel);
    setMic("listening");
    mood("listening");
    const sound = await recording.finished;
    recording = null;
    if (button.disabled) return; // A typed question took over.
    if (!sound) {
      mood("idle");
      return setMic("idle", "I didn't hear anything. Tap the mic to try again.");
    }
    setMic("thinking");
    mood("thinking");
    button.disabled = true;
    words = await transcribe(sound);
    button.disabled = false;
  } catch (error) {
    button.disabled = false;
    recording = null;
    mood("idle");
    const blocked = error?.name === "NotAllowedError";
    const missing = error?.name === "NotFoundError";
    return setMic("idle", blocked ? "The microphone is blocked. Allow it in your browser, or type your question."
      : missing ? "I can't find a microphone. Please type your question."
      : "I couldn't listen just now. Please type your question.");
  }
  if (!words) {
    mood("idle");
    return setMic("idle", "I couldn't make that out. Tap the mic to try again.");
  }
  const text = await ask(words);
  if (text) await readAloud(text);
}

function open() {
  section.scrollIntoView();
  input.focus({ preventScroll: true });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question || button.disabled) return;
  stopVoice();
  input.value = "";
  ask(question);
});
section.querySelector(".ask-ideas").addEventListener("click", (event) => {
  const idea = event.target.closest("button");
  if (!idea || button.disabled) return;
  stopVoice();
  ask(idea.textContent);
});
mic.addEventListener("click", () => {
  if (speaking) return speaking.abort();
  if (recording) return recording.stop();
  if (mic.dataset.state === "idle") askByVoice();
});
document.addEventListener("robot:click", open);
for (const link of document.querySelectorAll("[data-open-ask]")) {
  link.addEventListener("click", (event) => { event.preventDefault(); open(); });
}

// Show the mic only when this browser can record and the site can listen.
if (canRecord()) {
  new IntersectionObserver(async (entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    try {
      if (!(await (await fetch("/api/listen")).json()).ready) return;
      mic.hidden = false;
      setMic(button.disabled ? "thinking" : "idle");
    } catch {
      // Typing still works.
    }
  }, { rootMargin: "400px" }).observe(section);
}
