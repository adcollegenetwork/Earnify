-- Add column to store the referral code used during signup
ALTER TABLE public.reseller_details
ADD COLUMN referred_by_code TEXT DEFAULT NULL;

-- Add index for faster lookups on referral tracking
CREATE INDEX idx_reseller_details_referred_by_code ON public.reseller_details(referred_by_code);

-- Update handle_new_user function to capture referral code from user metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _referral_code TEXT;
  _referred_by TEXT;
BEGIN
  -- Generate unique referral code for this user
  _referral_code := 'TN' || UPPER(SUBSTRING(MD5(NEW.id::text || NOW()::text) FROM 1 FOR 8));
  
  -- Get referral code from user metadata (passed during signup)
  _referred_by := NEW.raw_user_meta_data->>'referred_by_code';
  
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
  
  -- Create reseller details with referral tracking
  INSERT INTO public.reseller_details (user_id, referral_code, referred_by_code)
  VALUES (NEW.id, _referral_code, _referred_by);
  
  RETURN NEW;
END;
$function$;