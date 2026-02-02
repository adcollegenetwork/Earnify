-- Add address columns to reseller_details for location tracking
ALTER TABLE reseller_details
ADD COLUMN IF NOT EXISTS state TEXT,
ADD COLUMN IF NOT EXISTS pincode TEXT;

-- Add popup notification columns to notification_templates
ALTER TABLE notification_templates
ADD COLUMN IF NOT EXISTS notification_type TEXT DEFAULT 'standard',
ADD COLUMN IF NOT EXISTS image_url TEXT,
ADD COLUMN IF NOT EXISTS popup_duration INTEGER DEFAULT 5,
ADD COLUMN IF NOT EXISTS display_start DATE,
ADD COLUMN IF NOT EXISTS display_end DATE,
ADD COLUMN IF NOT EXISTS show_effects BOOLEAN DEFAULT false;

-- Create popup_dismissals table to track daily popup views
CREATE TABLE IF NOT EXISTS popup_dismissals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  template_id UUID NOT NULL REFERENCES notification_templates(id) ON DELETE CASCADE,
  dismissed_on DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, template_id, dismissed_on)
);

-- Enable RLS on popup_dismissals
ALTER TABLE popup_dismissals ENABLE ROW LEVEL SECURITY;

-- RLS policies for popup_dismissals
CREATE POLICY "Users can view their own dismissals"
ON popup_dismissals FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can create their own dismissals"
ON popup_dismissals FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own dismissals"
ON popup_dismissals FOR DELETE
USING (user_id = auth.uid());