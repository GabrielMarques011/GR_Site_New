import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { updateInsumoAction } from "@/features/administration/insumos/actions";
import { InsumoForm } from "@/features/administration/insumos/insumo-form";
import { InsumoPurchaseHistory } from "@/features/administration/insumos/insumo-purchase-history";
import { getInsumoById, getInsumoPurchaseHistory } from "@/services/insumos";

export const metadata: Metadata = { title: "Editar insumo" };

interface EditInsumoPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditInsumoPage({ params }: EditInsumoPageProps) {
  const { id } = await params;
  const [insumo, history] = await Promise.all([
    getInsumoById(id),
    getInsumoPurchaseHistory(id),
  ]);

  if (!insumo) {
    notFound();
  }

  async function handleSubmit(formData: FormData) {
    "use server";
    return updateInsumoAction(id, { error: null }, formData);
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">
        Editar insumo
      </h1>
      <p className="mt-1 text-sm text-ink-500">{insumo.name}</p>

      <div className="mt-6 max-w-xl rounded-2xl border border-ink-100 bg-white p-6">
        <InsumoForm insumo={insumo} onSubmitAction={handleSubmit} />
      </div>

      <div className="mt-8 max-w-3xl">
        <h2 className="font-display text-lg font-semibold text-ink-900">
          Histórico de compras
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          Acompanhe a evolução do custo unitário deste insumo entre compras.
        </p>
        <div className="mt-4">
          <InsumoPurchaseHistory entries={history} />
        </div>
      </div>
    </div>
  );
}
