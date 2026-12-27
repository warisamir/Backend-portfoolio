// "Ask my robot": asks /api/ask, and falls back to prewritten answers.
const section = document.getElementById("ask");
const form = section.querySelector("form");
const input = form.querySelector("input");
const button = form.querySelector("button");
const log = section.querySelector(".ask-log");
const asked = [];
let calm;

function mood(name) {
  document.dispatchEvent(new CustomEvent("robot:mood", { detail: name }));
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
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) return { text: (await response.json()).answer, source: "Written by AI from the facts on this page." };
  } catch {
    // Offline or slow: use the prewritten answers.
  }
  const { answerFromFacts } = await import("/ask/profile.mjs");
  return { text: answerFromFacts(question), source: "Prewritten answer." };
}

async function ask(question) {
  if (button.disabled) return;
  button.disabled = true;
  clearTimeout(calm);
  const ideas = section.querySelector(".ask-ideas");
  if (ideas.contains(document.activeElement)) log.focus({ preventScroll: true });
  ideas.hidden = true;
  mood("thinking");
  add("ask-q", question);
  const answer = add("ask-a", "Looking that up…");
  try {
    const { text, source } = await getAnswer(question);
    answer.textContent = text;
    const note = document.createElement("small");
    note.textContent = source;
    answer.append(note);
    asked.push(question);
    mood("happy");
  } catch {
    answer.textContent = "Something went wrong. Please try again, or email Waris from the Contact section.";
    mood("idle");
  } finally {
    // Show the start of the answer, below its question.
    log.scrollTop = answer.previousElementSibling.offsetTop - log.offsetTop;
    button.disabled = false;
    calm = setTimeout(mood, 3500, "idle");
  }
}

function open() {
  section.scrollIntoView();
  input.focus({ preventScroll: true });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question || button.disabled) return;
  input.value = "";
  ask(question);
});
section.querySelector(".ask-ideas").addEventListener("click", (event) => {
  const idea = event.target.closest("button");
  if (!idea || button.disabled) return;
  ask(idea.textContent);
});
document.addEventListener("robot:click", open);
for (const link of document.querySelectorAll("[data-open-ask]")) {
  link.addEventListener("click", (event) => { event.preventDefault(); open(); });
}
