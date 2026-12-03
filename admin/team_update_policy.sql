-- Lets signed-in admins edit team members (Admin Panel -> Team -> Edit).
-- Only needed if saving an edit shows "Nothing was saved". Safe to run more than once.
-- Run in Supabase -> SQL Editor.

drop policy if exists "Allow auth update team" on public.team_members;
create policy "Allow auth update team" on public.team_members
    for update using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
