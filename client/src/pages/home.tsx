import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import type { MoodEntry, InsertMoodEntry } from "@shared/schema";

export default function Home() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [notes, setNotes] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [moodInput, setMoodInput] = useState("");
  const queryClient = useQueryClient();

  const dateString = format(currentDate, "yyyy-MM-dd");
  const displayDate = format(currentDate, "EEEE, MMMM d, yyyy");
  const dayOfWeek = format(currentDate, "EEEE");
  const monthDay = format(currentDate, "MMMM d");
  const year = format(currentDate, "yyyy");
  const startDate = new Date(2025, 10, 1); // November 1st, 2025
  const today = new Date();
  const dateRangeText = `${format(startDate, "MMMM do, yyyy")} to ${format(today, "MMMM do, yyyy")}`;
  
  const isAtStartDate = format(currentDate, "yyyy-MM-dd") === format(startDate, "yyyy-MM-dd");
  const isAtToday = format(currentDate, "yyyy-MM-dd") === format(today, "yyyy-MM-dd");

  const { data: moodEntry, isPending } = useQuery<MoodEntry | null>({
    queryKey: ["mood", dateString],
    queryFn: async () => {
      const response = await fetch(`/api/mood/${dateString}`);
      if (response.status === 404) {
        return null;
      }
      if (!response.ok) {
        throw new Error("Failed to fetch mood entry");
      }
      return response.json();
    },
  });

  useEffect(() => {
    if (moodEntry?.notes) {
      setNotes(moodEntry.notes);
    } else {
      setNotes("");
    }
  }, [moodEntry]);

  const saveMoodMutation = useMutation({
    mutationFn: async (data: InsertMoodEntry) => {
      const response = await fetch("/api/mood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error("Failed to save mood entry");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mood", dateString] });
      setIsDialogOpen(false);
      setMoodInput("");
      toast({
        title: "Saved",
        description: "Your mood has been recorded.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save your mood. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveMood = () => {
    if (!moodInput.trim()) {
      toast({
        title: "Please enter your mood",
        description: "Mood cannot be empty.",
        variant: "destructive",
      });
      return;
    }
    if (moodInput.length > 20) {
      toast({
        title: "Mood too long",
        description: "Please keep your mood to 20 characters or less.",
        variant: "destructive",
      });
      return;
    }
    saveMoodMutation.mutate({
      date: dateString,
      mood: moodInput.trim(),
      notes: notes || moodEntry?.notes || "",
    });
  };

  const handleSaveNotes = () => {
    if (!moodEntry?.mood) {
      toast({
        title: "Set a mood first",
        description: "Please set your mood before saving notes.",
        variant: "destructive",
      });
      return;
    }
    saveMoodMutation.mutate({
      date: dateString,
      mood: moodEntry.mood,
      notes: notes,
    });
  };

  const openMoodDialog = () => {
    setMoodInput(moodEntry?.mood || "");
    setIsDialogOpen(true);
  };

  const goToPreviousDay = () => {
    const prev = new Date(currentDate);
    prev.setDate(prev.getDate() - 1);
    setCurrentDate(prev);
  };

  const goToNextDay = () => {
    const next = new Date(currentDate);
    next.setDate(next.getDate() + 1);
    setCurrentDate(next);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col p-6">
      <div className="w-full max-w-3xl mx-auto space-y-8 animate-fade-in">
        
        {/* PRIMARY: Single Day Calendar Hero */}
        <div className="bg-card/80 backdrop-blur-sm rounded-3xl border border-border/50 shadow-2xl p-8 md:p-12">
          
          {/* Date Range Context */}
          <p className="text-sm text-muted-foreground text-center tracking-wide mb-6" data-testid="text-date-range">
            {dateRangeText}
          </p>

          {/* Navigation Controls */}
          <div className="flex justify-center gap-3 mb-8">
            <Button
              variant="outline"
              onClick={goToPreviousDay}
              disabled={isAtStartDate}
              className="gap-2 px-5 py-2 rounded-full border-border/50 hover:bg-accent/50 disabled:opacity-40 disabled:cursor-not-allowed"
              data-testid="button-prev-day"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous Day
            </Button>

            <Button
              variant="outline"
              onClick={goToToday}
              disabled={isAtToday}
              className="px-5 py-2 rounded-full border-border/50 hover:bg-accent/50 disabled:opacity-40 disabled:cursor-not-allowed"
              data-testid="button-today"
            >
              Today
            </Button>

            <Button
              variant="outline"
              onClick={goToNextDay}
              disabled={isAtToday}
              className="gap-2 px-5 py-2 rounded-full border-border/50 hover:bg-accent/50 disabled:opacity-40 disabled:cursor-not-allowed"
              data-testid="button-next-day"
            >
              Next Day
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Main Date Display - Hero */}
          <div className="text-center space-y-2">
            <p className="text-2xl md:text-3xl font-light text-muted-foreground tracking-wide">
              {dayOfWeek}
            </p>
            <h1 
              className="text-6xl md:text-7xl lg:text-8xl font-serif font-medium tracking-tight text-foreground leading-none"
              data-testid="text-current-date"
            >
              {monthDay}
            </h1>
            <p className="text-xl md:text-2xl font-light text-muted-foreground">
              {year}
            </p>
          </div>
        </div>

        {/* SECONDARY: Supporting Cards */}
        <div className="grid md:grid-cols-2 gap-6">
          
          {/* Mood Card - Secondary */}
          <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border/30 p-6 space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Mood
            </h3>
            
            {moodEntry?.mood ? (
              <div className="space-y-3">
                <p 
                  className="text-2xl md:text-3xl font-serif text-foreground"
                  data-testid="text-mood-display"
                >
                  {moodEntry.mood}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={openMoodDialog}
                  className="gap-1.5 text-muted-foreground hover:text-foreground p-0 h-auto"
                  data-testid="button-edit-mood"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </Button>
              </div>
            ) : (
              <Button
                variant="secondary"
                onClick={openMoodDialog}
                className="gap-2"
                data-testid="button-set-mood"
              >
                <Plus className="h-4 w-4" />
                Add Mood
              </Button>
            )}
          </div>

          {/* Notes Card - Secondary */}
          <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border/30 p-6 space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Notes & Reflections
            </h3>
            <Textarea
              placeholder="What's on your mind?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[120px] resize-none bg-background/30 border-border/30 focus:border-primary/50 text-sm leading-relaxed"
              data-testid="input-notes"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSaveNotes}
              disabled={saveMoodMutation.isPending || !notes || notes === moodEntry?.notes}
              className="w-full"
              data-testid="button-save-notes"
            >
              {saveMoodMutation.isPending ? "Saving..." : "Save Notes"}
            </Button>
          </div>
        </div>
      </div>

      {/* Mood Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-serif text-center">
              How are you feeling today?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Input
                placeholder="Enter your mood"
                value={moodInput}
                onChange={(e) => setMoodInput(e.target.value.slice(0, 20))}
                maxLength={20}
                className="text-lg py-6 text-center"
                data-testid="input-mood"
              />
              <p className="text-sm text-muted-foreground text-right">
                {moodInput.length}/20 characters
              </p>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              data-testid="button-cancel-mood"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveMood}
              disabled={saveMoodMutation.isPending || !moodInput.trim()}
              data-testid="button-save-mood"
            >
              {saveMoodMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
