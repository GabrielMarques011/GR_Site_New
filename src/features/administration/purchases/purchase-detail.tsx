"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Pencil, Undo2 } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils/currency";
import type { MaterialPurchaseWithItems } from "@/types/domain";

import { cancelPurchaseAction } from "./actions";
import type { PickerInsumo } from "./insumo-picker";
import { PurchaseForm } from "./purchase-form";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

function formatUnitCost(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Math.abs(rounded - value) < 0.001) {
    return formatCurrency(value);
  }
  return `R$ ${value.toFixed(4)}`;
}

export function PurchaseDetail({
  purchase,
  receiptUrl,
  administratorName,
  insumos,
  suppliers,
}: {
  purchase: MaterialPurchaseWithItems;
  receiptUrl: string | null;
  administratorName: string | null;
  insumos: PickerInsumo[];
  suppliers: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleCancelPurchase() {
    if (
      !confirm(
        "Tem certeza que deseja cancelar esta compra? Ela deixa de contar no histórico de custos deste insumo.",
      )
    ) {
      return;
    }
    setCancelError(null);
    startTransition(async () => {
      const result = await cancelPurchaseAction(purchase.id);
      if (result.error) {
        setCancelError(result.error);
        return;
      }
      router.refresh();
    });
  }

  if (editing) {
    return (
      <div className="rounded-2xl border border-ink-100 bg-white p-5 sm:p-6">
        <PurchaseForm
          mode="edit"
          purchase={purchase}
          insumos={insumos}
          suppliers={suppliers}
          onSaved={() => {
            setEditing(false);
            router.refresh();
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {cancelError && <Alert variant="danger">{cancelError}</Alert>}

      <div className="rounded-2xl border border-ink-100 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-ink-900">
                {purchase.supplier_name_snapshot}
              </h2>
              <Badge variant="lilac">{purchase.category}</Badge>
              {purchase.status === "cancelada" && (
                <Badge variant="danger">Cancelada</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-ink-500">
              Registrada em{" "}
              {dateFormatter.format(new Date(purchase.created_at))}
              {administratorName && ` por ${administratorName}`}
            </p>
            {purchase.status === "cancelada" && purchase.cancelled_at && (
              <p className="mt-1 text-sm text-danger-600">
                Cancelada em{" "}
                {dateFormatter.format(new Date(purchase.cancelled_at))}
              </p>
            )}
          </div>

          {purchase.status === "ativa" && (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditing(true)}
              >
                <Pencil className="size-3.5" /> Editar
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={handleCancelPurchase}
                isLoading={pending}
              >
                <Undo2 className="size-3.5" /> Cancelar compra
              </Button>
            </div>
          )}
        </div>

        <ul className="mt-4 space-y-2 border-t border-ink-100 pt-4 text-sm">
          {purchase.items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-4"
            >
              <span className="text-ink-700">
                {item.insumo_id ? (
                  <>
                    {item.is_package
                      ? `${item.package_count} pacote(s) × ${item.units_per_package} (${item.quantity} un.)`
                      : `${item.quantity}x`}{" "}
                    <Link
                      href={`/administracao/insumos/${item.insumo_id}`}
                      className="font-medium hover:text-lilac-700 hover:underline"
                    >
                      {item.insumo_name_snapshot}
                    </Link>
                  </>
                ) : (
                  <>
                    {item.quantity}x {item.product_name_snapshot}{" "}
                    <Badge variant="neutral">registro antigo</Badge>
                  </>
                )}
              </span>
              <span className="text-ink-500">
                {formatUnitCost(item.unit_price)} un. ·{" "}
                <span className="font-medium text-ink-900">
                  {formatCurrency(item.subtotal)}
                </span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-center justify-between border-t border-ink-100 pt-4">
          {receiptUrl ? (
            <a
              href={receiptUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-lilac-700 hover:underline"
            >
              <FileText className="size-4" /> Ver comprovante
            </a>
          ) : (
            <span className="text-sm text-ink-400">
              Sem comprovante anexado
            </span>
          )}

          <p className="font-display text-xl font-semibold text-ink-900">
            Total {formatCurrency(purchase.total_value)}
          </p>
        </div>
      </div>
    </div>
  );
}
