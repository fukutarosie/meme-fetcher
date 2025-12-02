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

export const moods = pgTable("moods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: date("date").notNull().unique(),
  moodDescription: varchar("mood_description", { length: 20 }).notNull(),
  selectedMemeUrl: text("selected_meme_url"),
});

export const insertMoodSchema = createInsertSchema(moods).omit({
  id: true,
}).extend({
  moodDescription: z.string().min(1, "Mood description is required").max(20, "Mood description must be 20 characters or less"),
  selectedMemeUrl: z.string().url().optional().nullable(),
});

export type InsertMood = z.infer<typeof insertMoodSchema>;
export type Mood = typeof moods.$inferSelect;
