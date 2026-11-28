-- =============================================================================
-- Migration: 0012_insumos
-- Status:     PROPOSTA — NÃO APLICADA AUTOMATICAMENTE
-- =============================================================================
-- Troca a referência usada pela tela de Compra de Materiais
-- (`/administracao/compras`): em vez de produtos cadastrados (que são o que
-- a loja VENDE), as compras passam a referenciar **insumos** (matéria-prima
-- usada na fabricação dos personalizados — caneca em branco, papel
-- fotográfico, tinta etc.), com cálculo automático de custo unitário e
-- histórico de preço por insumo.
--
-- Reaproveita a estrutura existente (`material_purchases`/
-- `material_purchase_items`) em vez de duplicá-la — pedido explícito do
-- briefing ("substituir A REFERÊNCIA atual", não criar uma segunda tela).
-- Compras antigas (ligadas a `product_id`, já com o estoque somado no
-- passado) continuam existindo e sendo exibidas exatamente como estão; só
-- compras NOVAS passam a preencher `insumo_id` em vez de `product_id`.
--
-- Mudança de comportamento, por pedido explícito (seção 8 do briefing): a
-- partir de agora, comprar um insumo NUNCA mais soma no estoque de nenhum
-- produto. As três funções (`create_material_purchase`,
-- `update_material_purchase`, `cancel_material_purchase`) são reescritas
-- para não tocar mais em `products`/`stock_movements` — o estoque de um
-- produto da Loja passa a ser editado manualmente na tela do produto.
--
-- Nada destrutivo: só `add column` (novas, nullable), alargamento de
-- precisão numérica (nunca perde dado já gravado) e `create or replace
-- function` (mesmos nomes, sem dropar nada).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. insumos — cadastro reutilizável de matéria-prima/material
-- -----------------------------------------------------------------------------
create table if not exists public.insumos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  unit text not null default 'unidade',
  is_package_default boolean not null default false,
  units_per_package_default integer,
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists insumos_name_idx on public.insumos (name);

alter table public.insumos enable row level security;

create policy "insumos_admin_all"
  on public.insumos for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 2. material_purchase_items — ganha a referência a insumo, em paralelo à
--    referência antiga a produto (que fica congelada, só leitura histórica).
-- -----------------------------------------------------------------------------
alter table public.material_purchase_items
  add column if not exists insumo_id uuid references public.insumos(id) on delete set null,
  add column if not exists insumo_name_snapshot text,
  add column if not exists category_snapshot text,
  add column if not exists is_package boolean,
  add column if not exists units_per_package integer,
  add column if not exists package_count integer;

-- Itens antigos sempre tinham product_name_snapshot; itens novos (insumo)
-- não preenchem mais essa coluna — deixa de ser obrigatória.
alter table public.material_purchase_items
  alter column product_name_snapshot drop not null;

-- Garante que todo item (antigo ou novo) está ligado a exatamente uma
-- referência — nunca as duas, nunca nenhuma.
alter table public.material_purchase_items
  drop constraint if exists material_purchase_items_reference_check;
alter table public.material_purchase_items
  add constraint material_purchase_items_reference_check
  check (
    (product_id is not null and insumo_id is null)
    or (product_id is null and insumo_id is not null)
  );

-- Custo unitário não pode mais ser arredondado para 2 casas no banco — o
-- pedido quer o valor interno preciso (ex: R$0,2998/folha), arredondando só
-- na exibição. Alargar a precisão é seguro: nunca perde dado já gravado.
alter table public.material_purchase_items
  alter column unit_price type numeric(14, 6);

-- -----------------------------------------------------------------------------
-- 3. Funções — reescritas para trabalhar com insumos, sem nenhum efeito
--    colateral em `products`/`stock_movements`.
-- -----------------------------------------------------------------------------

-- p_items: jsonb array de
--   {"insumo_id": uuid, "insumo_name": text, "category": text,
--    "is_package": bool, "units_per_package": int|null,
--    "package_count": int|null, "quantity": int, "total_paid": numeric}
create or replace function public.create_material_purchase(
  p_category text,
  p_supplier_id uuid,
  p_supplier_name text,
  p_items jsonb,
  p_receipt_path text,
  p_administrator_id uuid
)
returns uuid
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_purchase_id uuid;
  v_item jsonb;
  v_total numeric(10, 2) := 0;
  v_quantity int;
  v_total_paid numeric(10, 2);
  v_unit_price numeric(14, 6);
