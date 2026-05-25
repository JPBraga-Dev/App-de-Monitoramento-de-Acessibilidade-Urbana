-- Rode este arquivo somente se o RLS estiver habilitado nas tabelas.
-- Ele permite que usuários autenticados usem o app mobile diretamente via Supabase Auth.

alter table public.regions enable row level security;
alter table public.places enable row level security;
alter table public.reviews enable row level security;
alter table public.accessibility_checklist enable row level security;

drop policy if exists "regions_select_authenticated" on public.regions;
create policy "regions_select_authenticated"
on public.regions for select
to authenticated
using (true);

drop policy if exists "regions_insert_authenticated" on public.regions;
create policy "regions_insert_authenticated"
on public.regions for insert
to authenticated
with check (true);

drop policy if exists "places_select_authenticated" on public.places;
create policy "places_select_authenticated"
on public.places for select
to authenticated
using (true);

drop policy if exists "places_insert_own" on public.places;
create policy "places_insert_own"
on public.places for insert
to authenticated
with check (created_by = auth.uid());

drop policy if exists "places_update_own" on public.places;
create policy "places_update_own"
on public.places for update
to authenticated
using (created_by = auth.uid())
with check (created_by = auth.uid());

drop policy if exists "reviews_select_authenticated" on public.reviews;
create policy "reviews_select_authenticated"
on public.reviews for select
to authenticated
using (true);

drop policy if exists "reviews_insert_own" on public.reviews;
create policy "reviews_insert_own"
on public.reviews for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "reviews_update_own" on public.reviews;
create policy "reviews_update_own"
on public.reviews for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "checklist_select_authenticated" on public.accessibility_checklist;
create policy "checklist_select_authenticated"
on public.accessibility_checklist for select
to authenticated
using (true);

drop policy if exists "checklist_insert_own_review" on public.accessibility_checklist;
create policy "checklist_insert_own_review"
on public.accessibility_checklist for insert
to authenticated
with check (
  exists (
    select 1 from public.reviews
    where reviews.id = accessibility_checklist.review_id
      and reviews.user_id = auth.uid()
  )
);

drop policy if exists "checklist_update_own_review" on public.accessibility_checklist;
create policy "checklist_update_own_review"
on public.accessibility_checklist for update
to authenticated
using (
  exists (
    select 1 from public.reviews
    where reviews.id = accessibility_checklist.review_id
      and reviews.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.reviews
    where reviews.id = accessibility_checklist.review_id
      and reviews.user_id = auth.uid()
  )
);
