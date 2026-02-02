import { FeaturesContent } from "@/hooks/useWebsiteContent";
import { motion } from "framer-motion";
import { TrendingUp, Home, Wallet, Zap, Shield, Clock, Users, Gift, Headphones, BookOpen } from "lucide-react";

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
  Headphones,
  BookOpen,
};

const defaultFeatures = [
  { icon: "TrendingUp", title: "High Profit Margins", description: "Earn up to 50% commission on every sale you make" },
  { icon: "Home", title: "Work from Home", description: "No office required - work from anywhere, anytime" },
  { icon: "Wallet", title: "Quick Payouts", description: "Get paid weekly directly to your bank account" },
  { icon: "Zap", title: "No Investment", description: "Start for free - zero joining or monthly fees" },
  { icon: "Shield", title: "Secure Platform", description: "Your earnings and data are 100% protected" },
  { icon: "Headphones", title: "24/7 Support", description: "Our team is always here to help you succeed" },
  { icon: "BookOpen", title: "Free Training", description: "Access comprehensive training materials and guides" },
  { icon: "Gift", title: "Bonus Rewards", description: "Earn extra incentives for top performance" },
];

const featureColors = [
  "bg-[hsl(340,82%,71%)]",
  "bg-[hsl(142,69%,58%)]",
  "bg-[hsl(213,94%,68%)]",
  "bg-[hsl(48,96%,53%)]",
  "bg-[hsl(270,76%,70%)]",
  "bg-[hsl(25,95%,63%)]",
  "bg-[hsl(340,82%,71%)]",
  "bg-[hsl(142,69%,58%)]",
];

export function FeaturesSection({ content }: FeaturesSectionProps) {
  const features = content.items?.length > 0 ? content.items : defaultFeatures;

  return (
    <section id="features" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
            Why partners <span className="text-[hsl(213,94%,68%)]">love</span> us
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Everything you need to build a successful earning journey
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = iconMap[feature.icon] || TrendingUp;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                whileHover={{ y: -8, scale: 1.02 }}
                className="bg-[hsl(40,20%,97%)] rounded-2xl p-6 border border-gray-100 hover:shadow-xl hover:border-gray-200 transition-all cursor-pointer group"
              >
                <div className={`w-14 h-14 ${featureColors[index % featureColors.length]} rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform shadow-lg`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">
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
