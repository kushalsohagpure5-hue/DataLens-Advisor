import type { IncomingMessage, ServerResponse } from "node:http";
import { analyzeDatasetWithGemini, GeminiHttpError } from "../lib/geminiAnalyze.ts";
import type { DatasetProfile } from "../src/types/analytics.ts";

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (body: unknown) => void;
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: VercelLikeRequest): Promise<{ profile?: DatasetProfile }> {
  if (req.body && typeof req.body === "object") {
    return req.body as { profile?: DatasetProfile };
  }
  if (typeof req.body === "string" && req.body.trim()) {
    return JSON.parse(req.body) as { profile?: DatasetProfile };
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw) as { profile?: DatasetProfile };
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    sendJson(res, 405, { error: "Method not allowed. Use POST." });
    return;
  }

  try {
    const parsedBody = await readJsonBody(req);
    const report = await analyzeDatasetWithGemini(parsedBody.profile);
    sendJson(res, 200, { report });
  } catch (err: unknown) {
    console.error("Error in Vercel /api/analyze:", err);
    if (err instanceof GeminiHttpError) {
      sendJson(res, err.statusCode, { error: err.message });
      return;
    }
    const message =
      err instanceof Error ? err.message : "Failed to analyze dataset with Gemini API.";
    sendJson(res, 500, { error: message });
  }
}
