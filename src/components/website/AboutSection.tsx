import { AboutContent } from "@/hooks/useWebsiteContent";
import { motion } from "framer-motion";
import { CheckCircle } from "lucide-react";

interface AboutSectionProps {
  content: AboutContent;
}

const defaultSteps = [
  { title: "Sign Up Free", description: "Create your account in just 2 minutes - no payment required" },
  { title: "Share & Promote", description: "Get your unique link and share products with your network" },
  { title: "Earn Money", description: "Earn commission on every successful sale you make" },
];

export function AboutSection({ content }: AboutSectionProps) {
  const steps = content.steps?.length > 0 ? content.steps : defaultSteps;

  return (
    <section id="about" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Side - Text */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-6">
              How it <span className="text-[hsl(142,69%,58%)]">works</span>
            </h2>
            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
              {content.description || "हमारा platform आपको digital products बेचने और पैसा कमाने का सबसे आसान तरीका देता है। कोई investment नहीं, कोई experience नहीं - बस अपना network use करें और कमाई शुरू करें।"}
            </p>

            <div className="space-y-6">
              {steps.map((step, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="flex gap-4"
                >
                  <div className="shrink-0">
                    <div className="w-10 h-10 rounded-full bg-[hsl(142,69%,58%,0.1)] flex items-center justify-center">
                      <span className="font-bold text-[hsl(142,69%,58%)]">{index + 1}</span>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 mb-1">{step.title}</h3>
                    <p className="text-gray-600 text-sm">{step.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right Side - Visual */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="bg-gradient-to-br from-[hsl(142,69%,58%,0.1)] to-[hsl(213,94%,68%,0.1)] rounded-3xl p-8 border border-gray-100">
              {/* Stats Card */}
              <div className="bg-white rounded-2xl p-6 shadow-lg mb-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-gray-500">Your Earnings</span>
                  <span className="text-xs bg-[hsl(142,69%,58%,0.1)] text-[hsl(142,69%,58%)] px-2 py-1 rounded-full font-medium">+45% this month</span>
                </div>
                <p className="text-4xl font-extrabold text-gray-900 mb-2">₹87,500</p>
                <div className="flex gap-2 flex-wrap">
                  {["15 Sales", "₹5,833/sale avg", "Top 10%"].map((tag, i) => (
                    <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{tag}</span>
                  ))}
                </div>
              </div>

              {/* Feature List */}
              <div className="space-y-3">
                {["No upfront investment required", "Weekly payouts to your bank", "24/7 support available", "Free training materials"].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm text-gray-700">
                    <CheckCircle className="h-5 w-5 text-[hsl(142,69%,58%)]" />
                    {feature}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
