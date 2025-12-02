import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const moodEntries = pgTable("mood_entries", {
  id: serial("id").primaryKey(),
  date: date("date").notNull().unique(),
  moodEmoji: text("mood_emoji").notNull(),
  moodText: text("mood_text").default(""),
  notes: text("notes").default(""),
});

export const insertMoodEntrySchema = createInsertSchema(moodEntries).omit({
  id: true,
});

export type InsertMoodEntry = z.infer<typeof insertMoodEntrySchema>;
export type MoodEntry = typeof moodEntries.$inferSelect;
