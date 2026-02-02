import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Calculator, ArrowRight, TrendingUp } from "lucide-react";

const priceRanges = [
  { label: "₹500-1000", value: 750, commission: 0.30 },
  { label: "₹1000-2000", value: 1500, commission: 0.35 },
  { label: "₹2000-5000", value: 3500, commission: 0.40 },
  { label: "₹5000+", value: 7500, commission: 0.45 },
];

export function EarningsCalculator() {
  const [referrals, setReferrals] = useState(25);
  const [selectedRange, setSelectedRange] = useState(1);

  const selectedPrice = priceRanges[selectedRange];
  const monthlyEarnings = Math.round(referrals * selectedPrice.value * selectedPrice.commission);
  const yearlyEarnings = monthlyEarnings * 12;

  return (
    <section className="py-20 bg-gradient-to-br from-[hsl(160,45%,22%)] via-[hsl(160,40%,18%)] to-[hsl(160,50%,15%)] text-white">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-2 mb-4">
            <Calculator className="h-4 w-4 text-[hsl(47,95%,62%)]" />
            <span className="text-sm font-medium">Earnings Calculator</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold mb-4">
            See how much <span className="text-[hsl(47,95%,62%)]">you could earn</span>
          </h2>
          <p className="text-white/70 max-w-xl mx-auto">
            Calculate your potential monthly earnings based on referrals
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto"
        >
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 border border-white/20">
            {/* Referrals Slider */}
            <div className="mb-8">
              <label className="block text-sm font-medium mb-4 text-white/80">
                How many referrals per month?
              </label>
              <div className="px-2">
                <Slider
                  value={[referrals]}
                  onValueChange={(value) => setReferrals(value[0])}
                  min={5}
                  max={100}
                  step={5}
                  className="mb-3"
                />
              </div>
              <div className="flex justify-between text-sm text-white/60">
                <span>5</span>
                <span className="text-lg font-bold text-[hsl(47,95%,62%)]">{referrals} referrals</span>
                <span>100</span>
              </div>
            </div>

            {/* Price Range Selection */}
            <div className="mb-8">
              <label className="block text-sm font-medium mb-4 text-white/80">
                Average order value:
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {priceRanges.map((range, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedRange(index)}
                    className={`py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                      selectedRange === index
                        ? "bg-[hsl(47,95%,62%)] text-gray-900"
                        : "bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Results */}
            <div className="bg-white/5 rounded-2xl p-6 text-center border border-white/10">
              <p className="text-sm text-white/60 mb-2">Estimated Monthly Earnings</p>
              <div className="flex items-center justify-center gap-2 mb-1">
                <TrendingUp className="h-6 w-6 text-[hsl(142,69%,58%)]" />
                <span className="text-4xl md:text-5xl font-extrabold text-[hsl(47,95%,62%)]">
                  ₹{monthlyEarnings.toLocaleString('en-IN')}
                </span>
              </div>
              <p className="text-white/50 text-sm mb-6">
                That's ₹{yearlyEarnings.toLocaleString('en-IN')} per year!
              </p>
              
              <Button
                size="lg"
                asChild
                className="bg-[hsl(47,95%,62%)] hover:bg-[hsl(47,95%,55%)] text-gray-900 font-bold rounded-full px-8"
              >
                <Link to="/auth" className="flex items-center gap-2">
                  Start Earning This Amount
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
