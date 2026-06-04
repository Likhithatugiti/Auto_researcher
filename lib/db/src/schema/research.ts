import { pgTable, serial, text, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const researchStatusEnum = pgEnum("research_status", [
  "pending",
  "running",
  "completed",
  "failed",
]);

export const researchStepTypeEnum = pgEnum("research_step_type", [
  "thinking",
  "searching",
  "reading",
  "synthesizing",
  "done",
  "error",
]);

export const researchSessionsTable = pgTable("research_sessions", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  status: researchStatusEnum("status").notNull().default("pending"),
  report: text("report"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const researchStepsTable = pgTable("research_steps", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  type: researchStepTypeEnum("type").notNull(),
  content: text("content").notNull(),
  metadata: text("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertResearchSessionSchema = createInsertSchema(researchSessionsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertResearchStepSchema = createInsertSchema(researchStepsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertResearchSession = z.infer<typeof insertResearchSessionSchema>;
export type ResearchSession = typeof researchSessionsTable.$inferSelect;
export type InsertResearchStep = z.infer<typeof insertResearchStepSchema>;
export type ResearchStep = typeof researchStepsTable.$inferSelect;
