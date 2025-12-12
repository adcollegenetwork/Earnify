-- Create course categories table
CREATE TABLE public.course_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create courses table
CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.course_categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  sale_price NUMERIC(10,2),
  thumbnail_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create commission rules table
CREATE TABLE public.commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  reseller_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  rule_type TEXT NOT NULL CHECK (rule_type IN ('percentage', 'fixed')),
  first_sale_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  recurring_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  is_global BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CONSTRAINT unique_global_rule UNIQUE NULLS NOT DISTINCT (course_id, reseller_id, is_global)
);

-- Create orders table
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  reseller_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  amount NUMERIC(10,2) NOT NULL,
  discount_amount NUMERIC(10,2) DEFAULT 0,
  final_amount NUMERIC(10,2) NOT NULL,
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_method TEXT,
  payment_reference TEXT,
  order_status TEXT DEFAULT 'pending' CHECK (order_status IN ('pending', 'confirmed', 'cancelled', 'refunded')),
  is_first_sale BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create commissions table
CREATE TABLE public.commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  reseller_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  commission_rule_id UUID REFERENCES public.commission_rules(id) ON DELETE SET NULL,
  gross_amount NUMERIC(10,2) NOT NULL,
  commission_type TEXT NOT NULL CHECK (commission_type IN ('percentage', 'fixed')),
  commission_rate NUMERIC(10,2) NOT NULL,
  commission_amount NUMERIC(10,2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'adjusted', 'cancelled')),
  hold_until TIMESTAMP WITH TIME ZONE,
  approved_at TIMESTAMP WITH TIME ZONE,
  approved_by UUID REFERENCES auth.users(id),
  paid_at TIMESTAMP WITH TIME ZONE,
  adjustment_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.course_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commissions ENABLE ROW LEVEL SECURITY;

-- Course Categories Policies
CREATE POLICY "Anyone can view active categories" ON public.course_categories
  FOR SELECT USING (is_active = true);

CREATE POLICY "Super admins can manage categories" ON public.course_categories
  FOR ALL USING (has_role(auth.uid(), 'super_admin'));

-- Courses Policies
CREATE POLICY "Anyone can view active courses" ON public.courses
  FOR SELECT USING (is_active = true);

CREATE POLICY "Super admins can manage courses" ON public.courses
  FOR ALL USING (has_role(auth.uid(), 'super_admin'));

-- Commission Rules Policies
CREATE POLICY "Super admins can manage commission rules" ON public.commission_rules
  FOR ALL USING (has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Resellers can view their own rules" ON public.commission_rules
  FOR SELECT USING (reseller_id = auth.uid() OR is_global = true);

-- Orders Policies
CREATE POLICY "Super admins can manage all orders" ON public.orders
  FOR ALL USING (has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Managers can view assigned reseller orders" ON public.orders
  FOR SELECT USING (
    has_role(auth.uid(), 'manager') AND 
    EXISTS (
      SELECT 1 FROM manager_reseller_assignments mra 
      WHERE mra.manager_id = auth.uid() 
      AND mra.reseller_id = orders.reseller_id 
      AND mra.is_active = true
    )
  );

CREATE POLICY "Resellers can view their own orders" ON public.orders
  FOR SELECT USING (reseller_id = auth.uid());

CREATE POLICY "Finance can view all orders" ON public.orders
  FOR SELECT USING (has_role(auth.uid(), 'finance'));

-- Commissions Policies
CREATE POLICY "Super admins can manage all commissions" ON public.commissions
  FOR ALL USING (has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Managers can view assigned reseller commissions" ON public.commissions
  FOR SELECT USING (
    has_role(auth.uid(), 'manager') AND 
    EXISTS (
      SELECT 1 FROM manager_reseller_assignments mra 
      WHERE mra.manager_id = auth.uid() 
      AND mra.reseller_id = commissions.reseller_id 
      AND mra.is_active = true
    )
  );

CREATE POLICY "Resellers can view their own commissions" ON public.commissions
  FOR SELECT USING (reseller_id = auth.uid());

CREATE POLICY "Finance can view and update commissions" ON public.commissions
  FOR SELECT USING (has_role(auth.uid(), 'finance'));

CREATE POLICY "Finance can update commission status" ON public.commissions
  FOR UPDATE USING (has_role(auth.uid(), 'finance'));

-- Create updated_at triggers
CREATE TRIGGER update_course_categories_updated_at
  BEFORE UPDATE ON public.course_categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_commission_rules_updated_at
  BEFORE UPDATE ON public.commission_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_commissions_updated_at
  BEFORE UPDATE ON public.commissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to generate order number
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.order_number := 'TN' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM() * 100000)::TEXT, 5, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_order_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION generate_order_number();

-- Function to calculate commission on order creation
CREATE OR REPLACE FUNCTION public.calculate_order_commission()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _rule RECORD;
  _commission_rate NUMERIC;
  _commission_amount NUMERIC;
  _is_first BOOLEAN;
BEGIN
  -- Only calculate if order is confirmed and has a reseller
  IF NEW.order_status = 'confirmed' AND NEW.payment_status = 'completed' AND NEW.reseller_id IS NOT NULL THEN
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
    
    -- Find applicable commission rule (specific > global)
    SELECT * INTO _rule FROM commission_rules 
    WHERE is_active = true 
    AND (
      (course_id = NEW.course_id AND reseller_id = NEW.reseller_id) OR
      (course_id = NEW.course_id AND reseller_id IS NULL) OR
      (course_id IS NULL AND reseller_id = NEW.reseller_id) OR
      (is_global = true AND course_id IS NULL AND reseller_id IS NULL)
    )
    ORDER BY 
      CASE WHEN course_id IS NOT NULL AND reseller_id IS NOT NULL THEN 1
           WHEN course_id IS NOT NULL THEN 2
           WHEN reseller_id IS NOT NULL THEN 3
           ELSE 4 END
    LIMIT 1;
    
    IF _rule IS NOT NULL THEN
      -- Calculate commission based on first sale or recurring
      IF _is_first THEN
        _commission_rate := _rule.first_sale_value;
      ELSE
        _commission_rate := _rule.recurring_value;
      END IF;
      
      IF _rule.rule_type = 'percentage' THEN
        _commission_amount := (NEW.final_amount * _commission_rate) / 100;
      ELSE
        _commission_amount := _commission_rate;
      END IF;
      
      -- Insert commission record
      INSERT INTO commissions (
        order_id, reseller_id, commission_rule_id, gross_amount,
        commission_type, commission_rate, commission_amount, status,
        hold_until
      ) VALUES (
        NEW.id, NEW.reseller_id, _rule.id, NEW.final_amount,
        _rule.rule_type, _commission_rate, _commission_amount, 'pending',
        NOW() + INTERVAL '7 days'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER calculate_commission_on_order
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION calculate_order_commission();