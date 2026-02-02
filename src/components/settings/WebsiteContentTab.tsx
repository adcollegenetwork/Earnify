import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Globe, 
  Eye, 
  Save, 
  Plus, 
  Trash2, 
  Upload,
  Loader2,
  ExternalLink,
  Image,
  Video,
  HelpCircle,
  MessageSquare,
  Users,
} from "lucide-react";
import { toast } from "sonner";

interface WebsiteSection {
  id: string;
  section_key: string;
  content: any;
  is_active: boolean;
  sort_order: number;
}

export function WebsiteContentTab() {
  const queryClient = useQueryClient();
  const [activeSection, setActiveSection] = useState("hero");

  const { data: sections = [], isLoading } = useQuery({
    queryKey: ["website-content-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("website_content")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data as WebsiteSection[];
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ sectionKey, content }: { sectionKey: string; content: any }) => {
      const { error } = await supabase
        .from("website_content")
        .update({ content, updated_at: new Date().toISOString() })
        .eq("section_key", sectionKey);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-content-admin"] });
      queryClient.invalidateQueries({ queryKey: ["website-content"] });
      toast.success("Section updated successfully!");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update section");
    },
  });

  const getSectionContent = (key: string) => {
    const section = sections.find((s) => s.section_key === key);
    return section?.content || {};
  };

  const handleSave = (sectionKey: string, content: any) => {
    updateMutation.mutate({ sectionKey, content });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <TabsContent value="website" className="space-y-6 animate-fade-in">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-primary" />
                Website Content Manager
              </CardTitle>
              <CardDescription>
                Manage your public landing page content
              </CardDescription>
            </div>
            <Button variant="outline" asChild>
              <a href="/website" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Preview Website
                <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeSection} onValueChange={setActiveSection}>
            <TabsList className="grid grid-cols-4 lg:grid-cols-8 mb-6">
              <TabsTrigger value="hero">Hero</TabsTrigger>
              <TabsTrigger value="about">About</TabsTrigger>
              <TabsTrigger value="features">Features</TabsTrigger>
              <TabsTrigger value="success_stories">
                <Users className="h-3 w-3 mr-1" />
                Stories
              </TabsTrigger>
              <TabsTrigger value="video_testimonials">
                <Video className="h-3 w-3 mr-1" />
                Videos
              </TabsTrigger>
              <TabsTrigger value="how_to_earn">How To</TabsTrigger>
              <TabsTrigger value="faq">
                <HelpCircle className="h-3 w-3 mr-1" />
                FAQ
              </TabsTrigger>
              <TabsTrigger value="contact">
                <MessageSquare className="h-3 w-3 mr-1" />
                Contact
              </TabsTrigger>
            </TabsList>

            <HeroEditor content={getSectionContent("hero")} onSave={(c) => handleSave("hero", c)} isPending={updateMutation.isPending} />
            <AboutEditor content={getSectionContent("about")} onSave={(c) => handleSave("about", c)} isPending={updateMutation.isPending} />
            <FeaturesEditor content={getSectionContent("features")} onSave={(c) => handleSave("features", c)} isPending={updateMutation.isPending} />
            <SuccessStoriesEditor content={getSectionContent("success_stories")} onSave={(c) => handleSave("success_stories", c)} isPending={updateMutation.isPending} />
            <VideoTestimonialsEditor content={getSectionContent("video_testimonials")} onSave={(c) => handleSave("video_testimonials", c)} isPending={updateMutation.isPending} />
            <HowToEarnEditor content={getSectionContent("how_to_earn")} onSave={(c) => handleSave("how_to_earn", c)} isPending={updateMutation.isPending} />
            <FAQEditor content={getSectionContent("faq")} onSave={(c) => handleSave("faq", c)} isPending={updateMutation.isPending} />
            <ContactEditor content={getSectionContent("contact")} onSave={(c) => handleSave("contact", c)} isPending={updateMutation.isPending} />
          </Tabs>
        </CardContent>
      </Card>
    </TabsContent>
  );
}

