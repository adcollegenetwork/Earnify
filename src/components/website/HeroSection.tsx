import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useBranding } from "@/hooks/useBranding";
import { HeroContent, SuccessStory } from "@/hooks/useWebsiteContent";
import { ArrowRight, Star, Users, IndianRupee } from "lucide-react";
import { motion } from "framer-motion";

interface HeroSectionProps {
  content: HeroContent;
  stories?: SuccessStory[];
}

const cardColors = [
  "partner-card-pink",
  "partner-card-green", 
  "partner-card-yellow",
  "partner-card-blue",
  "partner-card-purple",
  "partner-card-orange",
];

export function HeroSection({ content, stories = [] }: HeroSectionProps) {
  const { data: branding } = useBranding();
  const [searchParams] = useSearchParams();
  
  // Store referral code from URL to sessionStorage
  useEffect(() => {
    const refCode = searchParams.get("ref");
    if (refCode) {
      sessionStorage.setItem("referralCode", refCode);
    }
  }, [searchParams]);
  
  // Take first 4 stories for hero cards
  const heroStories = stories.slice(0, 4);

  return (
    <section className="relative min-h-screen flex items-center bg-[hsl(40,20%,97%)] overflow-hidden pt-20">
      {/* Subtle Background Pattern */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-20 right-1/4 w-72 h-72 bg-[hsl(340,82%,71%,0.1)] rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-1/4 w-96 h-96 bg-[hsl(213,94%,68%,0.1)] rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10 py-12">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Side - Text Content */}
          <div className="order-2 lg:order-1">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 bg-white border border-gray-200 rounded-full px-4 py-2 mb-6 shadow-sm"
            >
              <Star className="h-4 w-4 text-[hsl(48,96%,53%)] fill-[hsl(48,96%,53%)]" />
              <span className="text-gray-600 text-sm font-medium">
                Trusted by 500+ Partners
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 mb-6 leading-tight tracking-tight"
            >
              {content.headline || "Your All-in-One"}{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[hsl(340,82%,71%)] to-[hsl(25,95%,63%)]">
                Earning Platform
              </span>
            </motion.h1>

            {/* Subheadline */}
            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg md:text-xl text-gray-600 mb-8 max-w-lg leading-relaxed"
            >
              {content.subheadline || "Digital Products बेचकर घर बैठे ₹50,000 - ₹2,00,000 हर महीने कमाएं"}
            </motion.p>

            {/* Stats Badges */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="flex flex-wrap gap-4 mb-8"
            >
              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-4 py-2 shadow-sm">
                <Users className="h-4 w-4 text-[hsl(213,94%,68%)]" />
                <span className="text-sm font-medium text-gray-700">500+ Active Partners</span>
              </div>
              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-4 py-2 shadow-sm">
                <IndianRupee className="h-4 w-4 text-[hsl(142,69%,58%)]" />
                <span className="text-sm font-medium text-gray-700">₹1Cr+ Paid Out</span>
              </div>
            </motion.div>

            {/* CTA Button */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <Button
                size="lg"
                asChild
                className="bg-gray-900 hover:bg-gray-800 text-white text-lg px-8 py-6 rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all"
              >
                <Link to="/auth" className="flex items-center gap-2">
                  🚀 {content.cta_text || "Start Earning Now"}
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="text-lg px-8 py-6 rounded-full border-2"
              >
                <a href="#features">Learn More</a>
              </Button>
            </motion.div>
          </div>

          {/* Right Side - Floating Partner Cards */}
          <div className="order-1 lg:order-2 relative">
            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto lg:mx-0 lg:ml-auto">
              {heroStories.length > 0 ? (
                heroStories.map((story, index) => (
                  <motion.div
                    key={story.id || index}
                    initial={{ opacity: 0, scale: 0.8, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 + index * 0.1 }}
                    className={`${cardColors[index % cardColors.length]} rounded-2xl p-4 border-2 ${
                      index % 2 === 0 ? 'animate-float' : 'animate-float-delayed'
                    }`}
                  >
                    <div className="aspect-square rounded-xl bg-white/50 mb-3 overflow-hidden">
                      {story.photo_url ? (
                        <img 
                          src={story.photo_url} 
                          alt={story.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                          <Users className="w-10 h-10 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm truncate">{story.name}</h3>
                    <p className="text-[hsl(142,69%,58%)] font-extrabold text-lg">{story.earnings}</p>
                  </motion.div>
                ))
              ) : (
                // Placeholder cards when no stories
                [...Array(4)].map((_, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.8, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 + index * 0.1 }}
                    className={`${cardColors[index % cardColors.length]} rounded-2xl p-4 border-2 ${
                      index % 2 === 0 ? 'animate-float' : 'animate-float-delayed'
                    }`}
                  >
                    <div className="aspect-square rounded-xl bg-white/50 mb-3 flex items-center justify-center">
                      <Users className="w-10 h-10 text-gray-400" />
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm">Partner {index + 1}</h3>
                    <p className="text-[hsl(142,69%,58%)] font-extrabold text-lg">₹{(50 + index * 30)}K/m</p>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
