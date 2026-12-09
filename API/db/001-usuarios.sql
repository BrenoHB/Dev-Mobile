-- Exchanger: tabela de usuários (cadastro e login).
-- Já foi rodada no Supabase em 08/12/2026. Fica aqui para recriar o banco do zero, se precisar.

create table public.usuarios (
  id         bigint generated always as identity primary key,
  nome       text        not null check (char_length(nome) between 2 and 100),
  email      text        not null unique check (char_length(email) <= 255 and email = lower(email)),
  senha      text        not null,
  criado_em  timestamptz not null default now()
);

-- RLS ligado e sem políticas: ninguém com a chave pública lê a tabela; só a API (service_role)
alter table public.usuarios enable row level security;

revoke all on table public.usuarios from anon, authenticated;
grant select, insert, update, delete on table public.usuarios to service_role;
