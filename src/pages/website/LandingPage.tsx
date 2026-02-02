import { useEffect } from "react";
import { useWebsiteContent } from "@/hooks/useWebsiteContent";
import { useBranding } from "@/hooks/useBranding";
import { WebsiteNavbar } from "@/components/website/WebsiteNavbar";
import { HeroSection } from "@/components/website/HeroSection";
import { AboutSection } from "@/components/website/AboutSection";
import { FeaturesSection } from "@/components/website/FeaturesSection";
import { SuccessStoriesSection } from "@/components/website/SuccessStoriesSection";
import { VideoTestimonialsSection } from "@/components/website/VideoTestimonialsSection";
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

    return () => {
      document.title = branding?.businessName || "Partner Portal";
    };
  }, [branding]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!content) {
    return null;
  }

  return (
    <div className="min-h-screen">
      <WebsiteNavbar />
      
      <main>
        <HeroSection content={content.hero} />
        <AboutSection content={content.about} />
        <FeaturesSection content={content.features} />
        <SuccessStoriesSection stories={content.success_stories.stories} />
        <VideoTestimonialsSection videos={content.video_testimonials.videos} />
        <HowToEarnSection content={content.how_to_earn} />
        <FAQSection content={content.faq} />
        <ContactSection content={content.contact} />
      </main>

      <WebsiteFooter />
    </div>
  );
}
