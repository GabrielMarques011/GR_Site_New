"use client";

import { useState, useTransition } from "react";
import { Paperclip, Plus, Trash2 } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils/currency";
import type { MaterialPurchaseWithItems } from "@/types/domain";

import { createPurchaseAction, updatePurchaseAction } from "./actions";
import { InsumoPicker, type PickerInsumo } from "./insumo-picker";
import { SupplierInput } from "./supplier-input";

interface ItemRow {
  key: string;
  insumoId: string;
  insumoName: string;
  category: string;
  isPackage: boolean;
  unitsPerPackage: string;
  packageCount: string;
  quantity: string;
  totalPaid: string;
}

/** `key` vem de quem chama (nunca gerado aqui) — a primeira linha nasce
 * junto com o `useState` inicial, que roda tanto no servidor (SSR) quanto
 * no cliente (hidratação); usar `crypto.randomUUID()" ali geraria valores
 * diferentes nos dois lados e quebraria a hidratação. Linhas adicionadas
 * depois (clique em "Adicionar item") só acontecem no navegador, aí sim
 * `crypto.randomUUID()` é seguro. */
function emptyRow(key: string): ItemRow {
  return {
    key,
    insumoId: "",
    insumoName: "",
    category: "",
    isPackage: false,
    unitsPerPackage: "",
    packageCount: "",
    quantity: "",
    totalPaid: "",
  };
}

/** Quantidade total de unidades adquiridas nesta linha — pacote (contagem ×
 * unidades por pacote) ou avulso (quantidade digitada direto). */
function totalUnits(row: ItemRow): number {
  if (row.isPackage) {
    return (Number(row.unitsPerPackage) || 0) * (Number(row.packageCount) || 0);
  }
  return Number(row.quantity) || 0;
}

/** Custo por unidade = valor total pago ÷ quantidade total — nunca
 * digitado, sempre calculado (pedido explícito). */
function unitCost(row: ItemRow): number {
  const units = totalUnits(row);
  if (units <= 0) return 0;
  return (Number(row.totalPaid) || 0) / units;
}

