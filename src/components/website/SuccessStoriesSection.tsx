import { SuccessStory } from "@/hooks/useWebsiteContent";
import { motion } from "framer-motion";
import { IndianRupee, User, Quote } from "lucide-react";

interface SuccessStoriesSectionProps {
  stories: SuccessStory[];
}

const cardColors = [
  "partner-card-pink",
  "partner-card-green", 
  "partner-card-yellow",
  "partner-card-blue",
  "partner-card-purple",
  "partner-card-orange",
];

export function SuccessStoriesSection({ stories }: SuccessStoriesSectionProps) {
  if (!stories || stories.length === 0) {
    return null;
  }

  return (
    <section id="success-stories" className="py-20 bg-[hsl(40,20%,97%)]">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
            हमारे <span className="text-[hsl(340,82%,71%)]">सफल</span> पार्टनर्स
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            देखें कैसे हमारे partners हर महीने लाखों कमा रहे हैं
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
          {stories.map((story, index) => (
            <motion.div
              key={story.id || index}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.03 }}
              whileHover={{ scale: 1.03, y: -5 }}
              className={`${cardColors[index % cardColors.length]} rounded-2xl overflow-hidden border-2 hover:shadow-xl transition-all cursor-pointer group`}
            >
              {/* Photo */}
              <div className="aspect-square relative overflow-hidden bg-white/30">
                {story.photo_url ? (
                  <img
                    src={story.photo_url}
                    alt={story.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User className="w-16 h-16 text-gray-400" />
                  </div>
                )}
                
                {/* Earnings Badge - Overlay */}
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="bg-white/95 backdrop-blur-sm rounded-full py-2 px-4 shadow-lg flex items-center justify-center gap-1.5">
                    <IndianRupee className="h-4 w-4 text-[hsl(142,69%,58%)]" />
                    <span className="font-extrabold text-gray-900">{story.earnings}</span>
                  </div>
                </div>
              </div>
              
              {/* Info */}
              <div className="p-4">
                <h3 className="font-bold text-gray-900 truncate mb-1">
                  {story.name}
                </h3>
                {story.testimonial && (
                  <div className="flex items-start gap-1.5">
                    <Quote className="h-3 w-3 text-gray-400 shrink-0 mt-1" />
                    <p className="text-xs text-gray-600 line-clamp-2 italic">
                      {story.testimonial}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
