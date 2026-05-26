-- Migracao: apontar FKs de places.created_by e reviews.user_id para auth.users.
-- Motivo: o schema original (backend/schema.sql) foi desenhado para um backend
-- Express com tabela public.users propria, mas o app mobile usa Supabase Auth
-- direto, gravando auth.uid() nessas colunas. Sem essa correcao, qualquer INSERT
-- vindo do app falha com FK violation porque auth.uid() nao existe em public.users.
--
-- Rode este arquivo UMA VEZ no SQL Editor do Supabase.

begin;

-- places.created_by -> auth.users(id)
alter table public.places
  drop constraint if exists places_created_by_fkey;

alter table public.places
  add constraint places_created_by_fkey
  foreign key (created_by) references auth.users(id) on delete set null;

-- reviews.user_id -> auth.users(id)
alter table public.reviews
  drop constraint if exists reviews_user_id_fkey;

alter table public.reviews
  add constraint reviews_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete set null;

commit;
