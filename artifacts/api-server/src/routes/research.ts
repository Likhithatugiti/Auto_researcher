import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { researchSessionsTable, researchStepsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateResearchSessionBody,
  GetResearchSessionParams,
  DeleteResearchSessionParams,
  ListResearchStepsParams,
} from "@workspace/api-zod";
import { runResearchAgent } from "../lib/researcher";

const router: IRouter = Router();

router.get("/research/sessions", async (req, res): Promise<void> => {
  const sessions = await db
    .select()
    .from(researchSessionsTable)
    .orderBy(desc(researchSessionsTable.createdAt));
  res.json(
    sessions.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    }))
  );
});

router.post("/research/sessions", async (req, res): Promise<void> => {
  const parsed = CreateResearchSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [session] = await db
    .insert(researchSessionsTable)
    .values({ question: parsed.data.question, status: "pending" })
    .returning();

  const response = {
    ...session,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };

  res.status(201).json(response);

  // Run agent asynchronously (fire and forget)
  runResearchAgent(session.id, session.question).catch((err) => {
    req.log.error({ err, sessionId: session.id }, "Research agent crashed");
  });
});

router.get("/research/sessions/:id", async (req, res): Promise<void> => {
  const params = GetResearchSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [session] = await db
    .select()
    .from(researchSessionsTable)
    .where(eq(researchSessionsTable.id, params.data.id));

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  res.json({
    ...session,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  });
});

router.delete("/research/sessions/:id", async (req, res): Promise<void> => {
  const params = DeleteResearchSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(researchSessionsTable)
    .where(eq(researchSessionsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/research/sessions/:id/steps", async (req, res): Promise<void> => {
  const params = ListResearchStepsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const steps = await db
    .select()
    .from(researchStepsTable)
    .where(eq(researchStepsTable.sessionId, params.data.id))
    .orderBy(researchStepsTable.createdAt);

  res.json(
    steps.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    }))
  );
});

export default router;
