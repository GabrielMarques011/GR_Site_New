"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import {
  materialPurchaseSchema,
  quickInsumoSchema,
} from "@/lib/validations/purchase";
import { logAuditEvent } from "@/services/audit";
import { createInsumo } from "@/services/insumos";
import {
  cancelMaterialPurchase,
  createMaterialPurchase,
  updateMaterialPurchase,
  updatePurchaseReceiptPath,
} from "@/services/material-purchases";
import {
  ReceiptValidationError,
  uploadPurchaseReceipt,
} from "@/services/purchase-receipts";

function revalidatePurchasePaths(id?: string) {
  revalidatePath("/administracao/compras");
  revalidatePath("/administracao/insumos");
  if (id) revalidatePath(`/administracao/compras/${id}`);
}

export interface PurchaseFormState {
  error: string | null;
  fieldErrors?: Record<string, string>;
  success?: { purchaseId: string };
}

async function parsePurchaseForm(formData: FormData) {
  const itemsRaw = formData.get("items");
  let items: unknown = [];
  try {
    items = JSON.parse(String(itemsRaw ?? "[]"));
  } catch {
    items = [];
  }

  return materialPurchaseSchema.safeParse({
    category: formData.get("category"),
    supplier_id: formData.get("supplier_id") || null,
    supplier_name: formData.get("supplier_name"),
    items,
  });
}

export async function createPurchaseAction(
  _prevState: PurchaseFormState,
  formData: FormData,
): Promise<PurchaseFormState> {
  const parsed = await parsePurchaseForm(formData);

  if (!parsed.success) {
    return {
      error: "Revise os campos destacados.",
      fieldErrors: Object.fromEntries(
        parsed.error.issues.map((issue) => [
          issue.path.join(".") || "items",
          issue.message,
        ]),
      ),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let purchaseId: string;
  try {
    purchaseId = await createMaterialPurchase({
      category: parsed.data.category,
      supplierId: parsed.data.supplier_id,
      supplierName: parsed.data.supplier_name,
      items: parsed.data.items.map((item) => ({
        insumo_id: item.insumo_id,
        insumo_name: item.insumo_name,
        category: item.category || null,
        is_package: item.is_package,
        units_per_package: item.units_per_package,
        package_count: item.package_count,
        quantity: item.quantity,
        total_paid: item.total_paid,
      })),
      receiptPath: null,
      administratorId: user?.id ?? null,
    });
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Falha ao registrar compra.",
    };
  }

  const receiptFile = formData.get("receipt");
  if (receiptFile instanceof File && receiptFile.size > 0) {
    try {
      const path = await uploadPurchaseReceipt(purchaseId, receiptFile);
      await updatePurchaseReceiptPath(purchaseId, path);
    } catch (error) {
      // A compra já foi registrada — não desfaz nada por causa do
      // comprovante, só avisa que ele não anexou.
      const message =
        error instanceof ReceiptValidationError
          ? error.message
          : "Falha ao anexar o comprovante.";
      await logAuditEvent("purchase.create", "material_purchases", purchaseId, {
        category: parsed.data.category,
        receiptError: message,
      });
      revalidatePurchasePaths(purchaseId);
      return {
        error: `Compra registrada, mas ${message.toLowerCase()} Você pode anexar depois editando a compra.`,
        success: { purchaseId },
      };
    }
  }

  await logAuditEvent("purchase.create", "material_purchases", purchaseId, {
    category: parsed.data.category,
    supplier: parsed.data.supplier_name,
    itemCount: parsed.data.items.length,
  });
  revalidatePurchasePaths(purchaseId);

  return { error: null, success: { purchaseId } };
}

export async function updatePurchaseAction(
  purchaseId: string,
  _prevState: PurchaseFormState,
  formData: FormData,
): Promise<PurchaseFormState> {
  const parsed = await parsePurchaseForm(formData);

  if (!parsed.success) {
    return {
      error: "Revise os campos destacados.",
      fieldErrors: Object.fromEntries(
        parsed.error.issues.map((issue) => [
          issue.path.join(".") || "items",
          issue.message,
        ]),
      ),
    };
  }

  try {
    await updateMaterialPurchase({
      purchaseId,
      category: parsed.data.category,
      supplierId: parsed.data.supplier_id,
      supplierName: parsed.data.supplier_name,
      items: parsed.data.items.map((item) => ({
        insumo_id: item.insumo_id,
        insumo_name: item.insumo_name,
        category: item.category || null,
        is_package: item.is_package,
        units_per_package: item.units_per_package,
        package_count: item.package_count,
        quantity: item.quantity,
        total_paid: item.total_paid,
      })),
      receiptPath: null,
    });
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Falha ao atualizar compra.",
    };
  }

  const receiptFile = formData.get("receipt");
  if (receiptFile instanceof File && receiptFile.size > 0) {
    try {
      const path = await uploadPurchaseReceipt(purchaseId, receiptFile);
      await updatePurchaseReceiptPath(purchaseId, path);
    } catch (error) {
      const message =
        error instanceof ReceiptValidationError
          ? error.message
          : "Falha ao anexar o comprovante.";
      revalidatePurchasePaths(purchaseId);
      return {
        error: `Compra atualizada, mas ${message.toLowerCase()}`,
        success: { purchaseId },
      };
    }
  }

  await logAuditEvent("purchase.update", "material_purchases", purchaseId, {
    category: parsed.data.category,
  });
  revalidatePurchasePaths(purchaseId);

  return { error: null, success: { purchaseId } };
}

export async function cancelPurchaseAction(
  purchaseId: string,
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  try {
    await cancelMaterialPurchase(purchaseId, user?.id ?? null);
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Falha ao cancelar compra.",
    };
  }

  await logAuditEvent("purchase.cancel", "material_purchases", purchaseId);
  revalidatePurchasePaths(purchaseId);
  return { error: null };
}

export interface QuickInsumoState {
  error: string | null;
  fieldErrors?: Record<string, string>;
  success?: {
    id: string;
    name: string;
    category: string | null;
    unit: string;
    is_package_default: boolean;
    units_per_package_default: number | null;
  };
}

export async function createQuickInsumoAction(
  _prevState: QuickInsumoState,
  formData: FormData,
): Promise<QuickInsumoState> {
  const parsed = quickInsumoSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    unit: formData.get("unit"),
    is_package_default: formData.get("is_package_default") === "on",
    units_per_package_default:
      formData.get("units_per_package_default") || null,
  });

  if (!parsed.success) {
    return {
      error: "Revise os campos destacados.",
      fieldErrors: Object.fromEntries(
        parsed.error.issues.map((issue) => [
          issue.path.join("."),
          issue.message,
        ]),
      ),
    };
  }

  try {
    const id = await createInsumo({
      name: parsed.data.name,
      category: parsed.data.category || "",
      unit: parsed.data.unit,
      is_package_default: parsed.data.is_package_default,
      units_per_package_default: parsed.data.units_per_package_default,
      description: "",
      active: true,
    });

    await logAuditEvent("insumo.create", "insumos", id, {
      name: parsed.data.name,
      source: "purchase_quick_create",
    });
    revalidatePurchasePaths();

    return {
      error: null,
      success: {
        id,
        name: parsed.data.name,
        category: parsed.data.category || null,
        unit: parsed.data.unit,
        is_package_default: parsed.data.is_package_default,
        units_per_package_default: parsed.data.units_per_package_default,
      },
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Falha ao criar insumo.",
    };
  }
}
