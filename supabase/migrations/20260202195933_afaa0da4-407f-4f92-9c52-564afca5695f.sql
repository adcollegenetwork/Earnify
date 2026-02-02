-- Create website_content table for dynamic landing page content
CREATE TABLE public.website_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT UNIQUE NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.website_content ENABLE ROW LEVEL SECURITY;

-- Public can read active content (for landing page)
CREATE POLICY "Public can read active website content"
ON public.website_content FOR SELECT
USING (is_active = true);

-- Super admins can manage all content
CREATE POLICY "Super admins can manage website content"
ON public.website_content FOR ALL
USING (public.has_role(auth.uid(), 'super_admin'::app_role));

-- Pre-populate sections with default content
INSERT INTO public.website_content (section_key, content, sort_order) VALUES
('hero', '{
  "headline": "घर बैठे लाखों कमाएं",
  "subheadline": "Digital Products बेचकर अपना Business शुरू करें",
  "cta_text": "अभी Join करें - FREE",
  "stats": [
    {"value": "500+", "label": "Active Partners"},
    {"value": "₹10 Cr+", "label": "Total Paid Out"},
    {"value": "24/7", "label": "Support"}
  ]
}'::jsonb, 1),
('about', '{
  "title": "Earnify क्या है?",
  "description": "Earnify एक digital earning platform है जहाँ आप digital products बेचकर घर बैठे पैसे कमा सकते हैं। हमारे साथ जुड़कर आप महीने का ₹50,000 से ₹2,00,000 तक कमा सकते हैं।",
  "steps": [
    {"title": "Join करें", "description": "Free account बनाएं और KYC complete करें"},
    {"title": "Share करें", "description": "अपना referral link friends को share करें"},
    {"title": "Earn करें", "description": "हर sale पर high commission पाएं"}
  ]
}'::jsonb, 2),
('success_stories', '{"stories": []}'::jsonb, 3),
('video_testimonials', '{"videos": []}'::jsonb, 4),
('features', '{
  "title": "हमारे साथ क्यों जुड़ें?",
  "items": [
    {"icon": "TrendingUp", "title": "High Profit Margins", "description": "हर sale पर 30-50% तक commission"},
    {"icon": "Home", "title": "Work from Home", "description": "कहीं से भी काम करें, कोई office नहीं"},
    {"icon": "Wallet", "title": "No Investment", "description": "बिना पैसे लगाए business शुरू करें"},
    {"icon": "Zap", "title": "Quick Payouts", "description": "Weekly payments directly आपके account में"}
  ]
}'::jsonb, 5),
('how_to_earn', '{
  "title": "कैसे कमाएं?",
  "steps": [
    {"step": 1, "title": "Account बनाएं", "description": "Simple registration process, just 2 minutes"},
    {"step": 2, "title": "KYC करें", "description": "Aadhaar और PAN से verification"},
    {"step": 3, "title": "Products देखें", "description": "High-demand digital products browse करें"},
    {"step": 4, "title": "Share करें", "description": "WhatsApp, Instagram पर link share करें"},
    {"step": 5, "title": "Commission पाएं", "description": "हर successful sale पर instant earning"}
  ]
}'::jsonb, 6),
('faq', '{
  "title": "अक्सर पूछे जाने वाले सवाल",
  "items": [
    {"question": "क्या इसमें कोई investment है?", "answer": "नहीं, Earnify join करना बिल्कुल FREE है। कोई hidden charges नहीं हैं।"},
    {"question": "Payment कब मिलता है?", "answer": "हम weekly basis पर payment करते हैं। Minimum ₹500 withdraw कर सकते हैं।"},
    {"question": "KYC के लिए क्या documents चाहिए?", "answer": "Aadhaar Card (front & back), PAN Card, और एक passport size photo।"},
    {"question": "क्या मैं part-time कर सकता हूँ?", "answer": "बिल्कुल! आप अपने time के according काम कर सकते हैं। कोई fixed hours नहीं हैं।"}
  ]
}'::jsonb, 7),
('contact', '{
  "title": "संपर्क करें",
  "whatsapp": "",
  "email": "",
  "phone": "",
  "address": "",
  "social": {
    "facebook": "",
    "instagram": "",
    "youtube": "",
    "telegram": ""
  }
}'::jsonb, 8);

-- Add trigger for updated_at
CREATE TRIGGER update_website_content_updated_at
BEFORE UPDATE ON public.website_content
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add new columns to reseller_details for enhanced KYC
ALTER TABLE public.reseller_details
ADD COLUMN IF NOT EXISTS aadhaar_front_url TEXT,
ADD COLUMN IF NOT EXISTS aadhaar_back_url TEXT,
ADD COLUMN IF NOT EXISTS profile_photo_url TEXT;

-- Create storage bucket for website images if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('website-images', 'website-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for website-images bucket
CREATE POLICY "Public can view website images"
ON storage.objects FOR SELECT
USING (bucket_id = 'website-images');

CREATE POLICY "Super admins can upload website images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'website-images' AND public.has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Super admins can update website images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'website-images' AND public.has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Super admins can delete website images"
ON storage.objects FOR DELETE
USING (bucket_id = 'website-images' AND public.has_role(auth.uid(), 'super_admin'::app_role));