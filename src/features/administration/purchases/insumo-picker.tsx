"use client";

import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { QuickCreateInsumoModal } from "./quick-create-insumo-modal";

export interface PickerInsumo {
  id: string;
  name: string;
  category: string | null;
  unit: string;
  is_package_default: boolean;
  units_per_package_default: number | null;
}

/** Lista filtrável simples (sem biblioteca de combobox no projeto) — o
 * catálogo de insumos é pequeno o bastante pra filtrar no cliente sem busca
 * no servidor. Mesmo padrão de `ProductPicker` (que esta substitui). */
export function InsumoPicker({
  insumos,
  value,
  onSelect,
  onInsumoCreated,
}: {
  insumos: PickerInsumo[];
  value: { insumoId: string; insumoName: string } | null;
  onSelect: (insumo: PickerInsumo) => void;
  onInsumoCreated: (insumo: PickerInsumo) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return insumos.slice(0, 20);
    return insumos
      .filter(
        (insumo) =>
          insumo.name.toLowerCase().includes(term) ||
          (insumo.category ?? "").toLowerCase().includes(term),
      )
      .slice(0, 20);
  }, [insumos, query]);

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
          <Input
            value={open ? query : (value?.insumoName ?? query)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder="Buscar insumo..."
            className="pl-9"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCreateOpen(true)}
          aria-label="Criar insumo novo"
        >
          <Plus className="size-4" />
        </Button>
      </div>

      {open && (
        <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-ink-100 bg-white py-1 shadow-lg shadow-ink-900/10">
          {filtered.length === 0 ? (
            <p className="px-3 py-2 text-sm text-ink-500">
              Nenhum insumo encontrado.
            </p>
          ) : (
            filtered.map((insumo) => (
              <button
                key={insumo.id}
                type="button"
                onClick={() => {
                  onSelect(insumo);
                  setQuery("");
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-lilac-50"
              >
                <span className="text-ink-900">{insumo.name}</span>
                <span className="shrink-0 text-xs text-ink-500">
                  {insumo.category || insumo.unit}
                </span>
              </button>
            ))
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setCreateOpen(true);
            }}
            className="flex w-full items-center gap-2 border-t border-ink-100 px-3 py-2 text-left text-sm font-medium text-lilac-700 hover:bg-lilac-50"
          >
            <Plus className="size-3.5" /> Criar insumo novo
          </button>
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <QuickCreateInsumoModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          onInsumoCreated(created);
          onSelect(created);
          setCreateOpen(false);
        }}
      />
    </div>
  );
}
