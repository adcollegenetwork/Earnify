import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useActivePopups, ActivePopup } from "@/hooks/useActivePopups";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { X, Sparkles, PartyPopper } from "lucide-react";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "framer-motion";

const floatingEmojis = ["🎉", "🎊", "⭐", "🔥", "💥", "✨", "🚀", "💎"];

export function PromoPopup() {
  const { user, isReseller } = useAuth();
  const queryClient = useQueryClient();
  const { data: popups = [] } = useActivePopups();
  const [currentPopup, setCurrentPopup] = useState<ActivePopup | null>(null);
  const [showEmojis, setShowEmojis] = useState(false);

  const dismissMutation = useMutation({
    mutationFn: async (templateId: string) => {
      if (!user?.id) return;
      const today = new Date().toISOString().split("T")[0];
      
      const { error } = await supabase
        .from("popup_dismissals")
        .insert({
          user_id: user.id,
          template_id: templateId,
          dismissed_on: today,
        });
      
      if (error && !error.message.includes("duplicate")) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["active-popups"] });
      setCurrentPopup(null);
      setShowEmojis(false);
    },
  });

  useEffect(() => {
    if (isReseller && popups.length > 0 && !currentPopup) {
      const popup = popups[0];
      setCurrentPopup(popup);

      // Show effects if celebration type
      if (popup.show_effects || popup.notification_type === "celebration") {
        setShowEmojis(true);
        triggerConfetti();
      }

      // Auto-close after duration
      const timer = setTimeout(() => {
        dismissMutation.mutate(popup.id);
      }, popup.popup_duration * 1000);

      return () => clearTimeout(timer);
    }
  }, [popups, isReseller, currentPopup]);

  const triggerConfetti = () => {
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ["#ff0000", "#ffd700", "#ff69b4"],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ["#00ff00", "#00bfff", "#9400d3"],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    frame();
  };

  const handleDismiss = () => {
    if (currentPopup) {
      dismissMutation.mutate(currentPopup.id);
    }
  };

  if (!currentPopup || !isReseller) return null;

  return (
    <Dialog open={!!currentPopup} onOpenChange={(open) => !open && handleDismiss()}>
      <DialogContent className="max-w-md p-0 overflow-hidden border-2 border-primary/20">
        {/* Floating emojis animation for celebration */}
        <AnimatePresence>
          {showEmojis && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
              {floatingEmojis.map((emoji, index) => (
                <motion.div
                  key={index}
                  initial={{ 
                    y: "100%", 
                    x: `${Math.random() * 100}%`,
                    opacity: 0 
                  }}
                  animate={{ 
                    y: "-100%", 
                    opacity: [0, 1, 1, 0],
                  }}
                  transition={{ 
                    duration: 2 + Math.random(),
                    delay: index * 0.2,
                    repeat: 2,
                  }}
                  className="absolute text-2xl"
                >
                  {emoji}
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Close button */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 z-50 h-8 w-8 rounded-full bg-background/80"
          onClick={handleDismiss}
        >
          <X className="h-4 w-4" />
        </Button>

        {/* Image(s) - Carousel if secondary image exists */}
        {currentPopup.image_url && (
          currentPopup.secondary_image_url ? (
            <Carousel className="w-full">
              <CarouselContent>
                <CarouselItem>
                  <div className="relative aspect-video w-full overflow-hidden bg-muted">
                    <img
                      src={currentPopup.image_url}
                      alt={currentPopup.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </CarouselItem>
                <CarouselItem>
                  <div className="relative aspect-video w-full overflow-hidden bg-muted">
                    <img
                      src={currentPopup.secondary_image_url}
                      alt={`${currentPopup.name} - 2`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </CarouselItem>
              </CarouselContent>
              <CarouselPrevious className="left-2" />
              <CarouselNext className="right-2" />
            </Carousel>
          ) : (
            <div className="relative aspect-video w-full overflow-hidden bg-muted">
              <img
                src={currentPopup.image_url}
                alt={currentPopup.name}
                className="w-full h-full object-cover"
              />
              {currentPopup.show_effects && (
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
              )}
            </div>
          )
        )}

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            {currentPopup.show_effects && (
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              >
                <PartyPopper className="h-6 w-6 text-primary" />
              </motion.div>
            )}
            <h3 className="text-xl font-bold">{currentPopup.name}</h3>
            {currentPopup.show_effects && (
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              >
                <Sparkles className="h-5 w-5 text-yellow-500" />
              </motion.div>
            )}
          </div>
          
          {currentPopup.subject && (
            <p className="text-muted-foreground font-medium">{currentPopup.subject}</p>
          )}
          
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">
            {currentPopup.body}
          </p>

          <Button 
            onClick={handleDismiss} 
            className="w-full"
            variant="default"
          >
            {currentPopup.show_effects ? "🎉 Got it!" : "Close"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
