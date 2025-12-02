import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import type { MoodEntry, InsertMoodEntry } from "@shared/schema";

const MOODS = [
  { emoji: "😊", label: "Amazing", value: "amazing", color: "from-green-400 to-emerald-500" },
  { emoji: "🙂", label: "Good", value: "good", color: "from-blue-400 to-cyan-500" },
  { emoji: "😐", label: "Okay", value: "okay", color: "from-yellow-400 to-amber-500" },
  { emoji: "😔", label: "Low", value: "low", color: "from-orange-400 to-orange-600" },
  { emoji: "😢", label: "Difficult", value: "difficult", color: "from-red-400 to-rose-600" },
];

export default function Home() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [notes, setNotes] = useState("");
  const queryClient = useQueryClient();

  const dateString = format(currentDate, "yyyy-MM-dd");
  const displayDate = format(currentDate, "EEEE, MMMM d, yyyy");
  const startDate = new Date(2025, 10, 1); // November 1st, 2025
  const today = new Date();
  const dateRangeText = `${format(startDate, "MMMM do, yyyy")} to ${format(today, "MMMM do, yyyy")}`;
  
  const isAtStartDate = format(currentDate, "yyyy-MM-dd") === format(startDate, "yyyy-MM-dd");
  const isAtToday = format(currentDate, "yyyy-MM-dd") === format(today, "yyyy-MM-dd");

  const { data: moodEntry, isPending, isFetching } = useQuery<MoodEntry | null>({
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

  const handleMoodSelect = (moodValue: string) => {
    saveMoodMutation.mutate({
      date: dateString,
      mood: moodValue,
      notes: notes || moodEntry?.notes || "",
    });
  };

  const handleSaveNotes = () => {
    if (!moodEntry?.mood) {
      toast({
        title: "Select a mood first",
        description: "Please select how you're feeling before saving notes.",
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

  const goToPreviousDay = () => {
    const prev = new Date(currentDate);
    prev.setDate(prev.getDate() - 1);
    setCurrentDate(prev);
    setNotes("");
  };

  const goToNextDay = () => {
    const next = new Date(currentDate);
    next.setDate(next.getDate() + 1);
    setCurrentDate(next);
    setNotes("");
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setNotes("");
  };

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const currentMood = MOODS.find(m => m.value === moodEntry?.mood);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-12 animate-fade-in">
        
        <div className="flex justify-center gap-3 mb-4">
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

        <div className="text-center space-y-3">
          <p className="text-sm text-muted-foreground tracking-wide" data-testid="text-date-range">
            {dateRangeText}
          </p>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-medium tracking-tight text-foreground leading-tight" data-testid="text-current-date">
            {displayDate}
          </h1>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-serif text-center text-muted-foreground">
            How are you feeling today?
          </h2>

          <div className="grid grid-cols-5 gap-4">
            {MOODS.map((mood) => (
              <button
                key={mood.value}
                onClick={() => handleMoodSelect(mood.value)}
                disabled={saveMoodMutation.isPending}
                className={`
                  relative group flex flex-col items-center gap-3 p-6 rounded-2xl
                  transition-all duration-300 ease-out
                  ${currentMood?.value === mood.value 
                    ? `bg-gradient-to-br ${mood.color} shadow-lg scale-105` 
                    : 'bg-card hover:bg-accent hover:scale-105 shadow-sm'
                  }
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
                data-testid={`button-mood-${mood.value}`}
              >
                <span className={`text-5xl transition-transform ${
                  currentMood?.value === mood.value ? 'scale-110' : 'group-hover:scale-110'
                }`}>
                  {mood.emoji}
                </span>
                <span className={`text-sm font-medium ${
                  currentMood?.value === mood.value ? 'text-white' : 'text-foreground'
                }`}>
                  {mood.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 bg-card/50 backdrop-blur-sm p-8 rounded-3xl border border-border/50 shadow-xl">
          <label htmlFor="notes" className="block text-lg font-serif text-foreground">
            Notes & Reflections
          </label>
          <Textarea
            id="notes"
            placeholder="What's on your mind? Any thoughts about your day..."
            value={notes || moodEntry?.notes || ""}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[200px] resize-none bg-background/50 border-border/50 focus:border-primary text-base leading-relaxed"
            data-testid="input-notes"
          />
          <Button
            onClick={handleSaveNotes}
            disabled={saveMoodMutation.isPending || !notes}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            data-testid="button-save-notes"
          >
            {saveMoodMutation.isPending ? "Saving..." : "Save Notes"}
          </Button>
        </div>
      </div>
    </div>
  );
}
