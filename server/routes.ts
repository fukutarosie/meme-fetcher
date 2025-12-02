import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertMoodSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get("/api/mood/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const mood = await storage.getMoodByDate(date);
      
      if (!mood) {
        return res.status(404).json({ error: "No mood found for this date" });
      }
      
      res.json(mood);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/mood", async (req, res) => {
    try {
      const parsed = insertMoodSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ 
          error: fromZodError(parsed.error).message 
        });
      }

      const existingMood = await storage.getMoodByDate(parsed.data.date);
      
      if (existingMood) {
        const updated = await storage.updateMood(parsed.data.date, parsed.data.moodDescription);
        return res.json(updated);
      }

      const mood = await storage.createMood(parsed.data);
      res.status(201).json(mood);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/mood/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const deleted = await storage.deleteMood(date);
      
      if (!deleted) {
        return res.status(404).json({ error: "No mood found for this date" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  return httpServer;
}
