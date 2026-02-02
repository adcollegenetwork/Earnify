-- Add validity_expires_at column to reseller_details
ALTER TABLE public.reseller_details 
ADD COLUMN validity_expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.reseller_details.validity_expires_at IS 'Reseller account validity expiry date, set when KYC is approved';

-- Create function to set validity when KYC is approved
CREATE OR REPLACE FUNCTION public.set_reseller_validity_on_kyc_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- When KYC status changes to 'verified', set 1 year validity
  IF NEW.kyc_status = 'verified' AND (OLD.kyc_status IS NULL OR OLD.kyc_status != 'verified') THEN
    NEW.validity_expires_at := NOW() + INTERVAL '1 year';
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for KYC approval
CREATE TRIGGER trigger_set_reseller_validity
BEFORE UPDATE ON public.reseller_details
FOR EACH ROW
EXECUTE FUNCTION public.set_reseller_validity_on_kyc_approval();

-- Also update profiles table KYC approval to sync with reseller_details
CREATE OR REPLACE FUNCTION public.sync_kyc_status_to_reseller()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- When profile KYC status changes, update reseller_details
  IF NEW.kyc_status IS DISTINCT FROM OLD.kyc_status THEN
    UPDATE reseller_details
    SET kyc_status = NEW.kyc_status
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on profiles table
CREATE TRIGGER trigger_sync_kyc_to_reseller
AFTER UPDATE OF kyc_status ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.sync_kyc_status_to_reseller();