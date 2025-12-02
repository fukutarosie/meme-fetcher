import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import type { Mood, InsertMood } from "@shared/schema";

interface Meme {
  url: string;
  description: string;
}

interface MemesResponse {
  memes: Meme[];
}

export default function Home() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [moodDescriptionInput, setMoodDescriptionInput] = useState("");
  const queryClient = useQueryClient();

  const dateString = format(currentDate, "yyyy-MM-dd");
  const displayDate = format(currentDate, "EEEE, MMMM d, yyyy");
  const dayOfWeek = format(currentDate, "EEEE");
  const monthDay = format(currentDate, "MMMM d");
  const year = format(currentDate, "yyyy");
  const startDate = new Date(2025, 10, 1);
  const today = new Date();
  const dateRangeText = `${format(startDate, "MMMM do, yyyy")} to ${format(today, "MMMM do, yyyy")}`;
  
  const isAtStartDate = format(currentDate, "yyyy-MM-dd") === format(startDate, "yyyy-MM-dd");
  const isAtToday = format(currentDate, "yyyy-MM-dd") === format(today, "yyyy-MM-dd");

  const { data: mood, isPending } = useQuery<Mood | null>({
    queryKey: ["mood", dateString],
    queryFn: async () => {
      const response = await fetch(`/api/mood/${dateString}`);
      if (response.status === 404) {
        return null;
      }
      if (!response.ok) {
        throw new Error("Failed to fetch mood");
      }
      return response.json();
    },
  });

  const { data: memesData, isPending: isMemesLoading } = useQuery<MemesResponse>({
    queryKey: ["memes", mood?.moodDescription],
    queryFn: async () => {
      const response = await fetch(`/api/memes/${encodeURIComponent(mood!.moodDescription)}`);
      if (!response.ok) {
        throw new Error("Failed to fetch memes");
      }
      return response.json();
    },
    enabled: !!mood?.moodDescription,
  });

  const saveMoodMutation = useMutation({
    mutationFn: async (data: InsertMood) => {
      const response = await fetch("/api/mood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to save mood");
      }
      return response.json();
    },
    onSuccess: (savedMood) => {
      queryClient.invalidateQueries({ queryKey: ["mood", dateString] });
      queryClient.invalidateQueries({ queryKey: ["memes", savedMood.moodDescription] });
      setIsDialogOpen(false);
      setMoodDescriptionInput("");
      toast({
        title: "Saved",
        description: "Your mood has been recorded.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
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
        throw new Error("Failed to delete mood");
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
    const description = moodDescriptionInput.trim();
    if (description.length < 1) {
      toast({
        title: "Please enter a mood",
        description: "Mood description is required (1-20 characters).",
        variant: "destructive",
      });
      return;
    }
    if (description.length > 20) {
      toast({
        title: "Text too long",
        description: "Please keep your mood to 20 characters or less.",
        variant: "destructive",
      });
      return;
    }
    saveMoodMutation.mutate({
      date: dateString,
      moodDescription: description,
    });
  };

  const openMoodDialog = () => {
    setMoodDescriptionInput(mood?.moodDescription || "");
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

  const memes = memesData?.memes || [];

  return (
    <div className="min-h-screen flex flex-col p-6">
      <div className="w-full max-w-4xl mx-auto space-y-8 animate-fade-in">
        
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

        {/* SECONDARY: Mood Card */}
        <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border/30 p-6 space-y-4 max-w-md mx-auto">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider text-center">
            Daily Mood
          </h3>
          
          {mood?.moodDescription ? (
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-2xl font-medium text-foreground" data-testid="text-mood-description">
                  {mood.moodDescription}
                </p>
              </div>
              <div className="flex justify-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={openMoodDialog}
                  className="gap-1.5 text-muted-foreground hover:text-foreground"
                  data-testid="button-edit-mood"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsDeleteDialogOpen(true)}
                  className="gap-1.5 text-destructive hover:text-destructive/80"
                  data-testid="button-delete-mood"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <Button
                variant="secondary"
                onClick={openMoodDialog}
                className="gap-2"
                data-testid="button-set-mood"
              >
                <Plus className="h-4 w-4" />
                Add Mood
              </Button>
            </div>
          )}
        </div>

        {/* Memes Section - Shows when mood is set */}
        {mood?.moodDescription && (
          <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border/30 p-6 space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider text-center">
              Memes for "{mood.moodDescription}"
            </h3>
            
            {isMemesLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : memes.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {memes.map((meme, index) => (
                  <div
                    key={index}
                    className="rounded-lg overflow-hidden bg-background/50 border border-border/30"
                    data-testid={`meme-image-${index}`}
                  >
                    <img
                      src={meme.url}
                      alt={meme.description || `Meme ${index + 1}`}
                      className="w-full h-auto object-cover aspect-square"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4">
                No memes found for this mood
              </p>
            )}
          </div>
        )}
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

      {/* Mood Dialog with Text Input */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-serif text-center">
              How are you feeling today?
            </DialogTitle>
            <DialogDescription className="text-center">
              Describe your mood in 1-20 characters
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Input
                placeholder="e.g. Happy, Tired, Excited..."
                value={moodDescriptionInput}
                onChange={(e) => setMoodDescriptionInput(e.target.value.slice(0, 20))}
                maxLength={20}
                className="text-center text-lg"
                data-testid="input-mood-description"
                autoFocus
              />
              <p className="text-xs text-muted-foreground text-center">
                {moodDescriptionInput.length}/20 characters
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
              disabled={saveMoodMutation.isPending || moodDescriptionInput.trim().length === 0}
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
