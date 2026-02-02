-- Add location targeting columns to notification_templates
ALTER TABLE notification_templates
ADD COLUMN IF NOT EXISTS target_states TEXT[] DEFAULT NULL,
ADD COLUMN IF NOT EXISTS target_pincodes TEXT[] DEFAULT NULL,
ADD COLUMN IF NOT EXISTS secondary_image_url TEXT DEFAULT NULL;