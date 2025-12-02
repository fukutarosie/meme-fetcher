import { db } from "./db";
import { users, moodEntries, type User, type InsertUser, type MoodEntry, type InsertMoodEntry } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getMoodEntryByDate(date: string): Promise<MoodEntry | undefined>;
  createMoodEntry(entry: InsertMoodEntry): Promise<MoodEntry>;
  updateMoodEntry(date: string, entry: Partial<InsertMoodEntry>): Promise<MoodEntry | undefined>;
  deleteMoodEntry(date: string): Promise<boolean>;
}

export class DbStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getMoodEntryByDate(date: string): Promise<MoodEntry | undefined> {
    const [entry] = await db.select().from(moodEntries).where(eq(moodEntries.date, date));
    return entry;
  }

  async createMoodEntry(entry: InsertMoodEntry): Promise<MoodEntry> {
    const [moodEntry] = await db.insert(moodEntries).values(entry).returning();
    return moodEntry;
  }

  async updateMoodEntry(date: string, entry: Partial<InsertMoodEntry>): Promise<MoodEntry | undefined> {
    const [updated] = await db
      .update(moodEntries)
      .set(entry)
      .where(eq(moodEntries.date, date))
      .returning();
    return updated;
  }

  async deleteMoodEntry(date: string): Promise<boolean> {
    const result = await db
      .delete(moodEntries)
      .where(eq(moodEntries.date, date))
      .returning();
    return result.length > 0;
  }
}

export const storage = new DbStorage();
