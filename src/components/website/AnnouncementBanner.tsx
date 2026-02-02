import { useState } from "react";
import { X, Sparkles, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

interface AnnouncementBannerProps {
  message?: string;
  ctaText?: string;
  ctaLink?: string;
}

export function AnnouncementBanner({ 
  message = "🎉 New! अब और ज़्यादा commission कमाएं - 50% तक!", 
  ctaText = "Learn More",
  ctaLink = "/auth"
}: AnnouncementBannerProps) {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        className="bg-gradient-to-r from-[hsl(270,76%,70%)] via-[hsl(340,82%,71%)] to-[hsl(25,95%,63%)] text-white relative overflow-hidden"
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center gap-3 py-2.5 text-sm">
            <Sparkles className="h-4 w-4 animate-pulse" />
            <span className="font-medium">{message}</span>
            <Link 
              to={ctaLink} 
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:no-underline"
            >
              {ctaText}
              <ArrowRight className="h-3 w-3" />
            </Link>
            <button 
              onClick={() => setIsVisible(false)}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-white/20 rounded-full transition-colors"
              aria-label="Close announcement"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
