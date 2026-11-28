"use server";

import { revalidatePath } from "next/cache";

import { insumoFormSchema } from "@/lib/validations/insumo";
import { logAuditEvent } from "@/services/audit";
import {
  createInsumo,
  setInsumoActive,
  updateInsumo,
} from "@/services/insumos";

export interface InsumoFormState {
  error: string | null;
  fieldErrors?: Record<string, string>;
  insumoId?: string;
}

function parseInsumoForm(formData: FormData) {
  return insumoFormSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    unit: formData.get("unit"),
    is_package_default: formData.get("is_package_default") === "on",
    units_per_package_default:
      formData.get("units_per_package_default") || null,
    description: formData.get("description"),
    active: formData.get("active") === "on",
  });
}

function revalidateInsumoPaths(id?: string) {
  revalidatePath("/administracao/insumos");
  revalidatePath("/administracao/compras");
  if (id) revalidatePath(`/administracao/insumos/${id}`);
}

export async function createInsumoAction(
  _prevState: InsumoFormState,
  formData: FormData,
): Promise<InsumoFormState> {
  const parsed = parseInsumoForm(formData);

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

  const id = await createInsumo(parsed.data);
  await logAuditEvent("insumo.create", "insumos", id, {
    name: parsed.data.name,
  });
  revalidateInsumoPaths();
  return { error: null, insumoId: id };
}

export async function updateInsumoAction(
  insumoId: string,
  _prevState: InsumoFormState,
  formData: FormData,
): Promise<InsumoFormState> {
  const parsed = parseInsumoForm(formData);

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

  await updateInsumo(insumoId, parsed.data);
  await logAuditEvent("insumo.update", "insumos", insumoId, {
    name: parsed.data.name,
  });
  revalidateInsumoPaths(insumoId);
  return { error: null, insumoId };
}

export async function toggleInsumoActiveAction(
  insumoId: string,
  active: boolean,
) {
  await setInsumoActive(insumoId, active);
  await logAuditEvent(
    active ? "insumo.activate" : "insumo.deactivate",
    "insumos",
    insumoId,
  );
  revalidateInsumoPaths(insumoId);
}
