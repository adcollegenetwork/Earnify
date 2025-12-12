-- Create storage bucket for KYC documents
INSERT INTO storage.buckets (id, name, public) VALUES ('kyc-documents', 'kyc-documents', false);

-- Storage policies for KYC documents
CREATE POLICY "Users can upload their own KYC documents"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'kyc-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own KYC documents"
ON storage.objects FOR SELECT
USING (bucket_id = 'kyc-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Super admins can view all KYC documents"
ON storage.objects FOR SELECT
USING (bucket_id = 'kyc-documents' AND has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Super admins can delete KYC documents"
ON storage.objects FOR DELETE
USING (bucket_id = 'kyc-documents' AND has_role(auth.uid(), 'super_admin'::app_role));

-- Create KYC verification requests table
CREATE TABLE public.kyc_verifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  document_type TEXT NOT NULL,
  document_number TEXT,
  document_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  verified_by UUID,
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create bank accounts table
CREATE TABLE public.bank_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  account_holder_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  ifsc_code TEXT NOT NULL,
  bank_name TEXT,
  branch_name TEXT,
  account_type TEXT DEFAULT 'savings',
  is_primary BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID,
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.kyc_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;

-- KYC verification policies
CREATE POLICY "Users can view their own KYC verifications"
ON public.kyc_verifications FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can create their own KYC verifications"
ON public.kyc_verifications FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Super admins can view all KYC verifications"
ON public.kyc_verifications FOR SELECT
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Super admins can update KYC verifications"
ON public.kyc_verifications FOR UPDATE
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Bank accounts policies
CREATE POLICY "Users can view their own bank accounts"
ON public.bank_accounts FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can create their own bank accounts"
ON public.bank_accounts FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own bank accounts"
ON public.bank_accounts FOR UPDATE
USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own bank accounts"
ON public.bank_accounts FOR DELETE
USING (user_id = auth.uid());

CREATE POLICY "Super admins can view all bank accounts"
ON public.bank_accounts FOR SELECT
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Super admins can update all bank accounts"
ON public.bank_accounts FOR UPDATE
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Finance can view all bank accounts"
ON public.bank_accounts FOR SELECT
USING (has_role(auth.uid(), 'finance'::app_role));

-- Triggers for updated_at
CREATE TRIGGER update_kyc_verifications_updated_at
BEFORE UPDATE ON public.kyc_verifications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bank_accounts_updated_at
BEFORE UPDATE ON public.bank_accounts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();