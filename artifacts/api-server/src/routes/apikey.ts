import { Router, type IRouter } from "express";
import OpenAI from "openai";
import {
  TestApiKeyBody,
  TestApiKeyResponse,
  SaveApiKeyBody,
  SaveApiKeyResponse,
  DeleteApiKeyResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/apikey/test", async (req, res): Promise<void> => {
  const parsed = TestApiKeyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  try {
    const client = new OpenAI({
      apiKey: parsed.data.apiKey,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": "https://neurova.ai",
        "X-Title": "NEUROVA AI",
      },
    });
    await client.chat.completions.create({
      model: "meta-llama/llama-3.1-8b-instruct:free",
      messages: [{ role: "user", content: "ping" }],
      max_tokens: 1,
    });
    res.json(TestApiKeyResponse.parse({ valid: true, message: "API key is valid" }));
  } catch {
    res.json(TestApiKeyResponse.parse({ valid: false, message: "API key is invalid or lacks access to the selected model" }));
  }
});

router.put("/apikey", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized", message: "Not authenticated" });
    return;
  }

  const parsed = SaveApiKeyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  req.session.apiKey = parsed.data.apiKey;
  res.json(SaveApiKeyResponse.parse({ message: "API key saved to session" }));
});

router.delete("/apikey", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized", message: "Not authenticated" });
    return;
  }

  delete req.session.apiKey;
  res.json(DeleteApiKeyResponse.parse({ message: "API key removed" }));
});

export default router;
