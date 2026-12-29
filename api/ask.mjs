// POST /api/ask {question, previous?} -> {answer}
import { answerQuestion, cleanText } from "../server/assistant.mjs";
import { jsonBody, postEndpoint, RequestError } from "../server/endpoint.mjs";

export default postEndpoint({ perVisitor: 8, perInstance: 30 }, async (req, res) => {
  const body = jsonBody(req);
  const question = cleanText(body.question);
  if (!question) throw new RequestError(400, "invalid_question");
  res.status(200).json({ answer: await answerQuestion(question, body.previous) });
});
