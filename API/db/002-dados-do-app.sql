-- Exchanger: tabelas do app (favoritas, diário, alertas, viagem).
-- Rode UMA vez no SQL Editor do Supabase, depois do 001-usuarios.sql.
-- Copiado da seção 8 do design (docs/superpowers/specs/2026-12-09-api-exchanger-design.md).

-- 1. Preferência de notificações (salva agora, usada quando houver push)
alter table public.usuarios
  add column notificacoes_ativas boolean not null default true;

-- 2. Moedas favoritas
create table public.moedas_favoritas (
  usuario_id   bigint      not null references public.usuarios(id) on delete cascade,
  moeda_codigo char(3)     not null check (moeda_codigo ~ '^[A-Z]{3}$'),
  criado_em    timestamptz not null default now(),
  primary key (usuario_id, moeda_codigo)
);

-- 3. Diário de trocas. "origem" deixa a tabela pronta para a carteira no futuro.
--    taxa = quanto 1 unidade de moeda_codigo custou em moeda_base (ex.: 1 USD = 5,56 BRL)
create table public.trocas (
  id           bigint generated always as identity primary key,
  usuario_id   bigint        not null references public.usuarios(id) on delete cascade,
  tipo         text          not null check (tipo in ('compra', 'venda')),
  moeda_codigo char(3)       not null check (moeda_codigo ~ '^[A-Z]{3}$'),
  moeda_base   char(3)       not null default 'BRL' check (moeda_base ~ '^[A-Z]{3}$'),
  valor        numeric(18,4) not null check (valor > 0),
  taxa         numeric(18,6) not null check (taxa > 0),
  descricao    text          not null check (char_length(descricao) between 1 and 120),
  data_troca   date          not null default current_date,
  origem       text          not null default 'diario' check (origem in ('diario', 'carteira')),
  criado_em    timestamptz   not null default now(),
  check (moeda_codigo <> moeda_base)
);
create index trocas_usuario_data_idx on public.trocas (usuario_id, data_troca desc, id desc);

-- 4. Alertas (sem notificação por enquanto)
--    valor_alvo = preço de 1 moeda_destino em moeda_origem (mesma leitura da tela)
create table public.alertas (
  id            bigint generated always as identity primary key,
  usuario_id    bigint        not null references public.usuarios(id) on delete cascade,
  moeda_origem  char(3)       not null check (moeda_origem ~ '^[A-Z]{3}$'),
  moeda_destino char(3)       not null check (moeda_destino ~ '^[A-Z]{3}$'),
  valor_alvo    numeric(18,6) not null check (valor_alvo > 0),
  direcao       text          not null check (direcao in ('acima', 'abaixo')),
  ativo         boolean       not null default true,
  criado_em     timestamptz   not null default now(),
  check (moeda_origem <> moeda_destino)
);
create index alertas_usuario_idx on public.alertas (usuario_id, criado_em desc);

-- 5. Viagem e despesas. O app usa só a viagem mais recente; a tabela aceita várias.
create table public.viagens (
  id           bigint generated always as identity primary key,
  usuario_id   bigint        not null references public.usuarios(id) on delete cascade,
  nome         text          not null default 'Próxima viagem' check (char_length(nome) between 1 and 60),
  moeda_codigo char(3)       not null check (moeda_codigo ~ '^[A-Z]{3}$'),
  orcamento    numeric(14,2) not null check (orcamento > 0),
  criado_em    timestamptz   not null default now()
);
create index viagens_usuario_idx on public.viagens (usuario_id, criado_em desc);

create table public.despesas_viagem (
  id        bigint generated always as identity primary key,
  viagem_id bigint        not null references public.viagens(id) on delete cascade,
  titulo    text          not null check (char_length(titulo) between 1 and 60),
  categoria text          not null check (categoria in ('Estadia', 'Alimentação', 'Locomoção', 'Compras')),
  valor     numeric(14,2) not null check (valor > 0),
  criado_em timestamptz   not null default now()
);
create index despesas_viagem_idx on public.despesas_viagem (viagem_id, criado_em desc);

-- 6. Favoritas padrão para quem já tem conta (as contas novas recebem pela API)
insert into public.moedas_favoritas (usuario_id, moeda_codigo)
select u.id, m.codigo
from public.usuarios u
cross join (values ('USD'), ('EUR'), ('GBP'), ('JPY')) as m(codigo)
on conflict do nothing;

-- 7. Mesma proteção da tabela usuarios: só a API (service_role) acessa
alter table public.moedas_favoritas enable row level security;
alter table public.trocas           enable row level security;
alter table public.alertas          enable row level security;
alter table public.viagens          enable row level security;
alter table public.despesas_viagem  enable row level security;

revoke all on table public.moedas_favoritas, public.trocas, public.alertas,
                    public.viagens, public.despesas_viagem
  from anon, authenticated;

grant select, insert, update, delete on table public.moedas_favoritas, public.trocas,
      public.alertas, public.viagens, public.despesas_viagem
  to service_role;
