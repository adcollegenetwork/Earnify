-- Update commission_rules policy to allow resellers to see course-specific rules (not just global or their own)
DROP POLICY IF EXISTS "Resellers can view their own rules" ON public.commission_rules;

CREATE POLICY "Resellers can view applicable rules" 
ON public.commission_rules 
FOR SELECT 
USING (
  (reseller_id = auth.uid()) OR 
  (is_global = true) OR 
  (course_id IS NOT NULL AND reseller_id IS NULL)
);