import { HowToEarnContent } from "@/hooks/useWebsiteContent";
import { motion } from "framer-motion";
import { CheckCircle } from "lucide-react";

interface HowToEarnSectionProps {
  content: HowToEarnContent;
}

export function HowToEarnSection({ content }: HowToEarnSectionProps) {
  if (!content.steps || content.steps.length === 0) {
    return null;
  }

  return (
    <section className="py-20 bg-gradient-to-br from-primary/5 to-primary/10">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            {content.title || "कैसे कमाएं?"}
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Simple steps में शुरू करें अपनी earning journey
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto">
          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-[19px] md:left-1/2 md:-translate-x-px top-0 bottom-0 w-0.5 bg-border" />

            {content.steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: index % 2 === 0 ? -30 : 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className={`relative flex items-start gap-6 mb-8 ${
                  index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
                }`}
              >
                {/* Step Number */}
                <div className="flex-shrink-0 relative z-10">
                  <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg shadow-lg">
                    {step.step}
                  </div>
                </div>

                {/* Content */}
                <div className={`flex-1 md:max-w-[calc(50%-40px)] ${
                  index % 2 === 0 ? "md:text-right md:pr-8" : "md:text-left md:pl-8"
                }`}>
                  <div className="bg-card rounded-xl p-6 shadow-lg border hover:shadow-xl transition-shadow">
                    <h3 className="text-xl font-bold text-foreground mb-2 flex items-center gap-2 md:justify-start">
                      <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 md:hidden" />
                      {step.title}
                    </h3>
                    <p className="text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </div>

                {/* Spacer for alternating layout */}
                <div className="hidden md:block flex-1 md:max-w-[calc(50%-40px)]" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
