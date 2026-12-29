// Local preview: serves the site and runs the functions in api/ the way Vercel does.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PORT = Number(process.env.PORT ?? 8000);
const TYPES = {
  ".htm": "text/html; charset=utf-8", ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".mjs": "text/javascript", ".json": "application/json", ".pdf": "application/pdf", ".png": "image/png",
  ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".woff2": "font/woff2",
};

try {
  process.loadEnvFile(join(ROOT, ".env"));
} catch {
  console.log("No .env file: the robot will use its prewritten answers.");
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  return req.headers["content-type"]?.startsWith("application/json") ? body.toString() : body;
}

async function runFunction(name, req, res) {
  const { default: handler } = await import(pathToFileURL(join(ROOT, "api", `${name}.mjs`)));
  req.body = await readBody(req);
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (value) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(value)); };
  res.send = (value) => res.end(value);
  await handler(req, res);
}

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const name = path.match(/^\/api\/([a-z]+)$/)?.[1];
    if (name) return await runFunction(name, req, res);
    const file = normalize(path === "/" ? "/index.htm" : path);
    // Never serve .env, .git or other hidden files.
    if (/[\\/]\./.test(file)) throw new Error("hidden file");
    const content = await readFile(join(ROOT, file));
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
    res.end(content);
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
}).listen(PORT, "127.0.0.1", () => console.log(`http://127.0.0.1:${PORT}/`));
