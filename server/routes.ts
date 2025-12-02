import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertMoodEntrySchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get("/api/mood/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const entry = await storage.getMoodEntryByDate(date);
      
      if (!entry) {
        return res.status(404).json({ error: "No mood entry found for this date" });
      }
      
      res.json(entry);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/mood", async (req, res) => {
    try {
      const parsed = insertMoodEntrySchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ 
          error: fromZodError(parsed.error).message 
        });
      }

      const existingEntry = await storage.getMoodEntryByDate(parsed.data.date);
      
      if (existingEntry) {
        const updated = await storage.updateMoodEntry(parsed.data.date, {
          moodEmoji: parsed.data.moodEmoji,
          moodText: parsed.data.moodText,
          notes: parsed.data.notes,
        });
        return res.json(updated);
      }

      const entry = await storage.createMoodEntry(parsed.data);
      res.status(201).json(entry);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/mood/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const deleted = await storage.deleteMoodEntry(date);
      
      if (!deleted) {
        return res.status(404).json({ error: "No mood entry found for this date" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  return httpServer;
}
