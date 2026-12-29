// GET  /api/listen              -> {ready}, so the page shows the mic only when it works
// POST /api/listen <recording>  -> {question}, "" when nobody spoke
// The recording is sent as application/octet-stream and is never stored here.
import { cleanText, MAX_QUESTION, transcribe } from "../server/assistant.mjs";
import { isConfigured } from "../server/cloudflare.mjs";
import { postEndpoint, RequestError } from "../server/endpoint.mjs";

// About 20 seconds of speech, with room for browsers that record at a high quality.
const MAX_BYTES = 1_000_000;

const listen = postEndpoint({ perVisitor: 8, perInstance: 30 }, async (req, res) => {
  const recording = req.body;
  if (!Buffer.isBuffer(recording) || !recording.length) throw new RequestError(400, "invalid_recording");
  if (recording.length > MAX_BYTES) throw new RequestError(413, "too_long");
  const words = await transcribe(recording);
  res.status(200).json({ question: cleanText(words.slice(0, MAX_QUESTION)) ?? "" });
});

export default function handler(req, res) {
  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ ready: isConfigured() });
  }
  return listen(req, res);
}
