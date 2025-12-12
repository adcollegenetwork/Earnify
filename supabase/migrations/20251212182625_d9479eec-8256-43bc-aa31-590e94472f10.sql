-- Create payout_requests table
CREATE TABLE public.payout_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reseller_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  bank_account_name TEXT,
  bank_account_number TEXT,
  bank_ifsc TEXT,
  upi_id TEXT,
  payment_method TEXT NOT NULL DEFAULT 'bank_transfer',
  processed_by UUID,
  processed_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  transaction_reference TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create wallet_transactions table for transaction history
CREATE TABLE public.wallet_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reseller_id UUID NOT NULL,
  type TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  balance_before NUMERIC NOT NULL DEFAULT 0,
  balance_after NUMERIC NOT NULL DEFAULT 0,
  reference_type TEXT,
  reference_id UUID,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.payout_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;

-- Payout requests policies
CREATE POLICY "Resellers can view their own payout requests"
ON public.payout_requests FOR SELECT
USING (reseller_id = auth.uid());

CREATE POLICY "Resellers can create payout requests"
ON public.payout_requests FOR INSERT
WITH CHECK (reseller_id = auth.uid());

CREATE POLICY "Finance can view all payout requests"
ON public.payout_requests FOR SELECT
USING (has_role(auth.uid(), 'finance'::app_role));

CREATE POLICY "Finance can update payout requests"
ON public.payout_requests FOR UPDATE
USING (has_role(auth.uid(), 'finance'::app_role));

CREATE POLICY "Super admins can manage all payout requests"
ON public.payout_requests FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Wallet transactions policies
CREATE POLICY "Resellers can view their own transactions"
ON public.wallet_transactions FOR SELECT
USING (reseller_id = auth.uid());

CREATE POLICY "Finance can view all transactions"
ON public.wallet_transactions FOR SELECT
USING (has_role(auth.uid(), 'finance'::app_role));

CREATE POLICY "Super admins can manage all transactions"
ON public.wallet_transactions FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Triggers for updated_at
CREATE TRIGGER update_payout_requests_updated_at
BEFORE UPDATE ON public.payout_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to process payout and update wallet
CREATE OR REPLACE FUNCTION public.process_payout_request()
RETURNS TRIGGER AS $$
DECLARE
  _current_balance NUMERIC;
BEGIN
  -- Only process when status changes to 'approved' or 'completed'
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    -- Get current wallet balance
    SELECT wallet_balance INTO _current_balance
    FROM reseller_details
    WHERE user_id = NEW.reseller_id;
    
    -- Check if sufficient balance
    IF _current_balance < NEW.amount THEN
      RAISE EXCEPTION 'Insufficient wallet balance';
    END IF;
    
    -- Create transaction record
    INSERT INTO wallet_transactions (
      reseller_id, type, amount, balance_before, balance_after,
      reference_type, reference_id, description
    ) VALUES (
      NEW.reseller_id, 'payout', NEW.amount, _current_balance,
      _current_balance - NEW.amount, 'payout_request', NEW.id,
      'Payout request approved'
    );
    
    -- Update wallet balance
    UPDATE reseller_details
    SET wallet_balance = wallet_balance - NEW.amount
    WHERE user_id = NEW.reseller_id;
    
    NEW.processed_at := NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER process_payout_on_approval
BEFORE UPDATE ON public.payout_requests
FOR EACH ROW
EXECUTE FUNCTION public.process_payout_request();