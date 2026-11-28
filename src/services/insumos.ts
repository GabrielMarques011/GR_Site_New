import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { InsumoFormValues } from "@/lib/validations/insumo";
import type { Insumo, InsumoPurchaseHistoryEntry } from "@/types/domain";

const INSUMO_SELECT =
  "id, name, category, unit, is_package_default, units_per_package_default, description, active, created_at, updated_at";

/** Degrada para `[]` (nunca lança) — se a migration 0012 ainda não tiver
 * sido aplicada, o resto do painel continua funcionando normalmente. */
export async function getActiveInsumos(): Promise<Insumo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("insumos")
    .select(INSUMO_SELECT)
    .eq("active", true)
    .order("name", { ascending: true });

  if (error) {
    console.error("Falha ao carregar insumos:", error.message);
    return [];
  }

  return data ?? [];
}

export async function getAdminInsumos(): Promise<Insumo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("insumos")
    .select(INSUMO_SELECT)
    .order("name", { ascending: true });

  if (error) {
    console.error("Falha ao carregar insumos (admin):", error.message);
    return [];
  }

  return data ?? [];
}

export async function getInsumoById(id: string): Promise<Insumo | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("insumos")
    .select(INSUMO_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Falha ao carregar insumo: ${error.message}`);
  }

  return data;
}

function toInsumoPayload(values: InsumoFormValues) {
  return {
    name: values.name,
    category: values.category || null,
    unit: values.unit,
    is_package_default: values.is_package_default,
    units_per_package_default: values.units_per_package_default,
    description: values.description || null,
    active: values.active,
  };
}

export async function createInsumo(values: InsumoFormValues): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("insumos")
    .insert(toInsumoPayload(values))
    .select("id")
    .single();

  if (error) {
    throw new Error(`Falha ao criar insumo: ${error.message}`);
  }

  return data.id;
}

export async function updateInsumo(
  id: string,
  values: InsumoFormValues,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("insumos")
    .update(toInsumoPayload(values))
    .eq("id", id);

  if (error) {
    throw new Error(`Falha ao atualizar insumo: ${error.message}`);
  }
}

export async function setInsumoActive(
  id: string,
  active: boolean,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("insumos")
    .update({ active })
    .eq("id", id);

  if (error) {
    throw new Error(`Falha ao atualizar status do insumo: ${error.message}`);
  }
}

/**
 * Histórico de compras de um insumo, mais antiga primeiro, com a variação
 * de custo unitário em relação à compra ativa anterior já calculada — só
 * considera compras `ativa` (uma compra cancelada não é um preço "de
 * verdade" para efeito de comparação, mesmo continuando visível no
 * histórico da compra em si).
 */
export async function getInsumoPurchaseHistory(
  insumoId: string,
): Promise<InsumoPurchaseHistoryEntry[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("material_purchase_items")
    .select(
      "id, created_at, quantity, unit_price, subtotal, is_package, units_per_package, package_count, purchase:material_purchases!inner( id, created_at, status, supplier_name_snapshot )",
    )
    .eq("insumo_id", insumoId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Falha ao carregar histórico do insumo:", error.message);
    return [];
  }

  type Row = {
    id: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    is_package: boolean | null;
    units_per_package: number | null;
    package_count: number | null;
    purchase: {
      id: string;
      created_at: string;
      status: "ativa" | "cancelada";
      supplier_name_snapshot: string;
    } | null;
  };

  const rows = ((data ?? []) as unknown as Row[]).filter((row) => row.purchase);

  let previousActiveCost: number | null = null;
  const entries: InsumoPurchaseHistoryEntry[] = [];

  for (const row of rows) {
    const purchase = row.purchase!;
    const isActive = purchase.status === "ativa";

    const previousUnitCost = isActive ? previousActiveCost : null;
    const priceDiff =
      previousUnitCost != null ? row.unit_price - previousUnitCost : null;
    const priceChangePercent =
      previousUnitCost != null && previousUnitCost > 0
        ? (priceDiff! / previousUnitCost) * 100
        : null;

    entries.push({
      purchaseId: purchase.id,
      itemId: row.id,
      createdAt: purchase.created_at,
      supplierName: purchase.supplier_name_snapshot,
      status: purchase.status,
      isPackage: row.is_package ?? false,
      unitsPerPackage: row.units_per_package,
      packageCount: row.package_count,
      quantity: row.quantity,
      totalPaid: row.subtotal,
      unitCost: row.unit_price,
      previousUnitCost,
      priceDiff,
      priceChangePercent,
    });

    if (isActive) previousActiveCost = row.unit_price;
  }

  return entries.reverse();
}
