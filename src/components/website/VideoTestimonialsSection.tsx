import { useState, useRef } from "react";
import { VideoTestimonial } from "@/hooks/useWebsiteContent";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Play, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VideoTestimonialsSectionProps {
  videos: VideoTestimonial[];
}

// Extract YouTube video ID from URL
function getYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export function VideoTestimonialsSection({ videos }: VideoTestimonialsSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  if (!videos || videos.length === 0) {
    return null;
  }

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 300;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section className="py-20 bg-[hsl(40,20%,97%)]">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-white border border-gray-200 rounded-full px-4 py-2 mb-4 shadow-sm">
            <Youtube className="h-4 w-4 text-red-500" />
            <span className="text-sm font-medium text-gray-600">Video Testimonials</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
            Watch their <span className="text-[hsl(340,82%,71%)]">success stories</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            हमारे partners से सुनें उनकी success story
          </p>
        </motion.div>

        <div className="relative">
          {/* Scroll Buttons */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll("left")}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white shadow-lg border-gray-200 -translate-x-1/2 hidden md:flex hover:bg-gray-50"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll("right")}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white shadow-lg border-gray-200 translate-x-1/2 hidden md:flex hover:bg-gray-50"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>

          {/* Videos Carousel */}
          <div
            ref={scrollRef}
            className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth pb-4"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {videos.map((video, index) => {
              const videoId = getYouTubeId(video.youtube_url);
              const isPlaying = playingId === video.id;

              return (
                <motion.div
                  key={video.id || index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="flex-shrink-0 w-64 md:w-72"
                >
                  <div className="bg-white rounded-2xl overflow-hidden shadow-lg border border-gray-100 hover:shadow-xl transition-shadow">
                    {/* Video Container - Shorts aspect ratio */}
                    <div className="aspect-[9/16] relative bg-gray-900">
                      {isPlaying && videoId ? (
                        <iframe
                          src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                          className="w-full h-full"
                          allow="autoplay; encrypted-media"
                          allowFullScreen
                        />
                      ) : (
                        <div
                          className="w-full h-full relative cursor-pointer group"
                          onClick={() => setPlayingId(video.id)}
                        >
                          {/* Thumbnail */}
                          {videoId && (
                            <img
                              src={`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`}
                              alt={video.title}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                              }}
                            />
                          )}
                          {/* Play Button Overlay */}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
                            <div className="w-16 h-16 rounded-full bg-red-600 flex items-center justify-center group-hover:scale-110 transition-transform shadow-xl">
                              <Play className="h-8 w-8 text-white fill-current ml-1" />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    {/* Title */}
                    <div className="p-4">
                      <p className="font-semibold text-gray-900 text-sm line-clamp-2">
                        {video.title}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
