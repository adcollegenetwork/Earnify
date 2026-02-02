-- Create product_tags table for promotional badges
CREATE TABLE public.product_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  badge_color TEXT NOT NULL DEFAULT '#EF4444',
  badge_text_color TEXT DEFAULT '#FFFFFF',
  discount_percentage NUMERIC,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create course_tags junction table
CREATE TABLE public.course_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES public.product_tags(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(course_id, tag_id)
);

-- Enable RLS on product_tags
ALTER TABLE public.product_tags ENABLE ROW LEVEL SECURITY;

-- Anyone can view active tags
CREATE POLICY "Anyone can view active tags"
ON public.product_tags FOR SELECT
USING (is_active = true);

-- Super admins can manage tags
CREATE POLICY "Super admins can manage tags"
ON public.product_tags FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Enable RLS on course_tags
ALTER TABLE public.course_tags ENABLE ROW LEVEL SECURITY;

-- Anyone can view course tags
CREATE POLICY "Anyone can view course tags"
ON public.course_tags FOR SELECT
USING (true);

-- Super admins can manage course tags
CREATE POLICY "Super admins can manage course tags"
ON public.course_tags FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Create product-images storage bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policy for public read access
CREATE POLICY "Product images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

-- Storage policy for admin uploads
CREATE POLICY "Super admins can upload product images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'product-images' AND has_role(auth.uid(), 'super_admin'::app_role));

-- Storage policy for admin updates
CREATE POLICY "Super admins can update product images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'product-images' AND has_role(auth.uid(), 'super_admin'::app_role));

-- Storage policy for admin deletes
CREATE POLICY "Super admins can delete product images"
ON storage.objects FOR DELETE
USING (bucket_id = 'product-images' AND has_role(auth.uid(), 'super_admin'::app_role));

-- Enable realtime on orders table
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;

-- Add trigger for updated_at on product_tags
CREATE TRIGGER update_product_tags_updated_at
BEFORE UPDATE ON public.product_tags
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert some default tags
INSERT INTO public.product_tags (name, badge_color, badge_text_color, discount_percentage) VALUES
('Hot', '#EF4444', '#FFFFFF', NULL),
('Sale', '#F97316', '#FFFFFF', NULL),
('New', '#22C55E', '#FFFFFF', NULL),
('Best Seller', '#8B5CF6', '#FFFFFF', NULL),
('Limited Time', '#EC4899', '#FFFFFF', NULL);

-- Modify the commission calculation to auto-approve when order is confirmed
CREATE OR REPLACE FUNCTION public.calculate_order_commission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _course RECORD;
  _commission_amount NUMERIC;
  _is_first BOOLEAN;
BEGIN
  -- Only calculate if order is confirmed and has a reseller
  IF NEW.order_status = 'confirmed' AND NEW.payment_status = 'completed' AND NEW.reseller_id IS NOT NULL THEN
    -- Check if commission already exists for this order
    IF EXISTS (SELECT 1 FROM commissions WHERE order_id = NEW.id) THEN
      RETURN NEW;
    END IF;
    
    -- Get course commission details
    SELECT * INTO _course FROM courses WHERE id = NEW.course_id;
    
    IF _course IS NULL THEN
      RETURN NEW;
    END IF;
    
    -- Check if this is first sale for this reseller-course combination
    SELECT NOT EXISTS (
      SELECT 1 FROM orders 
      WHERE reseller_id = NEW.reseller_id 
      AND course_id = NEW.course_id 
      AND id != NEW.id
      AND order_status = 'confirmed'
    ) INTO _is_first;
    
    -- Update order with first sale flag
    NEW.is_first_sale := _is_first;
    
    -- Calculate commission based on course settings
    IF _course.commission_type = 'percentage' THEN
      _commission_amount := (NEW.final_amount * COALESCE(_course.commission_value, 0)) / 100;
    ELSE
      _commission_amount := COALESCE(_course.commission_value, 0);
    END IF;
    
    -- Insert commission record with 'approved' status (auto-approve)
    INSERT INTO commissions (
      order_id, reseller_id, gross_amount,
      commission_type, commission_rate, commission_amount, status
    ) VALUES (
      NEW.id, NEW.reseller_id, NEW.final_amount,
      COALESCE(_course.commission_type, 'percentage'), 
      COALESCE(_course.commission_value, 0), 
      _commission_amount, 
      'approved'  -- Auto-approve commission when order is confirmed
    );
    
    -- Update reseller sales stats
    UPDATE reseller_details
    SET 
      sales_count = COALESCE(sales_count, 0) + 1,
      total_sales = COALESCE(total_sales, 0) + NEW.final_amount
    WHERE user_id = NEW.reseller_id;
  END IF;
  
  RETURN NEW;
END;
$function$;