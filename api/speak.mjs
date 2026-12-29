// POST /api/speak {text} -> spoken English audio, one sentence at a time
import { cleanText, speak } from "../server/assistant.mjs";
import { jsonBody, postEndpoint, RequestError } from "../server/endpoint.mjs";

const MAX_TEXT = 400;
// Speech uses most of the free daily limit, so allow about four answers a minute.
const LIMITS = { perVisitor: 12, perInstance: 45 };

export default postEndpoint(LIMITS, async (req, res) => {
  const text = cleanText(jsonBody(req).text, MAX_TEXT);
  if (!text) throw new RequestError(400, "invalid_text");
  const audio = await speak(text);
  res.setHeader("Content-Type", "audio/mpeg");
  res.status(200).send(audio);
});
