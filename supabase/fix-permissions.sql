-- Run this ONCE in Supabase > SQL Editor if your arcade shows 'permission denied' (code 42501) in the function logs.
-- It does not change or delete any data.
-- ===== Let the SERVER (Edge Function) use the tables =====
-- New Supabase projects do not give the server role access automatically, so we do it here.
-- Only service_role (the server) gets access. Browsers (anon / authenticated) stay locked out.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
