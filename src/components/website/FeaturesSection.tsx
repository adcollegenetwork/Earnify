import { FeaturesContent } from "@/hooks/useWebsiteContent";
import { motion } from "framer-motion";
import { TrendingUp, Home, Wallet, Zap, Shield, Clock, Users, Gift } from "lucide-react";

interface FeaturesSectionProps {
  content: FeaturesContent;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  TrendingUp,
  Home,
  Wallet,
  Zap,
  Shield,
  Clock,
  Users,
  Gift,
};

export function FeaturesSection({ content }: FeaturesSectionProps) {
  return (
    <section id="features" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            {content.title || "हमारे साथ क्यों जुड़ें?"}
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Earnify आपको सफल होने के लिए सभी tools और support प्रदान करता है
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(content.items || []).map((feature, index) => {
            const Icon = iconMap[feature.icon] || TrendingUp;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-card rounded-2xl p-6 shadow-lg border hover:shadow-xl transition-all"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center mb-5">
                  <Icon className="w-7 h-7 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