export function PurchaseForm({
  mode,
  purchase,
  insumos,
  suppliers,
  onSaved,
}: {
  mode: "create" | "edit";
  purchase?: MaterialPurchaseWithItems;
  insumos: PickerInsumo[];
  suppliers: { id: string; name: string }[];
  onSaved: (purchaseId: string) => void;
}) {
  const [availableInsumos, setAvailableInsumos] = useState(insumos);
  const [category, setCategory] = useState(purchase?.category ?? "");
  const [supplierName, setSupplierName] = useState(
    purchase?.supplier_name_snapshot ?? "",
  );
  const [supplierId, setSupplierId] = useState<string | null>(
    purchase?.supplier_id ?? null,
  );
  // Itens de compras antigas (ligadas a produto, sem insumo_id) são só
  // leitura — exibidos abaixo, nunca entram nas linhas editáveis.
  const legacyItems = (purchase?.items ?? []).filter((item) => !item.insumo_id);
  const [rows, setRows] = useState<ItemRow[]>(
    purchase && purchase.items.some((item) => item.insumo_id)
      ? purchase.items
          .filter((item) => item.insumo_id)
          .map((item) => ({
            key: item.id,
            insumoId: item.insumo_id ?? "",
            insumoName: item.insumo_name_snapshot ?? "",
            category: item.category_snapshot ?? "",
            isPackage: item.is_package ?? false,
            unitsPerPackage: item.units_per_package
              ? String(item.units_per_package)
              : "",
            packageCount: item.package_count ? String(item.package_count) : "",
            quantity: String(item.quantity),
            totalPaid: String(item.subtotal),
          }))
      : [emptyRow("row-0")],
  );
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const total = rows.reduce(
    (sum, row) => sum + (Number(row.totalPaid) || 0),
    0,
  );

  function updateRow(key: string, patch: Partial<ItemRow>) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function addRow() {
    setRows((current) => [...current, emptyRow(crypto.randomUUID())]);
  }

  function removeRow(key: string) {
    setRows((current) =>
      current.length > 1 ? current.filter((row) => row.key !== key) : current,
    );
  }

  function handleSupplierSelect(name: string) {
    setSupplierName(name);
    const existing = suppliers.find(
      (s) => s.name.toLowerCase() === name.toLowerCase(),
    );
    setSupplierId(existing?.id ?? null);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!category.trim()) {
      setFieldErrors({ category: "Informe a categoria da compra" });
      return;
    }
    if (!supplierName.trim()) {
      setFieldErrors({ supplier_name: "Informe o fornecedor" });
      return;
    }

    const items = rows
      .filter((row) => row.insumoId)
      .map((row) => ({
        insumo_id: row.insumoId,
        insumo_name: row.insumoName,
        category: row.category || null,
        is_package: row.isPackage,
        units_per_package: row.isPackage
          ? Number(row.unitsPerPackage) || null
          : null,
        package_count: row.isPackage ? Number(row.packageCount) || null : null,
        quantity: totalUnits(row),
        total_paid: Number(row.totalPaid) || 0,
      }));

    if (items.length === 0) {
      setError("Adicione pelo menos um item com insumo selecionado.");
      return;
    }

    const formData = new FormData();
    formData.set("category", category.trim());
    formData.set("supplier_id", supplierId ?? "");
    formData.set("supplier_name", supplierName.trim());
    formData.set("items", JSON.stringify(items));
    if (receiptFile) formData.set("receipt", receiptFile);

    startTransition(async () => {
      const action =
        mode === "create"
          ? createPurchaseAction
          : (
              prevState: Parameters<typeof updatePurchaseAction>[1],
              fd: FormData,
            ) => updatePurchaseAction(purchase!.id, prevState, fd);

      const result = await action({ error: null }, formData);

      if (result.error && !result.success) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      if (result.success) {
        if (result.error) setError(result.error);
        onSaved(result.success.purchaseId);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Categoria da compra"
          htmlFor="purchase-category"
          error={fieldErrors.category}
          hint="Ex: Papelaria, Embalagens, Equipamentos"
          required
        >
          <Input
            id="purchase-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="Ex: Papelaria"
          />
        </Field>

        <Field
          label="Fornecedor"
          htmlFor="purchase-supplier"
          error={fieldErrors.supplier_name}
          required
        >
          <SupplierInput
            suppliers={suppliers.map((s) => ({
              id: s.id,
              name: s.name,
              created_at: "",
            }))}
            value={supplierName}
            onChange={handleSupplierSelect}
          />
        </Field>
      </div>

      {legacyItems.length > 0 && (
        <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 p-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-500">
            Itens desta compra registrados antes da mudança para insumos
            (somente leitura)
          </p>
          <ul className="space-y-1 text-sm text-ink-700">
            {legacyItems.map((item) => (
              <li key={item.id} className="flex justify-between gap-4">
                <span>
                  {item.quantity}x {item.product_name_snapshot}
                </span>
                <span>{formatCurrency(item.subtotal)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="border-t border-ink-100 pt-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink-900">Insumos</h3>
          <Button type="button" variant="outline" size="sm" onClick={addRow}>
            <Plus className="size-3.5" /> Adicionar item
          </Button>
        </div>

        <div className="flex flex-col gap-3">
          {rows.map((row) => {
            const units = totalUnits(row);
            const cost = unitCost(row);
            return (
              <div
                key={row.key}
                className="flex flex-col gap-3 rounded-xl border border-ink-100 p-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="sm:flex-1">
                    <Field label="Insumo" htmlFor={`insumo-${row.key}`}>
                      <InsumoPicker
                        insumos={availableInsumos}
                        value={
                          row.insumoId
                            ? {
                                insumoId: row.insumoId,
                                insumoName: row.insumoName,
                              }
                            : null
                        }
                        onSelect={(selected) =>
                          updateRow(row.key, {
                            insumoId: selected.id,
                            insumoName: selected.name,
                            category: selected.category ?? "",
                            isPackage: selected.is_package_default,
                            unitsPerPackage:
                              selected.units_per_package_default != null
                                ? String(selected.units_per_package_default)
                                : "",
                          })
                        }
                        onInsumoCreated={(created) =>
                          setAvailableInsumos((current) => [
                            created,
                            ...current,
                          ])
                        }
                      />
                    </Field>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeRow(row.key)}
                    aria-label="Remover item"
                    className="focus-ring flex size-9 items-center justify-center self-end rounded-lg text-danger-600 hover:bg-danger-100"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <label className="flex items-center gap-2 text-sm font-medium text-ink-900">
                  <input
                    type="checkbox"
                    className="size-4 rounded border-ink-300"
                    checked={row.isPackage}
                    onChange={(event) =>
                      updateRow(row.key, { isPackage: event.target.checked })
                    }
                  />
                  É pacote?
                </label>

                <div className="flex flex-wrap items-end gap-3">
                  {row.isPackage ? (
                    <>
                      <Field
                        label="Unidades por pacote"
                        htmlFor={`units-${row.key}`}
                        className="w-32"
                      >
                        <Input
                          id={`units-${row.key}`}
                          type="number"
                          min="1"
                          step="1"
                          value={row.unitsPerPackage}
                          onChange={(event) =>
                            updateRow(row.key, {
                              unitsPerPackage: event.target.value,
                            })
                          }
                        />
                      </Field>
                      <Field
                        label="Qtd. de pacotes"
                        htmlFor={`packages-${row.key}`}
                        className="w-32"
                      >
                        <Input
                          id={`packages-${row.key}`}
                          type="number"
                          min="1"
                          step="1"
                          value={row.packageCount}
                          onChange={(event) =>
                            updateRow(row.key, {
                              packageCount: event.target.value,
                            })
                          }
                        />
                      </Field>
                    </>
                  ) : (
                    <Field
                      label="Quantidade"
                      htmlFor={`quantity-${row.key}`}
                      className="w-32"
                    >
                      <Input
                        id={`quantity-${row.key}`}
                        type="number"
                        min="1"
                        step="1"
                        value={row.quantity}
                        onChange={(event) =>
                          updateRow(row.key, { quantity: event.target.value })
                        }
                      />
                    </Field>
                  )}

                  <Field
                    label="Valor total pago"
                    htmlFor={`total-paid-${row.key}`}
                    className="w-36"
                  >
                    <Input
                      id={`total-paid-${row.key}`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.totalPaid}
                      onChange={(event) =>
                        updateRow(row.key, { totalPaid: event.target.value })
                      }
                    />
                  </Field>

                  <div className="flex flex-col gap-1 pb-2">
                    <span className="text-xs text-ink-500">
                      {units > 0 ? `${units} un. no total` : "—"}
                    </span>
                    <span className="text-sm font-semibold text-ink-900">
                      Custo unitário: {formatCurrency(cost)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-ink-100 pt-5 sm:flex-row sm:items-end sm:justify-between">
        <Field
          label="Comprovante (opcional)"
          htmlFor="purchase-receipt"
          hint="PDF, JPG, PNG ou WEBP, até 8MB"
        >
          <label className="flex max-w-xs cursor-pointer items-center gap-2 rounded-lg border border-dashed border-ink-300 px-3 py-2 text-sm text-ink-600 hover:bg-ink-50">
            <Paperclip className="size-4 shrink-0" />
            <span className="truncate">
              {receiptFile ? receiptFile.name : "Escolher arquivo"}
            </span>
            <input
              id="purchase-receipt"
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) =>
                setReceiptFile(event.target.files?.[0] ?? null)
              }
            />
          </label>
        </Field>

        <div className="text-right">
          <p className="text-sm text-ink-500">Total geral da compra</p>
          <p className="font-display text-2xl font-semibold text-ink-900">
            {formatCurrency(total)}
          </p>
        </div>
      </div>

      <Button type="submit" size="lg" isLoading={pending}>
        {mode === "create" ? "Registrar compra" : "Salvar alterações"}
      </Button>
    </form>
  );
}
