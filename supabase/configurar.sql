-- =============================================================
-- Área do aluno · Escolinha Lilian Schulz
-- Cole este arquivo inteiro no Supabase: SQL Editor > New query > Run.
-- Pode rodar de novo sem problema (não apaga nada).
-- Antes de rodar, troque o e-mail da professora na última seção.
-- =============================================================

create extension if not exists pgcrypto with schema extensions;

-- Quem é professora (pode cadastrar alunos e aulas)
create table if not exists public.professoras (
  email text primary key check (email = lower(email))
);

-- Alunos cadastrados pela professora
create table if not exists public.alunos (
  email        text primary key check (email = lower(email)),
  nome         text not null,
  instrumentos text[] not null default '{}',
  ativo        boolean not null default true,
  estagio_teoria int not null default 1 check (estagio_teoria >= 1),
  observacao   text,
  criado_em    timestamptz not null default now()
);
alter table public.alunos add column if not exists estagio_teoria int not null default 1;
-- Horários das aulas, ex.: [{"dia":2,"inicio":"15:00","duracao":60}] (dia 1 = segunda ... 7 = domingo)
alter table public.alunos add column if not exists horarios jsonb not null default '[]'::jsonb;

-- Aulas e materiais
create table if not exists public.aulas (
  id            uuid primary key default gen_random_uuid(),
  instrumento   text not null check (instrumento in ('piano','teclado','orgao','violao','flauta','teoria')),
  titulo        text not null,
  estagio       int not null default 1 check (estagio >= 1),
  descricao     text,
  video_url     text,
  arquivo_path  text,
  arquivo_nome  text,
  ordem         int not null default 0,
  publicado     boolean not null default true,
  criado_em     timestamptz not null default now()
);
alter table public.aulas add column if not exists estagio int not null default 1;
create index if not exists aulas_instrumento_idx on public.aulas (instrumento, estagio, ordem, criado_em);

-- ---------- funções de apoio ----------
create or replace function public.meu_email() returns text
language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.sou_professora() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from professoras where email = meu_email())
$$;

-- O aluno vê a aula se estiver ativo e:
--  * a aula é de um instrumento dele, ou
--  * a aula é de teoria musical de um estágio que ele já liberou
--    (começa no estágio 1; a professora libera o próximo quando ele passa na prova).
drop policy if exists "ver aulas" on public.aulas;
drop policy if exists "materiais aluno" on storage.objects;
drop function if exists public.posso_ver_aula(text, boolean);
create or replace function public.posso_ver_aula(inst text, est int, pub boolean) returns boolean
language sql stable security definer set search_path = public as $$
  select sou_professora() or (pub and exists (
    select 1 from alunos a
    where a.email = meu_email() and a.ativo
      and ((inst = 'teoria' and est <= a.estagio_teoria) or (inst <> 'teoria' and inst = any(a.instrumentos)))
  ))
$$;

-- Lista os estágios de teoria que existem (sem mostrar o conteúdo),
-- para o aluno ver quais ainda estão trancados.
create or replace function public.estagios_teoria() returns table (estagio int, aulas bigint)
language sql stable security definer set search_path = public as $$
  select au.estagio, count(*) from aulas au
  where au.instrumento = 'teoria' and au.publicado
    and (sou_professora() or exists (select 1 from alunos a where a.email = meu_email() and a.ativo))
  group by au.estagio order by au.estagio
$$;
revoke all on function public.estagios_teoria() from public, anon;
grant execute on function public.estagios_teoria() to authenticated;

-- ---------- regras de acesso (RLS) ----------
alter table public.professoras enable row level security;
alter table public.alunos      enable row level security;
alter table public.aulas       enable row level security;

drop policy if exists "professora le" on public.professoras;
create policy "professora le" on public.professoras for select using (email = meu_email());

drop policy if exists "professora gerencia alunos" on public.alunos;
create policy "professora gerencia alunos" on public.alunos for all
  using (sou_professora()) with check (sou_professora());

drop policy if exists "aluno ve a si mesmo" on public.alunos;
create policy "aluno ve a si mesmo" on public.alunos for select using (email = meu_email());

drop policy if exists "ver aulas" on public.aulas;
create policy "ver aulas" on public.aulas for select using (posso_ver_aula(instrumento, estagio, publicado));

drop policy if exists "professora gerencia aulas" on public.aulas;
create policy "professora gerencia aulas" on public.aulas for all
  using (sou_professora()) with check (sou_professora());

-- ---------- só entra quem a professora cadastrou ----------
-- Bloqueia a criação de contas para e-mails que não estão na lista.
create or replace function public.barrar_desconhecidos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from alunos where email = lower(new.email))
     and not exists (select 1 from professoras where email = lower(new.email)) then
    raise exception 'E-mail não cadastrado pela professora';
  end if;
  return new;
end $$;

drop trigger if exists barrar_desconhecidos on auth.users;
create trigger barrar_desconhecidos before insert on auth.users
  for each row execute function public.barrar_desconhecidos();

-- A professora troca a senha de um aluno que esqueceu.
create or replace function public.trocar_senha_aluno(aluno_email text, nova_senha text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not sou_professora() then raise exception 'Só a professora pode fazer isso'; end if;
  if length(nova_senha) < 6 then raise exception 'A senha precisa ter pelo menos 6 caracteres'; end if;
  update auth.users set encrypted_password = extensions.crypt(nova_senha, extensions.gen_salt('bf')),
                        updated_at = now()
   where lower(email) = lower(aluno_email);
  if not found then raise exception 'Esse aluno ainda não tem conta'; end if;
end $$;
revoke all on function public.trocar_senha_aluno(text, text) from public, anon;
grant execute on function public.trocar_senha_aluno(text, text) to authenticated;

-- Diz para a professora quais alunos já têm conta criada.
create or replace function public.alunos_com_conta() returns setof text
language sql stable security definer set search_path = public as $$
  select lower(u.email) from auth.users u where sou_professora()
$$;
revoke all on function public.alunos_com_conta() from public, anon;
grant execute on function public.alunos_com_conta() to authenticated;

-- Apaga a conta de login de um aluno removido.
create or replace function public.apagar_conta_aluno(aluno_email text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not sou_professora() then raise exception 'Só a professora pode fazer isso'; end if;
  if exists (select 1 from professoras where email = lower(aluno_email)) then
    raise exception 'Não dá para apagar a conta da professora';
  end if;
  delete from auth.users where lower(email) = lower(aluno_email);
end $$;
revoke all on function public.apagar_conta_aluno(text) from public, anon;
grant execute on function public.apagar_conta_aluno(text) to authenticated;

-- ---------- arquivos (PDF, partitura, áudio) ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('materiais', 'materiais', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "materiais professora" on storage.objects;
create policy "materiais professora" on storage.objects for all
  using (bucket_id = 'materiais' and public.sou_professora())
  with check (bucket_id = 'materiais' and public.sou_professora());

drop policy if exists "materiais aluno" on storage.objects;
create policy "materiais aluno" on storage.objects for select
  using (bucket_id = 'materiais' and exists (
    select 1 from public.aulas au
    where au.arquivo_path = storage.objects.name
      and public.posso_ver_aula(au.instrumento, au.estagio, au.publicado)
  ));

-- =============================================================
-- TROQUE o e-mail abaixo pelo e-mail da tia Lilian (tudo minúsculo).
-- =============================================================
insert into public.professoras (email) values ('email-da-tia@exemplo.com')
on conflict do nothing;
