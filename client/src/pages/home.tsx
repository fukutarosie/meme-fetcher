import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Loader2, Check, X, Sparkles, Heart } from "lucide-react";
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
  const [selectedMemeIndex, setSelectedMemeIndex] = useState<number | null>(null);
  const [isSelectingMeme, setIsSelectingMeme] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);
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
    enabled: !!mood?.moodDescription && isSelectingMeme,
  });

  useEffect(() => {
    setSelectedMemeIndex(null);
    setIsSelectingMeme(false);
  }, [mood?.moodDescription, dateString]);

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
      setSelectedMemeIndex(null);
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

  const saveMemeMutation = useMutation({
    mutationFn: async ({ date, memeUrl }: { date: string; memeUrl: string }) => {
      const response = await fetch(`/api/mood/${date}/meme`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedMemeUrl: memeUrl }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to save meme");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mood", dateString] });
      setIsSelectingMeme(false);
      setSelectedMemeIndex(null);
      toast({
        title: "Meme Saved",
        description: "Your meme has been saved for this day.",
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
      setSelectedMemeIndex(null);
      setIsSelectingMeme(false);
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

  const handleConfirmMeme = () => {
    if (selectedMemeIndex !== null && memes[selectedMemeIndex]) {
      saveMemeMutation.mutate({
        date: dateString,
        memeUrl: memes[selectedMemeIndex].url,
      });
    }
  };

  const handleCancelMemeSelection = () => {
    setIsSelectingMeme(false);
    setSelectedMemeIndex(null);
  };

  const openMoodDialog = () => {
    setMoodDescriptionInput(mood?.moodDescription || "");
    setIsDialogOpen(true);
  };

  const openMemeSelector = () => {
    setIsSelectingMeme(true);
    setSelectedMemeIndex(null);
  };

  const goToPreviousDay = () => {
    const prev = new Date(currentDate);
    prev.setDate(prev.getDate() - 1);
    setCurrentDate(prev);
    setSelectedMemeIndex(null);
    setIsSelectingMeme(false);
  };

  const goToNextDay = () => {
    const next = new Date(currentDate);
    next.setDate(next.getDate() + 1);
    setCurrentDate(next);
    setSelectedMemeIndex(null);
    setIsSelectingMeme(false);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedMemeIndex(null);
    setIsSelectingMeme(false);
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = 200;
      carouselRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground flex items-center gap-3">
          <Sparkles className="h-5 w-5" />
          <span>Loading your journal...</span>
        </div>
      </div>
    );
  }

  const memes = memesData?.memes || [];
  const selectedMeme = selectedMemeIndex !== null ? memes[selectedMemeIndex] : null;

  return (
    <div className="min-h-screen flex flex-col px-6 py-12 md:py-16">
      <div className="w-full max-w-3xl mx-auto space-y-12 animate-fade-in">
        
        {/* PRIMARY: Single Day Calendar Hero - Ghibli Cozy Style */}
        <div 
          className="ghibli-card rounded-[2rem] p-10 md:p-16 transition-all duration-250"
          style={{
            animation: 'fade-in 0.25s ease-out, scale-in 0.2s ease-out'
          }}
        >
          
          {/* Date Range Context - Subtle */}
          <p 
            className="text-sm text-muted-foreground/70 text-center tracking-widest uppercase mb-10 font-light" 
            data-testid="text-date-range"
          >
            {dateRangeText}
          </p>

          {/* Soft Divider */}
          <div className="ghibli-divider mb-10" />

          {/* Navigation Controls - Soft & Rounded */}
          <div className="flex justify-center gap-4 mb-12">
            <Button
              variant="outline"
              onClick={goToPreviousDay}
              disabled={isAtStartDate}
              className="gap-2 px-6 py-3 rounded-full border-border/40 bg-card/50 hover:bg-accent/60 hover:scale-[1.02] disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 shadow-sm"
              data-testid="button-prev-day"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Previous</span>
            </Button>

            <Button
              variant="outline"
              onClick={goToToday}
              disabled={isAtToday}
              className="px-6 py-3 rounded-full border-border/40 bg-card/50 hover:bg-accent/60 hover:scale-[1.02] disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 shadow-sm"
              data-testid="button-today"
            >
              Today
            </Button>

            <Button
              variant="outline"
              onClick={goToNextDay}
              disabled={isAtToday}
              className="gap-2 px-6 py-3 rounded-full border-border/40 bg-card/50 hover:bg-accent/60 hover:scale-[1.02] disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 shadow-sm"
              data-testid="button-next-day"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Main Date Display - Hero with Warmth */}
          <div className="text-center space-y-4">
            <p className="text-xl md:text-2xl font-light text-muted-foreground/80 tracking-[0.2em] uppercase">
              {dayOfWeek}
            </p>
            <h1 
              className="text-7xl md:text-8xl lg:text-9xl font-serif font-medium tracking-tight text-foreground leading-none py-4"
              style={{ 
                textShadow: '0 4px 12px rgba(139, 119, 101, 0.1)',
                animation: 'scale-in 0.2s ease-out'
              }}
              data-testid="text-current-date"
            >
              {monthDay}
            </h1>
            <p className="text-lg md:text-xl font-light text-muted-foreground/70 tracking-widest">
              {year}
            </p>
          </div>

          {/* Soft Divider */}
          <div className="ghibli-divider mt-10" />
        </div>

        {/* SECONDARY: Mood Card - Pastel & Cozy */}
        <div 
          className="ghibli-card rounded-[1.5rem] p-8 md:p-10 space-y-6 max-w-sm mx-auto ghibli-hover"
          style={{ animation: 'fade-in 0.25s ease-out 0.1s backwards' }}
        >
          <div className="flex items-center justify-center gap-2 mb-2">
            <Heart className="h-4 w-4 text-primary/60" />
            <h3 className="text-xs font-medium text-muted-foreground/80 uppercase tracking-[0.25em]">
              Daily Mood
            </h3>
            <Heart className="h-4 w-4 text-primary/60" />
          </div>
          
          {mood?.moodDescription ? (
            <div className="space-y-6">
              <div className="text-center py-2">
                <p 
                  className="text-3xl font-medium text-foreground" 
                  data-testid="text-mood-description"
                  style={{ animation: 'scale-in 0.2s ease-out' }}
                >
                  {mood.moodDescription}
                </p>
              </div>
              
              {/* Soft Divider */}
              <div className="ghibli-divider" />
              
              <div className="flex justify-center gap-6 pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={openMoodDialog}
                  className="gap-2 text-muted-foreground hover:text-foreground hover:bg-accent/50 rounded-full px-5 transition-all duration-200"
                  data-testid="button-edit-mood"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsDeleteDialogOpen(true)}
                  className="gap-2 text-destructive/70 hover:text-destructive hover:bg-destructive/10 rounded-full px-5 transition-all duration-200"
                  data-testid="button-delete-mood"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <Button
                variant="secondary"
                onClick={openMoodDialog}
                className="gap-2 rounded-full px-8 py-6 bg-secondary/80 hover:bg-secondary hover:scale-[1.02] transition-all duration-200 shadow-sm"
                data-testid="button-set-mood"
              >
                <Plus className="h-4 w-4" />
                Add Mood
              </Button>
            </div>
          )}
        </div>

        {/* Saved Meme Display - Warm & Inviting */}
        {mood?.selectedMemeUrl && !isSelectingMeme && (
          <div 
            className="ghibli-card rounded-[1.5rem] p-8 md:p-10 space-y-6"
            style={{ animation: 'fade-in 0.25s ease-out 0.15s backwards' }}
          >
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="h-4 w-4 text-primary/60" />
              <h3 className="text-xs font-medium text-muted-foreground/80 uppercase tracking-[0.25em]">
                Today's Meme
              </h3>
              <Sparkles className="h-4 w-4 text-primary/60" />
            </div>
            
            <div className="flex justify-center pt-2">
              <img
                src={mood.selectedMemeUrl}
                alt="Selected meme"
                className="max-w-full max-h-[400px] rounded-2xl object-contain shadow-lg"
                style={{ 
                  boxShadow: '0 8px 32px rgba(139, 119, 101, 0.15), 0 4px 16px rgba(255, 182, 193, 0.1)',
                  animation: 'scale-in 0.2s ease-out'
                }}
                data-testid="saved-meme-image"
              />
            </div>
            
            {/* Soft Divider */}
            <div className="ghibli-divider" />
            
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={openMemeSelector}
                className="gap-2 rounded-full px-6 border-border/40 hover:bg-accent/50 hover:scale-[1.02] transition-all duration-200"
                data-testid="button-change-meme"
              >
                <Pencil className="h-3.5 w-3.5" />
                Change Meme
              </Button>
            </div>
          </div>
        )}

        {/* Choose Meme Button - Soft Invitation */}
        {mood?.moodDescription && !mood?.selectedMemeUrl && !isSelectingMeme && (
          <div 
            className="ghibli-card rounded-[1.5rem] p-8 md:p-10 space-y-6 max-w-sm mx-auto ghibli-hover"
            style={{ animation: 'fade-in 0.25s ease-out 0.15s backwards' }}
          >
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="h-4 w-4 text-primary/60" />
              <h3 className="text-xs font-medium text-muted-foreground/80 uppercase tracking-[0.25em]">
                Choose a Meme
              </h3>
              <Sparkles className="h-4 w-4 text-primary/60" />
            </div>
            <div className="text-center py-4">
              <Button
                variant="secondary"
                onClick={openMemeSelector}
                className="gap-2 rounded-full px-8 py-6 bg-accent/80 hover:bg-accent hover:scale-[1.02] transition-all duration-200 shadow-sm"
                data-testid="button-choose-meme"
              >
                <Plus className="h-4 w-4" />
                Browse Memes
              </Button>
            </div>
          </div>
        )}

        {/* Meme Selector - Cozy Browse Experience */}
        {mood?.moodDescription && isSelectingMeme && (
          <div 
            className="ghibli-card rounded-[1.5rem] p-8 md:p-10 space-y-8"
            style={{ animation: 'fade-in 0.25s ease-out' }}
          >
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="h-4 w-4 text-primary/60" />
              <h3 className="text-xs font-medium text-muted-foreground/80 uppercase tracking-[0.25em]">
                Select a Meme for "{mood.moodDescription}"
              </h3>
              <Sparkles className="h-4 w-4 text-primary/60" />
            </div>
            
            {isMemesLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
              </div>
            ) : memes.length > 0 ? (
              <div className="space-y-8">
                {/* Horizontal Scrolling Carousel */}
                <div className="relative">
                  {/* Left scroll button */}
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => scrollCarousel('left')}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-card/95 shadow-md border-border/40 hover:bg-accent/60 hover:scale-105 transition-all duration-200"
                    data-testid="button-carousel-left"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>

                  {/* Carousel container */}
                  <div
                    ref={carouselRef}
                    className="flex gap-4 overflow-x-auto scrollbar-hide px-14 py-4 scroll-smooth"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                  >
                    {memes.map((meme, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedMemeIndex(index)}
                        className={`
                          flex-shrink-0 rounded-xl overflow-hidden transition-all duration-250
                          ${selectedMemeIndex === index 
                            ? 'ring-4 ring-primary/80 ring-offset-4 ring-offset-background scale-105 shadow-xl' 
                            : 'ring-2 ring-border/30 hover:ring-primary/40 hover:scale-[1.02] shadow-md'
                          }
                        `}
                        style={{
                          animation: `fade-in 0.25s ease-out ${index * 0.03}s backwards`
                        }}
                        data-testid={`meme-thumbnail-${index}`}
                      >
                        <img
                          src={meme.url}
                          alt={meme.description || `Meme ${index + 1}`}
                          className="w-24 h-24 object-cover"
                          loading="lazy"
                        />
                      </button>
                    ))}
                  </div>

                  {/* Right scroll button */}
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => scrollCarousel('right')}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-card/95 shadow-md border-border/40 hover:bg-accent/60 hover:scale-105 transition-all duration-200"
                    data-testid="button-carousel-right"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>

                {/* Selection indicator text */}
                <p className="text-sm text-muted-foreground/70 text-center font-light">
                  {selectedMemeIndex !== null 
                    ? `Selected ${selectedMemeIndex + 1} of ${memes.length}` 
                    : 'Tap a thumbnail to select'}
                </p>

                {/* Full-size Preview Area */}
                {selectedMeme && (
                  <div 
                    className="bg-accent/30 rounded-2xl border border-border/20 p-6 space-y-4"
                    style={{ animation: 'scale-in 0.2s ease-out' }}
                  >
                    <div className="flex justify-center">
                      <img
                        src={selectedMeme.url}
                        alt={selectedMeme.description || 'Selected meme'}
                        className="max-w-full max-h-[400px] rounded-xl object-contain shadow-lg"
                        style={{ boxShadow: '0 8px 32px rgba(139, 119, 101, 0.15)' }}
                        data-testid="meme-preview"
                      />
                    </div>
                    {selectedMeme.description && (
                      <p className="text-sm text-muted-foreground/70 text-center italic font-light" data-testid="meme-description">
                        {selectedMeme.description}
                      </p>
                    )}
                  </div>
                )}

                {/* Soft Divider */}
                <div className="ghibli-divider" />

                {/* Confirm and Cancel Buttons */}
                <div className="flex justify-center gap-5 pt-2">
                  <Button
                    variant="outline"
                    onClick={handleCancelMemeSelection}
                    className="gap-2 px-8 py-5 rounded-full border-border/40 hover:bg-muted/50 hover:scale-[1.02] transition-all duration-200"
                    data-testid="button-cancel-meme"
                  >
                    <X className="h-4 w-4" />
                    Cancel
                  </Button>
                  <Button
                    onClick={handleConfirmMeme}
                    disabled={selectedMemeIndex === null || saveMemeMutation.isPending}
                    className="gap-2 px-8 py-5 rounded-full hover:scale-[1.02] disabled:opacity-40 transition-all duration-200 shadow-sm"
                    data-testid="button-confirm-meme"
                  >
                    <Check className="h-4 w-4" />
                    {saveMemeMutation.isPending ? "Saving..." : "Confirm"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6 py-4">
                <p className="text-center text-muted-foreground/70 py-4 font-light">
                  No memes found for this mood
                </p>
                <div className="flex justify-center">
                  <Button
                    variant="outline"
                    onClick={handleCancelMemeSelection}
                    className="gap-2 rounded-full px-8 border-border/40 hover:bg-muted/50 transition-all duration-200"
                    data-testid="button-cancel-meme-empty"
                  >
                    <X className="h-4 w-4" />
                    Close
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog - Soft Style */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl border-border/40">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center font-medium">Delete this mood?</AlertDialogTitle>
            <AlertDialogDescription className="text-center text-muted-foreground/80">
              This will remove your entry for {displayDate}. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3 sm:gap-3 pt-4">
            <AlertDialogCancel 
              className="rounded-full px-6"
              data-testid="button-cancel-delete"
            >
              Keep it
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteMood}
              className="rounded-full px-6 bg-destructive/90 text-destructive-foreground hover:bg-destructive"
              data-testid="button-confirm-delete"
            >
              {deleteMoodMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Mood Dialog - Cozy Input Experience */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border/40 p-8">
          <DialogHeader className="space-y-3">
            <DialogTitle className="text-2xl font-serif text-center font-medium">
              How are you feeling?
            </DialogTitle>
            <DialogDescription className="text-center text-muted-foreground/80 font-light">
              Describe your mood in a few words
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-5 py-6">
            <div className="space-y-3">
              <Input
                placeholder="Happy, Peaceful, Curious..."
                value={moodDescriptionInput}
                onChange={(e) => setMoodDescriptionInput(e.target.value.slice(0, 20))}
                maxLength={20}
                className="text-center text-lg py-6 rounded-xl border-border/40 bg-accent/30 focus:bg-card transition-colors duration-200"
                data-testid="input-mood-description"
                autoFocus
              />
              <p className="text-xs text-muted-foreground/60 text-center font-light">
                {moodDescriptionInput.length}/20 characters
              </p>
            </div>
          </div>

          <DialogFooter className="gap-3 sm:gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              className="rounded-full px-6 border-border/40"
              data-testid="button-cancel-mood"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveMood}
              disabled={saveMoodMutation.isPending || moodDescriptionInput.trim().length === 0}
              className="rounded-full px-8"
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
