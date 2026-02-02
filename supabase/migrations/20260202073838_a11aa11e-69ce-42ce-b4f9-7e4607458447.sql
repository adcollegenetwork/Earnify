-- Create function to credit wallet when commission is approved/paid
CREATE OR REPLACE FUNCTION public.credit_wallet_on_commission_approved()
RETURNS TRIGGER AS $$
DECLARE
  _current_balance NUMERIC;
BEGIN
  -- Only process when status changes to 'approved' from 'pending'
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    -- Get current balance
    SELECT COALESCE(wallet_balance, 0) INTO _current_balance
    FROM reseller_details
    WHERE user_id = NEW.reseller_id;
    
    -- Create wallet transaction
    INSERT INTO wallet_transactions (
      reseller_id, type, amount, balance_before, balance_after,
      reference_type, reference_id, description
    ) VALUES (
      NEW.reseller_id, 'commission', NEW.commission_amount, 
      _current_balance, _current_balance + NEW.commission_amount,
      'commission', NEW.id, 'Commission payment credited'
    );
    
    -- Update wallet balance and total earnings
    UPDATE reseller_details
    SET 
      wallet_balance = COALESCE(wallet_balance, 0) + NEW.commission_amount,
      total_earnings = COALESCE(total_earnings, 0) + NEW.commission_amount
    WHERE user_id = NEW.reseller_id;
    
    -- Set approved_at timestamp
    NEW.approved_at := NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for crediting wallet on commission approval
DROP TRIGGER IF EXISTS credit_wallet_on_commission_approved ON public.commissions;
CREATE TRIGGER credit_wallet_on_commission_approved
BEFORE UPDATE ON public.commissions
FOR EACH ROW
EXECUTE FUNCTION public.credit_wallet_on_commission_approved();