-- Create app_role enum for user roles
CREATE TYPE public.app_role AS ENUM ('super_admin', 'manager', 'reseller', 'finance', 'support');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  kyc_status TEXT DEFAULT 'pending' CHECK (kyc_status IN ('pending', 'verified', 'rejected')),
  kyc_documents JSONB DEFAULT '[]'::jsonb,
  bank_details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  assigned_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE (user_id, role)
);

-- Create manager_reseller_assignments table
CREATE TABLE public.manager_reseller_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id UUID NOT NULL,
  reseller_id UUID NOT NULL,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  is_active BOOLEAN DEFAULT true,
  UNIQUE (manager_id, reseller_id)
);

-- Create reseller_details table for reseller-specific info
CREATE TABLE public.reseller_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  referral_code TEXT UNIQUE NOT NULL,
  affiliate_link TEXT,
  wallet_balance DECIMAL(12, 2) DEFAULT 0.00,
  total_earnings DECIMAL(12, 2) DEFAULT 0.00,
  total_sales DECIMAL(12, 2) DEFAULT 0.00,
  sales_count INTEGER DEFAULT 0,
  region TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manager_reseller_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reseller_details ENABLE ROW LEVEL SECURITY;

-- Security definer function to check user role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to get user's primary role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
  ORDER BY 
    CASE role 
      WHEN 'super_admin' THEN 1 
      WHEN 'manager' THEN 2 
      WHEN 'finance' THEN 3
      WHEN 'support' THEN 4
      WHEN 'reseller' THEN 5 
    END
  LIMIT 1
$$;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Super admins can view all profiles"
ON public.profiles FOR SELECT
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Managers can view assigned reseller profiles"
ON public.profiles FOR SELECT
USING (
  public.has_role(auth.uid(), 'manager') AND
  EXISTS (
    SELECT 1 FROM public.manager_reseller_assignments mra
    WHERE mra.manager_id = auth.uid() AND mra.reseller_id = profiles.user_id AND mra.is_active = true
  )
);

CREATE POLICY "Finance can view all profiles"
ON public.profiles FOR SELECT
USING (public.has_role(auth.uid(), 'finance'));

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Super admins can update all profiles"
ON public.profiles FOR UPDATE
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Super admins can view all roles"
ON public.user_roles FOR SELECT
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Super admins can manage all roles"
ON public.user_roles FOR ALL
USING (public.has_role(auth.uid(), 'super_admin'));

-- RLS Policies for manager_reseller_assignments
CREATE POLICY "Managers can view their assignments"
ON public.manager_reseller_assignments FOR SELECT
USING (manager_id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Super admins can manage assignments"
ON public.manager_reseller_assignments FOR ALL
USING (public.has_role(auth.uid(), 'super_admin'));

-- RLS Policies for reseller_details
CREATE POLICY "Resellers can view their own details"
ON public.reseller_details FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Super admins can view all reseller details"
ON public.reseller_details FOR SELECT
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Managers can view assigned reseller details"
ON public.reseller_details FOR SELECT
USING (
  public.has_role(auth.uid(), 'manager') AND
  EXISTS (
    SELECT 1 FROM public.manager_reseller_assignments mra
    WHERE mra.manager_id = auth.uid() AND mra.reseller_id = reseller_details.user_id AND mra.is_active = true
  )
);

CREATE POLICY "Finance can view all reseller details"
ON public.reseller_details FOR SELECT
USING (public.has_role(auth.uid(), 'finance'));

CREATE POLICY "Resellers can update their own details"
ON public.reseller_details FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Super admins can manage all reseller details"
ON public.reseller_details FOR ALL
USING (public.has_role(auth.uid(), 'super_admin'));

-- Function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _referral_code TEXT;
BEGIN
  -- Generate unique referral code
  _referral_code := 'TN' || UPPER(SUBSTRING(MD5(NEW.id::text || NOW()::text) FROM 1 FOR 8));
  
  -- Insert profile
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email
  );
  
  -- Default role is reseller
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'reseller');
  
  -- Create reseller details
  INSERT INTO public.reseller_details (user_id, referral_code)
  VALUES (NEW.id, _referral_code);
  
  RETURN NEW;
END;
$$;

-- Trigger for new user registration
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger for profiles updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();