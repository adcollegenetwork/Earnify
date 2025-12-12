-- Create marketing_materials table
CREATE TABLE public.marketing_materials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL DEFAULT 'banner',
  file_url TEXT,
  thumbnail_url TEXT,
  is_active BOOLEAN DEFAULT true,
  download_count INTEGER DEFAULT 0,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create notification_templates table
CREATE TABLE public.notification_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'email',
  subject TEXT,
  body TEXT NOT NULL,
  variables JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create notification_logs table
CREATE TABLE public.notification_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID REFERENCES notification_templates(id),
  recipient_id UUID,
  channel TEXT NOT NULL,
  recipient_address TEXT NOT NULL,
  subject TEXT,
  body TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  sent_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create app_settings table
CREATE TABLE public.app_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'general',
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.marketing_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Marketing materials policies
CREATE POLICY "Anyone can view active marketing materials"
ON public.marketing_materials FOR SELECT
USING (is_active = true);

CREATE POLICY "Super admins can manage marketing materials"
ON public.marketing_materials FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Notification templates policies
CREATE POLICY "Super admins can manage notification templates"
ON public.notification_templates FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Notification logs policies
CREATE POLICY "Users can view their own notification logs"
ON public.notification_logs FOR SELECT
USING (recipient_id = auth.uid());

CREATE POLICY "Super admins can view all notification logs"
ON public.notification_logs FOR SELECT
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Super admins can manage notification logs"
ON public.notification_logs FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- App settings policies
CREATE POLICY "Anyone can view app settings"
ON public.app_settings FOR SELECT
USING (true);

CREATE POLICY "Super admins can manage app settings"
ON public.app_settings FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Triggers for updated_at
CREATE TRIGGER update_marketing_materials_updated_at
BEFORE UPDATE ON public.marketing_materials
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_notification_templates_updated_at
BEFORE UPDATE ON public.notification_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_app_settings_updated_at
BEFORE UPDATE ON public.app_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings
INSERT INTO public.app_settings (key, value, description, category) VALUES
('default_commission_percentage', '10', 'Default commission percentage for new resellers', 'commission'),
('first_sale_bonus_percentage', '15', 'Bonus percentage for first sale', 'commission'),
('payout_hold_days', '7', 'Number of days to hold payout before approval', 'payout'),
('minimum_payout_amount', '500', 'Minimum amount required to request payout', 'payout'),
('company_name', '"Technosters"', 'Company name for branding', 'general'),
('support_email', '"support@technosters.com"', 'Support email address', 'general');