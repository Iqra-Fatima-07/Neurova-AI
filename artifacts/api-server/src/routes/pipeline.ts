import { Router, type IRouter } from "express";
import { db, pipelineRunsTable } from "@workspace/db";
import { RunPipelineBody, RunPipelineResponse } from "@workspace/api-zod";
import { runPipeline } from "../lib/pipeline";

const router: IRouter = Router();

router.post("/pipeline/run", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized", message: "Not authenticated" });
    return;
  }

  const parsed = RunPipelineBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  const { query, agents, apiKey, apiProvider } = parsed.data;
  const resolvedKey = apiKey ?? req.session.apiKey;
  const resolvedProvider = apiProvider ?? "openrouter";

  const result = await runPipeline(query, agents, resolvedKey, resolvedProvider);

  const [run] = await db
    .insert(pipelineRunsTable)
    .values({
      userId: req.session.userId,
      query,
      finalOutput: result.finalOutput,
      agentLogs: result.agentLogs,
      totalDurationMs: result.totalDurationMs,
    })
    .returning();

  const response = RunPipelineResponse.parse({
    id: run.id,
    query: run.query,
    finalOutput: run.finalOutput,
    agentLogs: run.agentLogs,
    totalDurationMs: run.totalDurationMs,
    createdAt: run.createdAt,
  });

  res.json(response);
});

export default router;
