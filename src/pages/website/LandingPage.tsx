import { useEffect } from "react";
import { useWebsiteContent } from "@/hooks/useWebsiteContent";
import { useBranding } from "@/hooks/useBranding";
import { AnnouncementBanner } from "@/components/website/AnnouncementBanner";
import { WebsiteNavbar } from "@/components/website/WebsiteNavbar";
import { HeroSection } from "@/components/website/HeroSection";
import { PartnerLogosSection } from "@/components/website/PartnerLogosSection";
import { StatsSection } from "@/components/website/StatsSection";
import { AboutSection } from "@/components/website/AboutSection";
import { ProductsShowcase } from "@/components/website/ProductsShowcase";
import { FeaturesSection } from "@/components/website/FeaturesSection";
import { SuccessStoriesSection } from "@/components/website/SuccessStoriesSection";
import { TextTestimonialsSection } from "@/components/website/TextTestimonialsSection";
import { VideoTestimonialsSection } from "@/components/website/VideoTestimonialsSection";
import { EarningsCalculator } from "@/components/website/EarningsCalculator";
import { HowToEarnSection } from "@/components/website/HowToEarnSection";
import { FAQSection } from "@/components/website/FAQSection";
import { ContactSection } from "@/components/website/ContactSection";
import { WebsiteFooter } from "@/components/website/WebsiteFooter";
import { Loader2 } from "lucide-react";

export default function LandingPage() {
  const { data: content, isLoading } = useWebsiteContent();
  const { data: branding } = useBranding();

  // Update document title with branding
  useEffect(() => {
    document.title = `${branding?.businessName || "Earnify"} - ${branding?.tagline || "घर बैठे लाखों कमाएं"}`;
    
    // Update favicon if available
    if (branding?.faviconUrl) {
      const link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
      if (link) {
        link.href = branding.faviconUrl;
      }
    }

    // Add website-page class to body for specific styling
    document.body.classList.add('website-page');

    return () => {
      document.title = branding?.businessName || "Partner Portal";
      document.body.classList.remove('website-page');
    };
  }, [branding]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[hsl(40,20%,97%)]">
        <Loader2 className="h-8 w-8 animate-spin text-gray-900" />
      </div>
    );
  }

  if (!content) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[hsl(40,20%,97%)]">
      {/* Announcement Banner */}
      <AnnouncementBanner />
      
      {/* Navigation */}
      <WebsiteNavbar />
      
      <main>
        {/* 1. Hero Section - Split layout with floating cards */}
        <HeroSection content={content.hero} stories={content.success_stories.stories} />
        
        {/* 2. Partner Logos Marquee */}
        <PartnerLogosSection />
        
        {/* 3. Stats Section - Big numbers */}
        <StatsSection />
        
        {/* 4. About / How It Works */}
        <AboutSection content={content.about} />
        
        {/* 5. Products You Can Sell */}
        <ProductsShowcase />
        
        {/* 6. Features / Benefits */}
        <FeaturesSection content={content.features} />
        
        {/* 7. Success Stories Grid */}
        <SuccessStoriesSection stories={content.success_stories.stories} />
        
        {/* 8. Text Testimonials */}
        <TextTestimonialsSection />
        
        {/* 9. Video Testimonials */}
        <VideoTestimonialsSection videos={content.video_testimonials.videos} />
        
        {/* 10. Earnings Calculator */}
        <EarningsCalculator />
        
        {/* 11. How to Earn */}
        <HowToEarnSection content={content.how_to_earn} />
        
        {/* 12. FAQ */}
        <FAQSection content={content.faq} />
        
        {/* 13. Contact */}
        <ContactSection content={content.contact} />
      </main>

      {/* Footer */}
      <WebsiteFooter />
    </div>
  );
}
