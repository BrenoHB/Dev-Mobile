alter table public.carteira_movimentos
  drop constraint carteira_movimentos_tipo_check,
  drop constraint carteira_movimentos_check,
  add constraint carteira_movimentos_check check (
    (tipo = 'deposito' and moeda_codigo is null and quantidade is null and taxa is null)
    or (tipo in ('compra', 'venda') and moeda_codigo is not null and quantidade is not null and taxa is not null)
  );
