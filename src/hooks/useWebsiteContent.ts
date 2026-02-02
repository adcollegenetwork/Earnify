import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface HeroContent {
  headline: string;
  subheadline: string;
  cta_text: string;
  background_image?: string;
  stats: Array<{ value: string; label: string }>;
}

export interface AboutContent {
  title: string;
  description: string;
  steps: Array<{ title: string; description: string }>;
}

export interface SuccessStory {
  id: string;
  photo_url: string;
  name: string;
  earnings: string;
  testimonial?: string;
}

export interface VideoTestimonial {
  id: string;
  youtube_url: string;
  title: string;
}

export interface Feature {
  icon: string;
  title: string;
  description: string;
}

export interface FeaturesContent {
  title: string;
  items: Feature[];
}

export interface HowToEarnContent {
  title: string;
  steps: Array<{ step: number; title: string; description: string }>;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface FAQContent {
  title: string;
  items: FAQItem[];
}

export interface ContactContent {
  title: string;
  whatsapp: string;
  email: string;
  phone: string;
  address: string;
  social: {
    facebook?: string;
    instagram?: string;
    youtube?: string;
    telegram?: string;
  };
}

export interface WebsiteContent {
  hero: HeroContent;
  about: AboutContent;
  success_stories: { stories: SuccessStory[] };
  video_testimonials: { videos: VideoTestimonial[] };
  features: FeaturesContent;
  how_to_earn: HowToEarnContent;
  faq: FAQContent;
  contact: ContactContent;
}

export function useWebsiteContent() {
  return useQuery({
    queryKey: ["website-content"],
    queryFn: async (): Promise<WebsiteContent> => {
      const { data, error } = await supabase
        .from("website_content")
        .select("section_key, content")
        .eq("is_active", true)
        .order("sort_order");

      if (error) throw error;

      const contentMap: Record<string, any> = {};
      data?.forEach((item) => {
        contentMap[item.section_key] = item.content;
      });

      return {
        hero: contentMap.hero || { headline: "", subheadline: "", cta_text: "", stats: [] },
        about: contentMap.about || { title: "", description: "", steps: [] },
        success_stories: contentMap.success_stories || { stories: [] },
        video_testimonials: contentMap.video_testimonials || { videos: [] },
        features: contentMap.features || { title: "", items: [] },
        how_to_earn: contentMap.how_to_earn || { title: "", steps: [] },
        faq: contentMap.faq || { title: "", items: [] },
        contact: contentMap.contact || { title: "", whatsapp: "", email: "", phone: "", address: "", social: {} },
      };
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
}

export function useUpdateWebsiteContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ sectionKey, content }: { sectionKey: string; content: any }) => {
      const { error } = await supabase
        .from("website_content")
        .update({ content, updated_at: new Date().toISOString() })
        .eq("section_key", sectionKey);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-content"] });
    },
  });
}
