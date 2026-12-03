-- Lets signed-in admins edit clients/partners (Admin Panel -> Partners -> Edit).
-- Only needed if saving an edit shows "Nothing was saved". Safe to run more than once.
-- Run in Supabase -> SQL Editor.

drop policy if exists "Allow auth update clients" on public.clients;
create policy "Allow auth update clients" on public.clients
    for update using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
