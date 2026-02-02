import { HowToEarnContent } from "@/hooks/useWebsiteContent";
import { motion } from "framer-motion";
import { CheckCircle, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface HowToEarnSectionProps {
  content: HowToEarnContent;
}

const defaultSteps = [
  { step: 1, title: "Create Free Account", description: "Sign up in 2 minutes - no payment or experience required" },
  { step: 2, title: "Get Your Unique Link", description: "Receive your personal referral link and marketing materials" },
  { step: 3, title: "Share with Your Network", description: "Promote products through WhatsApp, social media, or in person" },
  { step: 4, title: "Earn Commissions", description: "Get paid weekly directly to your bank account" },
];

export function HowToEarnSection({ content }: HowToEarnSectionProps) {
  const steps = content.steps?.length > 0 ? content.steps : defaultSteps;

  return (
    <section className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
            {content.title || "Start earning in"} <span className="text-[hsl(25,95%,63%)]">4 simple steps</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Simple steps में शुरू करें अपनी earning journey
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-[hsl(40,20%,97%)] rounded-2xl p-6 border border-gray-100 hover:shadow-lg transition-all relative overflow-hidden group"
              >
                {/* Step Number Background */}
                <div className="absolute -right-4 -top-4 text-8xl font-extrabold text-gray-100 group-hover:text-[hsl(25,95%,63%,0.1)] transition-colors">
                  {step.step}
                </div>
                
                <div className="relative z-10">
                  <div className="w-10 h-10 rounded-full bg-[hsl(25,95%,63%)] text-white flex items-center justify-center font-bold text-lg mb-4 shadow-lg">
                    {step.step}
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                    {step.title}
                  </h3>
                  <p className="text-gray-600">
                    {step.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mt-12"
          >
            <Button
              size="lg"
              asChild
              className="bg-gray-900 hover:bg-gray-800 text-white rounded-full px-8"
            >
              <Link to="/auth" className="flex items-center gap-2">
                Get Started Now
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
