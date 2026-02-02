import { SuccessStory } from "@/hooks/useWebsiteContent";
import { motion } from "framer-motion";
import { IndianRupee, User } from "lucide-react";

interface SuccessStoriesSectionProps {
  stories: SuccessStory[];
}

export function SuccessStoriesSection({ stories }: SuccessStoriesSectionProps) {
  if (!stories || stories.length === 0) {
    return null;
  }

  return (
    <section id="success-stories" className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            हमारे सफल पार्टनर्स
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            देखें कैसे हमारे partners हर महीने लाखों कमा रहे हैं
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {stories.map((story, index) => (
            <motion.div
              key={story.id || index}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.05, y: -5 }}
              className="bg-card rounded-xl overflow-hidden shadow-lg border hover:shadow-xl transition-all"
            >
              {/* Photo */}
              <div className="aspect-square relative overflow-hidden bg-muted">
                {story.photo_url ? (
                  <img
                    src={story.photo_url}
                    alt={story.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User className="w-12 h-12 text-muted-foreground" />
                  </div>
                )}
                {/* Earnings Badge */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-primary/90 to-transparent py-3 px-2">
                  <div className="flex items-center justify-center gap-1 text-white font-bold text-sm">
                    <IndianRupee className="h-4 w-4" />
                    {story.earnings}
                  </div>
                </div>
              </div>
              
              {/* Name */}
              <div className="p-3 text-center">
                <p className="font-medium text-foreground text-sm truncate">
                  {story.name}
                </p>
                {story.testimonial && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    "{story.testimonial}"
                  </p>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
