-- Check existing tables
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

-- Check device table structure (if exists)
-- \d device

-- Check user table structure (if exists)
-- \d "user"
