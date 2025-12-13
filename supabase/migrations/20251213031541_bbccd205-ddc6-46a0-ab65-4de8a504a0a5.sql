-- Allow resellers to create orders attributed to themselves
CREATE POLICY "Resellers can create their own orders" 
ON public.orders 
FOR INSERT 
WITH CHECK (reseller_id = auth.uid());