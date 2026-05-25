import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, pipelineRunsTable } from "@workspace/db";
import {
  GetHistoryQueryParams,
  GetHistoryResponse,
  ClearHistoryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/memory/history", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized", message: "Not authenticated" });
    return;
  }

  const params = GetHistoryQueryParams.safeParse(req.query);
  const limit = params.success && params.data.limit ? params.data.limit : 10;

  const runs = await db
    .select()
    .from(pipelineRunsTable)
    .where(eq(pipelineRunsTable.userId, req.session.userId))
    .orderBy(desc(pipelineRunsTable.createdAt))
    .limit(limit);

  const response = GetHistoryResponse.parse({
    items: runs.map((r) => ({
      id: r.id,
      query: r.query,
      finalOutput: r.finalOutput,
      agentLogs: r.agentLogs,
      totalDurationMs: r.totalDurationMs,
      createdAt: r.createdAt,
    })),
    total: runs.length,
  });
  res.json(response);
});

router.delete("/memory/history", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized", message: "Not authenticated" });
    return;
  }

  await db.delete(pipelineRunsTable).where(eq(pipelineRunsTable.userId, req.session.userId));
  res.json(ClearHistoryResponse.parse({ message: "History cleared" }));
});

export default router;
