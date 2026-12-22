SET search_path TO octifex, pg_catalog;
ALTER TABLE users ADD COLUMN job_title text NOT NULL DEFAULT '', ADD COLUMN bio text NOT NULL DEFAULT '', ADD COLUMN phone text NOT NULL DEFAULT '', ADD COLUMN avatar_data bytea, ADD COLUMN avatar_version integer NOT NULL DEFAULT 0;
ALTER TABLE users ADD CONSTRAINT avatar_size CHECK(avatar_data IS NULL OR octet_length(avatar_data)<=1048576);
ALTER TABLE users ADD CONSTRAINT profile_lengths CHECK(length(job_title)<=120 AND length(bio)<=500 AND length(phone)<=50);
