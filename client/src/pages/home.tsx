import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import type { MoodEntry, InsertMoodEntry } from "@shared/schema";

const MOODS = [
  { emoji: "😊", label: "Amazing", value: "amazing" },
  { emoji: "🙂", label: "Good", value: "good" },
  { emoji: "😐", label: "Okay", value: "okay" },
  { emoji: "😔", label: "Low", value: "low" },
  { emoji: "😢", label: "Difficult", value: "difficult" },
];

export default function Home() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [notes, setNotes] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(null);
  const [moodTextInput, setMoodTextInput] = useState("");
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
      setSelectedEmoji(null);
      setMoodTextInput("");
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

  const deleteMoodMutation = useMutation({
    mutationFn: async (date: string) => {
      const response = await fetch(`/api/mood/${date}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to delete mood entry");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mood", dateString] });
      setIsDeleteDialogOpen(false);
      toast({
        title: "Deleted",
        description: "Your mood has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete your mood. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteMood = () => {
    deleteMoodMutation.mutate(dateString);
  };

  const handleSaveMood = () => {
    if (!selectedEmoji) {
      toast({
        title: "Please select a mood",
        description: "Choose an emoji that represents how you're feeling.",
        variant: "destructive",
      });
      return;
    }
    if (moodTextInput.length > 20) {
      toast({
        title: "Text too long",
        description: "Please keep your feeling to 20 characters or less.",
        variant: "destructive",
      });
      return;
    }
    saveMoodMutation.mutate({
      date: dateString,
      moodEmoji: selectedEmoji,
      moodText: moodTextInput.trim(),
      notes: notes || moodEntry?.notes || "",
    });
  };

  const handleSaveNotes = () => {
    if (!moodEntry?.moodEmoji) {
      toast({
        title: "Set a mood first",
        description: "Please set your mood before saving notes.",
        variant: "destructive",
      });
      return;
    }
    saveMoodMutation.mutate({
      date: dateString,
      moodEmoji: moodEntry.moodEmoji,
      moodText: moodEntry.moodText || "",
      notes: notes,
    });
  };

  const openMoodDialog = () => {
    setSelectedEmoji(moodEntry?.moodEmoji || null);
    setMoodTextInput(moodEntry?.moodText || "");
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

  const currentMoodData = MOODS.find(m => m.value === moodEntry?.moodEmoji);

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
            
            {moodEntry?.moodEmoji ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{currentMoodData?.emoji || moodEntry.moodEmoji}</span>
                  <div>
                    <p className="text-lg font-medium text-foreground">
                      {currentMoodData?.label || moodEntry.moodEmoji}
                    </p>
                    {moodEntry.moodText && (
                      <p className="text-sm text-muted-foreground" data-testid="text-mood-text">
                        {moodEntry.moodText}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-3">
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
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsDeleteDialogOpen(true)}
                    className="gap-1.5 text-destructive hover:text-destructive/80 p-0 h-auto"
                    data-testid="button-delete-mood"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </Button>
                </div>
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

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this mood?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove your mood entry for {displayDate}. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteMood}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteMoodMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Mood Dialog with Emoji Selection */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-serif text-center">
              How are you feeling today?
            </DialogTitle>
            <DialogDescription className="text-center">
              Select an emoji and optionally add a custom feeling
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Emoji Selection */}
            <div className="grid grid-cols-5 gap-3">
              {MOODS.map((mood) => (
                <button
                  key={mood.value}
                  onClick={() => setSelectedEmoji(mood.value)}
                  className={`
                    flex flex-col items-center gap-2 p-4 rounded-xl
                    transition-all duration-200 ease-out
                    ${selectedEmoji === mood.value 
                      ? 'bg-primary/20 ring-2 ring-primary scale-105' 
                      : 'bg-muted/50 hover:bg-muted hover:scale-105'
                    }
                  `}
                  data-testid={`button-emoji-${mood.value}`}
                >
                  <span className="text-3xl">{mood.emoji}</span>
                  <span className="text-xs font-medium text-muted-foreground">
                    {mood.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Optional Text Input */}
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">
                Add a feeling (optional)
              </label>
              <Input
                placeholder="Enter your mood"
                value={moodTextInput}
                onChange={(e) => setMoodTextInput(e.target.value.slice(0, 20))}
                maxLength={20}
                className="text-center"
                data-testid="input-mood-text"
              />
              <p className="text-xs text-muted-foreground text-right">
                {moodTextInput.length}/20 characters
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
              disabled={saveMoodMutation.isPending || !selectedEmoji}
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
