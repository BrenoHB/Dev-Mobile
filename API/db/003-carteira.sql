-- Exchanger: carteira fictícia (saldo em reais e compra de moedas) para a apresentação.
-- Rode UMA vez no SQL Editor do Supabase, depois do 002-dados-do-app.sql.
-- Cada linha é um movimento: depósito de reais ou compra de moeda. O saldo é a soma deles.

create table public.carteira_movimentos (
  id           bigint generated always as identity primary key,
  usuario_id   bigint        not null references public.usuarios(id) on delete cascade,
  tipo         text          not null check (tipo in ('deposito', 'compra')),
  valor_brl    numeric(14,2) not null check (valor_brl > 0),
  moeda_codigo char(3)       check (moeda_codigo ~ '^[A-Z]{3}$' and moeda_codigo <> 'BRL'),
  quantidade   numeric(14,2) check (quantidade > 0),
  taxa         numeric(18,6) check (taxa > 0),
  criado_em    timestamptz   not null default now(),
  check (
    (tipo = 'deposito' and moeda_codigo is null and quantidade is null and taxa is null)
    or (tipo = 'compra' and moeda_codigo is not null and quantidade is not null and taxa is not null)
  )
);
create index carteira_movimentos_usuario_idx on public.carteira_movimentos (usuario_id, criado_em desc);

-- Mesma proteção das outras tabelas: só a API (service_role) acessa
alter table public.carteira_movimentos enable row level security;
revoke all on table public.carteira_movimentos from anon, authenticated;
grant select, insert, update, delete on table public.carteira_movimentos to service_role;
