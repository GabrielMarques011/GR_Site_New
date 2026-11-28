"use client";

import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

import { createQuickInsumoAction } from "./actions";
import type { PickerInsumo } from "./insumo-picker";

export function QuickCreateInsumoModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (insumo: PickerInsumo) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [unit, setUnit] = useState("unidade");
  const [isPackageDefault, setIsPackageDefault] = useState(false);
  const [unitsPerPackageDefault, setUnitsPerPackageDefault] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function reset() {
    setName("");
    setCategory("");
    setUnit("unidade");
    setIsPackageDefault(false);
    setUnitsPerPackageDefault("");
    setError(null);
    setFieldErrors({});
  }

  function handleClose() {
    reset();
    onClose();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    // Mesmo cuidado de QuickCreateProductModal: o Modal renderiza via
    // portal, mas eventos sintéticos do React continuam borbulhando pela
    // árvore de componentes (não pelo DOM) até o <form> da compra.
    event.stopPropagation();
    setError(null);
    setFieldErrors({});

    const formData = new FormData();
    formData.set("name", name);
    formData.set("category", category);
    formData.set("unit", unit);
    if (isPackageDefault) formData.set("is_package_default", "on");
    formData.set("units_per_package_default", unitsPerPackageDefault);

    startTransition(async () => {
      const result = await createQuickInsumoAction({ error: null }, formData);
      if (result.error) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      if (result.success) {
        onCreated(result.success);
        reset();
      }
    });
  }

  return (
    <Modal open={open} onClose={handleClose} title="Criar insumo rápido">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Alert variant="danger">{error}</Alert>}

        <Field
          label="Nome do insumo"
          htmlFor="quick-insumo-name"
          error={fieldErrors.name}
          required
        >
          <Input
            id="quick-insumo-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex: Folha Fotográfica 180g"
            required
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Categoria (opcional)"
            htmlFor="quick-insumo-category"
            error={fieldErrors.category}
          >
            <Input
              id="quick-insumo-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="Ex: Papelaria"
            />
          </Field>

          <Field
            label="Unidade de medida"
            htmlFor="quick-insumo-unit"
            error={fieldErrors.unit}
            required
          >
            <Input
              id="quick-insumo-unit"
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              placeholder="unidade"
              required
            />
          </Field>
        </div>

        <div className="rounded-xl border border-ink-100 p-3">
          <label className="flex items-center gap-2 text-sm font-medium text-ink-900">
            <input
              type="checkbox"
              className="size-4 rounded border-ink-300"
              checked={isPackageDefault}
              onChange={(event) => setIsPackageDefault(event.target.checked)}
            />
            Costuma vir em pacote?
          </label>

          {isPackageDefault && (
            <div className="mt-3">
              <Field
                label="Unidades por pacote (padrão)"
                htmlFor="quick-insumo-units-per-package"
                error={fieldErrors.units_per_package_default}
              >
                <Input
                  id="quick-insumo-units-per-package"
                  type="number"
                  min="1"
                  step="1"
                  value={unitsPerPackageDefault}
                  onChange={(event) =>
                    setUnitsPerPackageDefault(event.target.value)
                  }
                />
              </Field>
            </div>
          )}
        </div>

        <p className="text-xs text-ink-500">
          O insumo nasce ativo e já disponível para seleção em novas compras —
          você pode revisar os demais detalhes depois, na tela de Insumos.
        </p>

        <div className="flex justify-end gap-3 pt-1">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" isLoading={pending}>
            Criar insumo
          </Button>
        </div>
      </form>
    </Modal>
  );
}
