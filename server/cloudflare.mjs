// Runs open models on Cloudflare Workers AI. Its free plan stops at a daily
// limit instead of charging, and the page then uses its prewritten answers.
// A few calls stall while most take under three seconds, so give up early and try once more.
const ATTEMPTS_MS = [6_000, 9_000];

export class ModelError extends Error {}

export function isConfigured() {
  return Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_AI_TOKEN);
}

/** Runs a model and returns its result: parsed JSON, or a Buffer when it replies with audio. */
export async function runModel(model, input) {
  const [first, second] = ATTEMPTS_MS;
  try {
    return await attempt(model, input, first);
  } catch (error) {
    if (error?.name !== "TimeoutError") throw error;
    return attempt(model, input, second);
  }
}

async function attempt(model, input, timeout) {
  const account = encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID);
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.CLOUDFLARE_AI_TOKEN}` },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new ModelError(`${model} returned ${response.status}`);
  if (response.headers.get("content-type")?.startsWith("audio/")) return Buffer.from(await response.arrayBuffer());
  return (await response.json()).result;
}
