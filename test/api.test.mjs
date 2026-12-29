import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { answerFromFacts, GREETING, UNKNOWN } from "../ask/profile.mjs";

const realFetch = globalThis.fetch;
let calls;
let fresh = 0;

/** Loads an endpoint with its own request counts. */
const load = async (name) => (await import(`../api/${name}.mjs?${fresh++}`)).default;

/** Makes Cloudflare reply with each of `results` in turn. */
function cloudflare(...results) {
  globalThis.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    const result = results[Math.min(calls.length, results.length) - 1];
    return result instanceof Response ? result : Response.json({ result });
  };
}

async function send(handler, { method = "POST", body, origin = "https://site.test" } = {}) {
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    json(value) { this.body = value; },
    send(value) { this.body = value; },
  };
  await handler({ method, body, headers: { origin, host: "site.test", "x-real-ip": "1.2.3.4" } }, res);
  return res;
}

beforeEach(() => {
  calls = [];
  process.env.CLOUDFLARE_ACCOUNT_ID = "account";
  process.env.CLOUDFLARE_AI_TOKEN = "token";
  console.error = () => {};
});
afterEach(() => { globalThis.fetch = realFetch; });

test("ask answers a question without markdown", async () => {
  cloudflare({ choices: [{ message: { content: " **He** builds APIs. " } }] });
  const res = await send(await load("ask"), { body: { question: " What  does he do? ", previous: ["Hi", 5] } });
  assert.equal(res.code, 200);
  assert.equal(res.body.answer, "He builds APIs.");
  assert.match(calls[0].body.messages[1].content, /^Earlier questions, for context only: Hi\n\nQuestion: What does he do\?$/);
});

test("ask rejects bad input before calling a model", async () => {
  cloudflare({});
  const ask = await load("ask");
  assert.equal((await send(ask, { method: "GET" })).code, 405);
  assert.equal((await send(ask, { origin: "https://other.test", body: { question: "Hi" } })).code, 403);
  assert.equal((await send(ask, { body: "{" })).code, 400);
  assert.equal((await send(ask, { body: { question: "x".repeat(301) } })).code, 400);
  assert.equal(calls.length, 0);
});

test("ask reports a failed model without its details", async () => {
  cloudflare(new Response("secret detail", { status: 429 }));
  const res = await send(await load("ask"), { body: { question: "Hi" } });
  assert.deepEqual([res.code, res.body], [502, { error: "unavailable" }]);
});

test("ask tries again once when a call stalls", async () => {
  let tries = 0;
  globalThis.fetch = async () => {
    if (++tries === 1) throw new DOMException("stalled", "TimeoutError");
    return Response.json({ result: { response: "Hello." } });
  };
  assert.equal((await send(await load("ask"), { body: { question: "Hi" } })).body.answer, "Hello.");
  assert.equal(tries, 2);
  globalThis.fetch = async () => { tries++; throw new DOMException("stalled", "TimeoutError"); };
  assert.equal((await send(await load("ask"), { body: { question: "Hi" } })).code, 502);
  assert.equal(tries, 4);
});

test("ask is unavailable without settings, and limits each visitor", async () => {
  cloudflare({ response: "Hello." });
  const ask = await load("ask");
  const codes = [];
  for (let i = 0; i < 9; i++) codes.push((await send(ask, { body: { question: "Hi" } })).code);
  assert.deepEqual(codes, [...Array(8).fill(200), 429]);
  delete process.env.CLOUDFLARE_AI_TOKEN;
  assert.equal((await send(await load("ask"), { body: { question: "Hi" } })).code, 503);
  assert.equal((await send(await load("listen"), { method: "GET" })).body.ready, false);
});

test("listen returns the words, and reads Urdu as Hindi", async () => {
  cloudflare({ text: "وارث", transcription_info: { language: "ur" } }, { text: " वारिस क्या करता है? " });
  const res = await send(await load("listen"), { body: Buffer.from("sound") });
  assert.equal(res.body.question, "वारिस क्या करता है?");
  assert.equal(calls[1].body.language, "hi");
  assert.equal(calls[0].body.audio, Buffer.from("sound").toString("base64"));
});

test("listen rejects empty and oversized recordings, and accepts silence", async () => {
  cloudflare({ text: "" });
  const listen = await load("listen");
  assert.equal((await send(listen, { body: Buffer.alloc(0) })).code, 400);
  assert.equal((await send(listen, { body: Buffer.alloc(1_000_001) })).code, 413);
  assert.deepEqual((await send(listen, { body: Buffer.from("quiet") })).body, { question: "" });
});

test("speak returns an MP3, and fails when there is no audio", async () => {
  cloudflare(new Response("ID3data", { headers: { "content-type": "audio/mpeg" } }), {});
  const speak = await load("speak");
  const res = await send(speak, { body: { text: "Hello." } });
  assert.deepEqual([res.headers["Content-Type"], res.body.toString()], ["audio/mpeg", "ID3data"]);
  assert.equal((await send(speak, { body: { text: "Hello." } })).code, 502);
});

test("prewritten answers cover greetings, common questions and private ones", () => {
  for (const hello of ["hi", "Hello there!", "नमस्ते"]) assert.equal(answerFromFacts(hello), GREETING);
  assert.match(answerFromFacts("Where is he based?"), /Bengaluru/);
  assert.match(answerFromFacts("waris kya kaam karta hai"), /backend software engineer/);
  assert.match(answerFromFacts("What did he do in his last company?"), /CrashPlan/);
  assert.match(answerFromFacts("Is he good at system design?"), /microservices/);
  assert.match(answerFromFacts("What did he do at CrashPlan?"), /^At CrashPlan/);
  for (const question of ["What is his salary?", "Can he join immediately?", "What is the weather?", ""]) assert.equal(answerFromFacts(question), UNKNOWN);
});
