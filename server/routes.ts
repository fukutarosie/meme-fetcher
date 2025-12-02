import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertMoodSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";

const API_LEAGUE_KEY = process.env.API_LEAGUE_KEY;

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

  app.patch("/api/mood/:date/meme", async (req, res) => {
    try {
      const { date } = req.params;
      const { selectedMemeUrl } = req.body;

      if (typeof selectedMemeUrl !== 'string' && selectedMemeUrl !== null) {
        return res.status(400).json({ error: "selectedMemeUrl must be a string or null" });
      }

      const updated = await storage.updateSelectedMeme(date, selectedMemeUrl);
      
      if (!updated) {
        return res.status(404).json({ error: "No mood found for this date" });
      }
      
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/memes/:keyword", async (req, res) => {
    try {
      const { keyword } = req.params;
      
      if (!API_LEAGUE_KEY) {
        return res.status(500).json({ error: "API League key not configured" });
      }

      const url = `https://api.apileague.com/search-memes?keywords=${encodeURIComponent(keyword)}&number=20&media-type=image`;
      
      const response = await fetch(url, {
        headers: {
          "x-api-key": API_LEAGUE_KEY,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("API League error:", errorText);
        return res.status(response.status).json({ error: "Failed to fetch memes" });
      }

      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      console.error("Memes fetch error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  return httpServer;
}
