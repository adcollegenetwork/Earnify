-- Step 1: Drop manager policies FIRST (before dropping the table they depend on)
DROP POLICY IF EXISTS "Managers can view assigned reseller profiles" ON public.profiles;
DROP POLICY IF EXISTS "Managers can view assigned reseller details" ON public.reseller_details;
DROP POLICY IF EXISTS "Managers can view assigned reseller orders" ON public.orders;
DROP POLICY IF EXISTS "Managers can view assigned reseller commissions" ON public.commissions;
DROP POLICY IF EXISTS "Managers can view their assignments" ON public.manager_reseller_assignments;
DROP POLICY IF EXISTS "Super admins can manage assignments" ON public.manager_reseller_assignments;

-- Step 2: Now drop the table
DROP TABLE IF EXISTS public.manager_reseller_assignments;

-- Step 3: Add commission fields to courses table
ALTER TABLE public.courses 
ADD COLUMN IF NOT EXISTS commission_type text DEFAULT 'percentage',
ADD COLUMN IF NOT EXISTS commission_value numeric DEFAULT 0;

-- Step 4: Add KYC fields to reseller_details table
ALTER TABLE public.reseller_details
ADD COLUMN IF NOT EXISTS aadhaar_number text,
ADD COLUMN IF NOT EXISTS aadhaar_document_url text,
ADD COLUMN IF NOT EXISTS aadhaar_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS pan_number text,
ADD COLUMN IF NOT EXISTS pan_document_url text,
ADD COLUMN IF NOT EXISTS pan_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS kyc_status text DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS kyc_verified_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS kyc_verified_by uuid;

-- Step 5: Update get_user_role function to remove manager
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS app_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
  ORDER BY 
    CASE role 
      WHEN 'super_admin' THEN 1 
      WHEN 'finance' THEN 2
      WHEN 'support' THEN 3
      WHEN 'reseller' THEN 4 
    END
  LIMIT 1
$$;

-- Step 6: Delete any manager roles from user_roles
DELETE FROM public.user_roles WHERE role = 'manager';