"use client";

import { useRouter } from "next/navigation";

import type { PickerInsumo } from "./insumo-picker";
import { PurchaseForm } from "./purchase-form";

export function NewPurchaseClient({
  insumos,
  suppliers,
}: {
  insumos: PickerInsumo[];
  suppliers: { id: string; name: string }[];
}) {
  const router = useRouter();

  return (
    <PurchaseForm
      mode="create"
      insumos={insumos}
      suppliers={suppliers}
      onSaved={(purchaseId) => {
        router.push(`/administracao/compras/${purchaseId}`);
      }}
    />
  );
}
