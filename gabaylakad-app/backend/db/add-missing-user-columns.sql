-- Add missing columns to user table for soft delete and admin features
-- This script handles the case where the user table already exists with incomplete schema

-- Add is_active column if it doesn't exist
ALTER TABLE "user" 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

-- Add deleted_at column if it doesn't exist
ALTER TABLE "user" 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- Add deleted_by column if it doesn't exist  
ALTER TABLE "user"
ADD COLUMN IF NOT EXISTS deleted_by INT;

-- Add deactivated_at column if it doesn't exist
ALTER TABLE "user"
ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMP;

-- Add deactivated_by column if it doesn't exist
ALTER TABLE "user"
ADD COLUMN IF NOT EXISTS deactivated_by INT;

-- Add deactivation_reason column if it doesn't exist
ALTER TABLE "user"
ADD COLUMN IF NOT EXISTS deactivation_reason VARCHAR(255);

-- Add restore_by column if it doesn't exist
ALTER TABLE "user"
ADD COLUMN IF NOT EXISTS restore_by TIMESTAMP;

-- Add user_type column if it doesn't exist
ALTER TABLE "user"
ADD COLUMN IF NOT EXISTS user_type VARCHAR(20) DEFAULT 'caregiver';

-- Add is_system_admin column if it doesn't exist
ALTER TABLE "user"
ADD COLUMN IF NOT EXISTS is_system_admin BOOLEAN DEFAULT FALSE;

-- Reorder columns via recreation (optional but recommended for consistency)
-- This ensures all new columns exist and are properly typed