// Hero Editor
function HeroEditor({ content, onSave, isPending }: { content: any; onSave: (c: any) => void; isPending: boolean }) {
  const [data, setData] = useState(content);

  const handleStatChange = (index: number, field: string, value: string) => {
    const newStats = [...(data.stats || [])];
    newStats[index] = { ...newStats[index], [field]: value };
    setData({ ...data, stats: newStats });
  };

  return (
    <TabsContent value="hero" className="space-y-4">
      <div className="grid gap-4">
        <div className="space-y-2">
          <Label>Headline</Label>
          <Input value={data.headline || ""} onChange={(e) => setData({ ...data, headline: e.target.value })} placeholder="घर बैठे लाखों कमाएं" />
        </div>
        <div className="space-y-2">
          <Label>Subheadline</Label>
          <Input value={data.subheadline || ""} onChange={(e) => setData({ ...data, subheadline: e.target.value })} placeholder="Digital Products बेचकर अपना Business शुरू करें" />
        </div>
        <div className="space-y-2">
          <Label>CTA Button Text</Label>
          <Input value={data.cta_text || ""} onChange={(e) => setData({ ...data, cta_text: e.target.value })} placeholder="अभी Join करें - FREE" />
        </div>
        <div className="space-y-2">
          <Label>Stats (Trust Badges)</Label>
          <div className="grid grid-cols-3 gap-3">
            {(data.stats || []).map((stat: any, index: number) => (
              <div key={index} className="flex gap-2">
                <Input value={stat.value || ""} onChange={(e) => handleStatChange(index, "value", e.target.value)} placeholder="500+" className="w-24" />
                <Input value={stat.label || ""} onChange={(e) => handleStatChange(index, "label", e.target.value)} placeholder="Partners" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <Button onClick={() => onSave(data)} disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
        Save Hero
      </Button>
    </TabsContent>
  );
}

// About Editor
function AboutEditor({ content, onSave, isPending }: { content: any; onSave: (c: any) => void; isPending: boolean }) {
  const [data, setData] = useState(content);

  const handleStepChange = (index: number, field: string, value: string) => {
    const newSteps = [...(data.steps || [])];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setData({ ...data, steps: newSteps });
  };

  return (
    <TabsContent value="about" className="space-y-4">
      <div className="grid gap-4">
        <div className="space-y-2">
          <Label>Section Title</Label>
          <Input value={data.title || ""} onChange={(e) => setData({ ...data, title: e.target.value })} placeholder="Earnify क्या है?" />
        </div>
        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea value={data.description || ""} onChange={(e) => setData({ ...data, description: e.target.value })} rows={4} />
        </div>
        <div className="space-y-2">
          <Label>3-Step Process</Label>
          {(data.steps || []).map((step: any, index: number) => (
            <div key={index} className="flex gap-2 items-start">
              <Badge variant="outline" className="mt-2">{index + 1}</Badge>
              <Input value={step.title || ""} onChange={(e) => handleStepChange(index, "title", e.target.value)} placeholder="Step title" className="w-40" />
              <Input value={step.description || ""} onChange={(e) => handleStepChange(index, "description", e.target.value)} placeholder="Step description" className="flex-1" />
            </div>
          ))}
        </div>
      </div>
      <Button onClick={() => onSave(data)} disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
        Save About
      </Button>
    </TabsContent>
  );
}

// Features Editor
function FeaturesEditor({ content, onSave, isPending }: { content: any; onSave: (c: any) => void; isPending: boolean }) {
  const [data, setData] = useState(content);

  const handleItemChange = (index: number, field: string, value: string) => {
    const newItems = [...(data.items || [])];
    newItems[index] = { ...newItems[index], [field]: value };
    setData({ ...data, items: newItems });
  };

  const addItem = () => {
    const newItems = [...(data.items || []), { icon: "Zap", title: "", description: "" }];
    setData({ ...data, items: newItems });
  };

  const removeItem = (index: number) => {
    const newItems = (data.items || []).filter((_: any, i: number) => i !== index);
    setData({ ...data, items: newItems });
  };

  return (
    <TabsContent value="features" className="space-y-4">
      <div className="grid gap-4">
        <div className="space-y-2">
          <Label>Section Title</Label>
          <Input value={data.title || ""} onChange={(e) => setData({ ...data, title: e.target.value })} />
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Features</Label>
            <Button variant="outline" size="sm" onClick={addItem}><Plus className="h-3 w-3 mr-1" /> Add</Button>
          </div>
          {(data.items || []).map((item: any, index: number) => (
            <div key={index} className="flex gap-2 items-start p-3 border rounded-lg">
              <Input value={item.icon || ""} onChange={(e) => handleItemChange(index, "icon", e.target.value)} placeholder="Icon" className="w-28" />
              <Input value={item.title || ""} onChange={(e) => handleItemChange(index, "title", e.target.value)} placeholder="Title" className="w-40" />
              <Input value={item.description || ""} onChange={(e) => handleItemChange(index, "description", e.target.value)} placeholder="Description" className="flex-1" />
              <Button variant="ghost" size="icon" onClick={() => removeItem(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          ))}
        </div>
      </div>
      <Button onClick={() => onSave(data)} disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
        Save Features
      </Button>
    </TabsContent>
  );
}

// Success Stories Editor
function SuccessStoriesEditor({ content, onSave, isPending }: { content: any; onSave: (c: any) => void; isPending: boolean }) {
  const [data, setData] = useState(content);

  const handleStoryChange = (index: number, field: string, value: string) => {
    const newStories = [...(data.stories || [])];
    newStories[index] = { ...newStories[index], [field]: value };
    setData({ ...data, stories: newStories });
  };

  const addStory = () => {
    const newStories = [...(data.stories || []), { id: Date.now().toString(), photo_url: "", name: "", earnings: "", testimonial: "" }];
    setData({ ...data, stories: newStories });
  };

  const removeStory = (index: number) => {
    const newStories = (data.stories || []).filter((_: any, i: number) => i !== index);
    setData({ ...data, stories: newStories });
  };

  return (
    <TabsContent value="success_stories" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium">Success Stories</h3>
          <p className="text-sm text-muted-foreground">Add partner photos with their earnings</p>
        </div>
        <Button variant="outline" size="sm" onClick={addStory}><Plus className="h-3 w-3 mr-1" /> Add Story</Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
        {(data.stories || []).map((story: any, index: number) => (
          <div key={story.id || index} className="flex gap-3 p-3 border rounded-lg">
            <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
              {story.photo_url ? (
                <img src={story.photo_url} alt={story.name} className="w-full h-full object-cover" />
              ) : (
                <Image className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <Input value={story.photo_url || ""} onChange={(e) => handleStoryChange(index, "photo_url", e.target.value)} placeholder="Photo URL" className="text-xs" />
              <div className="flex gap-2">
                <Input value={story.name || ""} onChange={(e) => handleStoryChange(index, "name", e.target.value)} placeholder="Name" />
                <Input value={story.earnings || ""} onChange={(e) => handleStoryChange(index, "earnings", e.target.value)} placeholder="₹50K/mo" className="w-28" />
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => removeStory(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
        ))}
      </div>
      <Button onClick={() => onSave(data)} disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
        Save Stories
      </Button>
    </TabsContent>
  );
}

// Video Testimonials Editor
function VideoTestimonialsEditor({ content, onSave, isPending }: { content: any; onSave: (c: any) => void; isPending: boolean }) {
  const [data, setData] = useState(content);

  const handleVideoChange = (index: number, field: string, value: string) => {
    const newVideos = [...(data.videos || [])];
    newVideos[index] = { ...newVideos[index], [field]: value };
    setData({ ...data, videos: newVideos });
  };

  const addVideo = () => {
    const newVideos = [...(data.videos || []), { id: Date.now().toString(), youtube_url: "", title: "" }];
    setData({ ...data, videos: newVideos });
  };

  const removeVideo = (index: number) => {
    const newVideos = (data.videos || []).filter((_: any, i: number) => i !== index);
    setData({ ...data, videos: newVideos });
  };

  return (
    <TabsContent value="video_testimonials" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium">Video Testimonials</h3>
          <p className="text-sm text-muted-foreground">Add YouTube Shorts or video URLs</p>
        </div>
        <Button variant="outline" size="sm" onClick={addVideo}><Plus className="h-3 w-3 mr-1" /> Add Video</Button>
      </div>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {(data.videos || []).map((video: any, index: number) => (
          <div key={video.id || index} className="flex gap-3 p-3 border rounded-lg items-center">
            <Video className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            <Input value={video.youtube_url || ""} onChange={(e) => handleVideoChange(index, "youtube_url", e.target.value)} placeholder="YouTube URL" className="flex-1" />
            <Input value={video.title || ""} onChange={(e) => handleVideoChange(index, "title", e.target.value)} placeholder="Title" className="w-48" />
            <Button variant="ghost" size="icon" onClick={() => removeVideo(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
        ))}
      </div>
      <Button onClick={() => onSave(data)} disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
        Save Videos
      </Button>
    </TabsContent>
  );
}

// How To Earn Editor
function HowToEarnEditor({ content, onSave, isPending }: { content: any; onSave: (c: any) => void; isPending: boolean }) {
  const [data, setData] = useState(content);

  const handleStepChange = (index: number, field: string, value: string) => {
    const newSteps = [...(data.steps || [])];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setData({ ...data, steps: newSteps });
  };

  const addStep = () => {
    const newSteps = [...(data.steps || []), { step: (data.steps?.length || 0) + 1, title: "", description: "" }];
    setData({ ...data, steps: newSteps });
  };

  const removeStep = (index: number) => {
    const newSteps = (data.steps || []).filter((_: any, i: number) => i !== index).map((s: any, i: number) => ({ ...s, step: i + 1 }));
    setData({ ...data, steps: newSteps });
  };

  return (
    <TabsContent value="how_to_earn" className="space-y-4">
      <div className="space-y-2">
        <Label>Section Title</Label>
        <Input value={data.title || ""} onChange={(e) => setData({ ...data, title: e.target.value })} />
      </div>
      <div className="flex items-center justify-between">
        <Label>Steps</Label>
        <Button variant="outline" size="sm" onClick={addStep}><Plus className="h-3 w-3 mr-1" /> Add Step</Button>
      </div>
      <div className="space-y-3">
        {(data.steps || []).map((step: any, index: number) => (
          <div key={index} className="flex gap-2 items-start p-3 border rounded-lg">
            <Badge className="mt-1">{step.step}</Badge>
            <Input value={step.title || ""} onChange={(e) => handleStepChange(index, "title", e.target.value)} placeholder="Step title" className="w-40" />
            <Input value={step.description || ""} onChange={(e) => handleStepChange(index, "description", e.target.value)} placeholder="Description" className="flex-1" />
            <Button variant="ghost" size="icon" onClick={() => removeStep(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
        ))}
      </div>
      <Button onClick={() => onSave(data)} disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
        Save How To Earn
      </Button>
    </TabsContent>
  );
}

// FAQ Editor
function FAQEditor({ content, onSave, isPending }: { content: any; onSave: (c: any) => void; isPending: boolean }) {
  const [data, setData] = useState(content);

  const handleFAQChange = (index: number, field: string, value: string) => {
    const newItems = [...(data.items || [])];
    newItems[index] = { ...newItems[index], [field]: value };
    setData({ ...data, items: newItems });
  };

  const addFAQ = () => {
    const newItems = [...(data.items || []), { question: "", answer: "" }];
    setData({ ...data, items: newItems });
  };

  const removeFAQ = (index: number) => {
    const newItems = (data.items || []).filter((_: any, i: number) => i !== index);
    setData({ ...data, items: newItems });
  };

  return (
    <TabsContent value="faq" className="space-y-4">
      <div className="space-y-2">
        <Label>Section Title</Label>
        <Input value={data.title || ""} onChange={(e) => setData({ ...data, title: e.target.value })} />
      </div>
      <div className="flex items-center justify-between">
        <Label>FAQ Items</Label>
        <Button variant="outline" size="sm" onClick={addFAQ}><Plus className="h-3 w-3 mr-1" /> Add FAQ</Button>
      </div>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {(data.items || []).map((faq: any, index: number) => (
          <div key={index} className="p-3 border rounded-lg space-y-2">
            <div className="flex gap-2">
              <Input value={faq.question || ""} onChange={(e) => handleFAQChange(index, "question", e.target.value)} placeholder="Question" className="flex-1" />
              <Button variant="ghost" size="icon" onClick={() => removeFAQ(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
            <Textarea value={faq.answer || ""} onChange={(e) => handleFAQChange(index, "answer", e.target.value)} placeholder="Answer" rows={2} />
          </div>
        ))}
      </div>
      <Button onClick={() => onSave(data)} disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
        Save FAQ
      </Button>
    </TabsContent>
  );
}

// Contact Editor
function ContactEditor({ content, onSave, isPending }: { content: any; onSave: (c: any) => void; isPending: boolean }) {
  const [data, setData] = useState(content);

  const handleSocialChange = (key: string, value: string) => {
    setData({ ...data, social: { ...(data.social || {}), [key]: value } });
  };

  return (
    <TabsContent value="contact" className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Section Title</Label>
          <Input value={data.title || ""} onChange={(e) => setData({ ...data, title: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label>WhatsApp Number</Label>
          <Input value={data.whatsapp || ""} onChange={(e) => setData({ ...data, whatsapp: e.target.value })} placeholder="+91 98765 43210" />
        </div>
        <div className="space-y-2">
          <Label>Email</Label>
          <Input value={data.email || ""} onChange={(e) => setData({ ...data, email: e.target.value })} placeholder="contact@example.com" />
        </div>
        <div className="space-y-2">
          <Label>Phone</Label>
          <Input value={data.phone || ""} onChange={(e) => setData({ ...data, phone: e.target.value })} placeholder="+91 98765 43210" />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label>Address</Label>
          <Textarea value={data.address || ""} onChange={(e) => setData({ ...data, address: e.target.value })} rows={2} />
        </div>
      </div>
      <div className="space-y-3">
        <Label>Social Links</Label>
        <div className="grid grid-cols-2 gap-3">
          <Input value={data.social?.facebook || ""} onChange={(e) => handleSocialChange("facebook", e.target.value)} placeholder="Facebook URL" />
          <Input value={data.social?.instagram || ""} onChange={(e) => handleSocialChange("instagram", e.target.value)} placeholder="Instagram URL" />
          <Input value={data.social?.youtube || ""} onChange={(e) => handleSocialChange("youtube", e.target.value)} placeholder="YouTube URL" />
          <Input value={data.social?.telegram || ""} onChange={(e) => handleSocialChange("telegram", e.target.value)} placeholder="Telegram URL" />
        </div>
      </div>
      <Button onClick={() => onSave(data)} disabled={isPending}>
        {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
        Save Contact
      </Button>
    </TabsContent>
  );
}
