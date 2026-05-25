import { pgTable, serial, text, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;

export const userSettingsTable = pgTable("user_settings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  theme: text("theme").notNull().default("dark"),
  searchEnabled: boolean("search_enabled").notNull().default(true),
  readerEnabled: boolean("reader_enabled").notNull().default(true),
  writerEnabled: boolean("writer_enabled").notNull().default(true),
  criticEnabled: boolean("critic_enabled").notNull().default(false),
  memoryEnabled: boolean("memory_enabled").notNull().default(true),
  brainEnabled: boolean("brain_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type UserSettings = typeof userSettingsTable.$inferSelect;

export const pipelineRunsTable = pgTable("pipeline_runs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  query: text("query").notNull(),
  finalOutput: text("final_output").notNull(),
  agentLogs: jsonb("agent_logs").notNull().default([]),
  totalDurationMs: integer("total_duration_ms").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type PipelineRun = typeof pipelineRunsTable.$inferSelect;
