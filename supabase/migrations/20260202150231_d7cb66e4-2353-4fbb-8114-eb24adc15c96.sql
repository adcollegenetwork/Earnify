-- Add read_at tracking for admin notifications on key tables

-- Track when admin has seen/processed orders
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS admin_read_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Track when admin has seen/processed support tickets  
ALTER TABLE public.support_tickets
ADD COLUMN IF NOT EXISTS admin_read_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Track when admin has seen KYC submissions
ALTER TABLE public.kyc_verifications
ADD COLUMN IF NOT EXISTS admin_read_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Track when admin has seen new reseller signups (in reseller_details)
ALTER TABLE public.reseller_details
ADD COLUMN IF NOT EXISTS admin_read_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Add KYC approval acknowledged flag for reseller popup
ALTER TABLE public.reseller_details
ADD COLUMN IF NOT EXISTS kyc_approval_acknowledged BOOLEAN DEFAULT false;

-- Create branding_settings table for theme customization
CREATE TABLE IF NOT EXISTS public.branding_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on branding_settings
ALTER TABLE public.branding_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can read branding settings (for theme to work)
CREATE POLICY "Anyone can view branding settings"
ON public.branding_settings FOR SELECT
USING (true);

-- Only super admins can manage branding settings
CREATE POLICY "Super admins can manage branding settings"
ON public.branding_settings FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Insert default branding settings
INSERT INTO public.branding_settings (setting_key, setting_value)
VALUES 
  ('business_info', '{"name": "Technosters", "tagline": "Empowering Resellers", "email": "", "phone": "", "address": ""}'::jsonb),
  ('colors', '{"primary": "0 72% 51%", "secondary": "0 0% 6%", "accent": "0 80% 96%", "navbar": "0 0% 6%", "icons": "0 72% 51%"}'::jsonb),
  ('logo', '{"url": "", "favicon": ""}'::jsonb)
ON CONFLICT (setting_key) DO NOTHING;

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_branding_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trigger_update_branding_settings
BEFORE UPDATE ON public.branding_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_branding_settings_updated_at();