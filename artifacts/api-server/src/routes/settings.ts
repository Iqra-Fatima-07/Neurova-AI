import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, userSettingsTable } from "@workspace/db";
import {
  GetSettingsResponse,
  UpdateSettingsBody,
  UpdateSettingsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/settings", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized", message: "Not authenticated" });
    return;
  }

  const [settings] = await db
    .select()
    .from(userSettingsTable)
    .where(eq(userSettingsTable.userId, req.session.userId))
    .limit(1);

  if (!settings) {
    const [newSettings] = await db
      .insert(userSettingsTable)
      .values({ userId: req.session.userId! })
      .returning();
    res.json(GetSettingsResponse.parse(newSettings));
    return;
  }

  res.json(GetSettingsResponse.parse(settings));
});

router.put("/settings", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized", message: "Not authenticated" });
    return;
  }

  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.theme !== undefined) updates.theme = parsed.data.theme;
  if (parsed.data.searchEnabled !== undefined) updates.searchEnabled = parsed.data.searchEnabled;
  if (parsed.data.readerEnabled !== undefined) updates.readerEnabled = parsed.data.readerEnabled;
  if (parsed.data.writerEnabled !== undefined) updates.writerEnabled = parsed.data.writerEnabled;
  if (parsed.data.criticEnabled !== undefined) updates.criticEnabled = parsed.data.criticEnabled;
  if (parsed.data.memoryEnabled !== undefined) updates.memoryEnabled = parsed.data.memoryEnabled;
  if (parsed.data.brainEnabled !== undefined) updates.brainEnabled = parsed.data.brainEnabled;

  const [updated] = await db
    .update(userSettingsTable)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(userSettingsTable.userId, req.session.userId))
    .returning();

  if (!updated) {
    const [newSettings] = await db
      .insert(userSettingsTable)
      .values({ userId: req.session.userId!, ...updates })
      .returning();
    res.json(UpdateSettingsResponse.parse(newSettings));
    return;
  }

  res.json(UpdateSettingsResponse.parse(updated));
});

export default router;
