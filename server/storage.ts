import { db } from "./db";
import { users, moods, type User, type InsertUser, type Mood, type InsertMood } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getMoodByDate(date: string): Promise<Mood | undefined>;
  createMood(mood: InsertMood): Promise<Mood>;
  updateMood(date: string, moodDescription: string, selectedMemeUrl?: string | null): Promise<Mood | undefined>;
  updateSelectedMeme(date: string, selectedMemeUrl: string | null): Promise<Mood | undefined>;
  deleteMood(date: string): Promise<boolean>;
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

  async getMoodByDate(date: string): Promise<Mood | undefined> {
    const [mood] = await db.select().from(moods).where(eq(moods.date, date));
    return mood;
  }

  async createMood(mood: InsertMood): Promise<Mood> {
    const [newMood] = await db.insert(moods).values(mood).returning();
    return newMood;
  }

  async updateMood(date: string, moodDescription: string, selectedMemeUrl?: string | null): Promise<Mood | undefined> {
    const updateData: { moodDescription: string; selectedMemeUrl?: string | null } = { moodDescription };
    if (selectedMemeUrl !== undefined) {
      updateData.selectedMemeUrl = selectedMemeUrl;
    }
    const [updated] = await db
      .update(moods)
      .set(updateData)
      .where(eq(moods.date, date))
      .returning();
    return updated;
  }

  async updateSelectedMeme(date: string, selectedMemeUrl: string | null): Promise<Mood | undefined> {
    const [updated] = await db
      .update(moods)
      .set({ selectedMemeUrl })
      .where(eq(moods.date, date))
      .returning();
    return updated;
  }

  async deleteMood(date: string): Promise<boolean> {
    const result = await db
      .delete(moods)
      .where(eq(moods.date, date))
      .returning();
    return result.length > 0;
  }
}

export const storage = new DbStorage();
