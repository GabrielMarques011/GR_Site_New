import type { Metadata } from "next";

import { createInsumoAction } from "@/features/administration/insumos/actions";
import { InsumoForm } from "@/features/administration/insumos/insumo-form";

export const metadata: Metadata = { title: "Novo insumo" };

export default function NewInsumoPage() {
  async function handleSubmit(formData: FormData) {
    "use server";
    return createInsumoAction({ error: null }, formData);
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">
        Novo insumo
      </h1>

      <div className="mt-6 max-w-xl rounded-2xl border border-ink-100 bg-white p-6">
        <InsumoForm onSubmitAction={handleSubmit} />
      </div>
    </div>
  );
}
