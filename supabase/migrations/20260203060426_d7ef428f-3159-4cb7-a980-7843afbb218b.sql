-- Add UPDATE policies for orders table to enable proper workflow
-- while preventing resellers from self-confirming orders (security requirement)

-- Resellers can update their pending orders but CANNOT change to confirmed/completed status
CREATE POLICY "Resellers can update their pending orders"
ON public.orders
FOR UPDATE
USING (
  reseller_id = auth.uid() 
  AND order_status = 'pending'
)
WITH CHECK (
  reseller_id = auth.uid() 
  AND order_status IN ('pending', 'cancelled')
  AND payment_status IN ('pending', 'failed')
);

-- Finance role can update order status for payment processing
CREATE POLICY "Finance can update order status"
ON public.orders
FOR UPDATE
USING (has_role(auth.uid(), 'finance'::app_role));