begin
  if jsonb_array_length(p_items) = 0 then
    raise exception 'A compra precisa ter pelo menos um item.';
  end if;

  insert into public.material_purchases (
    category, supplier_id, supplier_name_snapshot, total_value,
    receipt_path, administrator_id
  ) values (
    p_category, p_supplier_id, p_supplier_name, 0,
    p_receipt_path, p_administrator_id
  )
  returning id into v_purchase_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::int;
    v_total_paid := (v_item->>'total_paid')::numeric(10, 2);

    if v_quantity <= 0 then
      raise exception 'A quantidade total adquirida precisa ser maior que zero.';
    end if;
    if v_total_paid < 0 then
      raise exception 'O valor pago não pode ser negativo.';
    end if;

    v_unit_price := round(v_total_paid / v_quantity, 6);
    v_total := v_total + v_total_paid;

    insert into public.material_purchase_items (
      purchase_id, insumo_id, insumo_name_snapshot, category_snapshot,
      is_package, units_per_package, package_count,
      quantity, unit_price, subtotal
    ) values (
      v_purchase_id,
      (v_item->>'insumo_id')::uuid,
      v_item->>'insumo_name',
      v_item->>'category',
      coalesce((v_item->>'is_package')::boolean, false),
      (v_item->>'units_per_package')::int,
      (v_item->>'package_count')::int,
      v_quantity,
      v_unit_price,
      v_total_paid
    );
  end loop;

  update public.material_purchases
  set total_value = v_total, updated_at = now()
  where id = v_purchase_id;

  return v_purchase_id;
end;
$$;

grant execute on function public.create_material_purchase(
  text, uuid, text, jsonb, text, uuid
) to authenticated;

-- Substitui todos os itens de uma compra ativa pelos itens novos — sem
-- nenhuma reversão/reaplicação de estoque (não existe mais estoque
-- envolvido nesta tela).
create or replace function public.update_material_purchase(
  p_purchase_id uuid,
  p_category text,
  p_supplier_id uuid,
  p_supplier_name text,
  p_items jsonb,
  p_receipt_path text
)
returns void
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_item jsonb;
  v_total numeric(10, 2) := 0;
  v_quantity int;
  v_total_paid numeric(10, 2);
  v_unit_price numeric(14, 6);
begin
  if jsonb_array_length(p_items) = 0 then
    raise exception 'A compra precisa ter pelo menos um item.';
  end if;

  if not exists (
    select 1 from public.material_purchases
    where id = p_purchase_id and status = 'ativa'
  ) then
    raise exception 'Só é possível editar uma compra ativa.';
  end if;

  delete from public.material_purchase_items where purchase_id = p_purchase_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::int;
    v_total_paid := (v_item->>'total_paid')::numeric(10, 2);

    if v_quantity <= 0 then
      raise exception 'A quantidade total adquirida precisa ser maior que zero.';
    end if;
    if v_total_paid < 0 then
      raise exception 'O valor pago não pode ser negativo.';
    end if;

    v_unit_price := round(v_total_paid / v_quantity, 6);
    v_total := v_total + v_total_paid;

    insert into public.material_purchase_items (
      purchase_id, insumo_id, insumo_name_snapshot, category_snapshot,
      is_package, units_per_package, package_count,
      quantity, unit_price, subtotal
    ) values (
      p_purchase_id,
      (v_item->>'insumo_id')::uuid,
      v_item->>'insumo_name',
      v_item->>'category',
      coalesce((v_item->>'is_package')::boolean, false),
      (v_item->>'units_per_package')::int,
      (v_item->>'package_count')::int,
      v_quantity,
      v_unit_price,
      v_total_paid
    );
  end loop;

  update public.material_purchases
  set category = p_category,
      supplier_id = p_supplier_id,
      supplier_name_snapshot = p_supplier_name,
      total_value = v_total,
      receipt_path = coalesce(p_receipt_path, receipt_path),
      updated_at = now()
  where id = p_purchase_id;
end;
$$;

grant execute on function public.update_material_purchase(
  uuid, text, uuid, text, jsonb, text
) to authenticated;

-- Cancela (estorna) uma compra: só marca o status — não existe mais
-- estoque de produto para reverter.
create or replace function public.cancel_material_purchase(
  p_purchase_id uuid,
  p_administrator_id uuid
)
returns void
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from public.material_purchases
    where id = p_purchase_id and status = 'ativa'
  ) then
    raise exception 'Essa compra já está cancelada.';
  end if;

  update public.material_purchases
  set status = 'cancelada',
      cancelled_at = now(),
      cancelled_by = p_administrator_id,
      updated_at = now()
  where id = p_purchase_id;
end;
$$;

grant execute on function public.cancel_material_purchase(uuid, uuid) to authenticated;
