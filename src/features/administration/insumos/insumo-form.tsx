"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  insumoFormSchema,
  type InsumoFormValues,
} from "@/lib/validations/insumo";
import type { Insumo } from "@/types/domain";

type InsumoFormInput = z.input<typeof insumoFormSchema>;

function buildFormData(values: InsumoFormValues): FormData {
  const formData = new FormData();
  formData.set("name", values.name);
  formData.set("category", values.category ?? "");
  formData.set("unit", values.unit);
  if (values.is_package_default) formData.set("is_package_default", "on");
  formData.set(
    "units_per_package_default",
    values.units_per_package_default != null
      ? String(values.units_per_package_default)
      : "",
  );
  formData.set("description", values.description ?? "");
  if (values.active) formData.set("active", "on");
  return formData;
}

export function InsumoForm({
  insumo,
  onSubmitAction,
}: {
  insumo?: Insumo;
  onSubmitAction: (
    formData: FormData,
  ) => Promise<{ error: string | null; fieldErrors?: Record<string, string> }>;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<InsumoFormInput, unknown, InsumoFormValues>({
    resolver: zodResolver(insumoFormSchema),
    defaultValues: insumo
      ? {
          name: insumo.name,
          category: insumo.category ?? "",
          unit: insumo.unit,
          is_package_default: insumo.is_package_default,
          units_per_package_default: insumo.units_per_package_default,
          description: insumo.description ?? "",
          active: insumo.active,
        }
      : {
          name: "",
          category: "",
          unit: "unidade",
          is_package_default: false,
          units_per_package_default: null,
          description: "",
          active: true,
        },
  });

  const isPackageDefault = watch("is_package_default");

  async function onSubmit(values: InsumoFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = await onSubmitAction(buildFormData(values));
      if (result.error) {
        setServerError(result.error);
        return;
      }
      router.push("/administracao/insumos");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {serverError && <Alert variant="danger">{serverError}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Nome do insumo"
          htmlFor="name"
          error={errors.name?.message}
          required
        >
          <Input
            id="name"
            {...register("name")}
            placeholder="Ex: Folha Fotográfica 180g"
          />
        </Field>

        <Field
          label="Categoria (opcional)"
          htmlFor="category"
          error={errors.category?.message}
        >
          <Input
            id="category"
            {...register("category")}
            placeholder="Ex: Papelaria"
          />
        </Field>
      </div>

      <Field
        label="Unidade de medida"
        htmlFor="unit"
        error={errors.unit?.message}
        hint="Ex: unidade, folha, caixa, pacote, metro, litro, kg, grama"
        required
      >
        <Input id="unit" {...register("unit")} placeholder="unidade" />
      </Field>

      <div className="rounded-xl border border-ink-100 p-4">
        <label className="flex items-center gap-2 text-sm font-medium text-ink-900">
          <input
            type="checkbox"
            className="size-4 rounded border-ink-300"
            {...register("is_package_default")}
          />
          Este insumo costuma ser comprado em pacote?
        </label>
        <p className="mt-1 text-xs text-ink-500">
          Só sugere o valor ao registrar uma compra nova — pode ser ajustado por
          compra.
        </p>

        {isPackageDefault && (
          <div className="mt-3">
            <Field
              label="Unidades por pacote (padrão)"
              htmlFor="units_per_package_default"
              error={errors.units_per_package_default?.message}
            >
              <Input
                id="units_per_package_default"
                type="number"
                min="1"
                step="1"
                {...register("units_per_package_default")}
              />
            </Field>
          </div>
        )}
      </div>

      <Field
        label="Descrição / observações"
        htmlFor="description"
        error={errors.description?.message}
      >
        <Textarea id="description" rows={3} {...register("description")} />
      </Field>

      <label className="flex items-center gap-2 text-sm font-medium text-ink-900">
        <input
          type="checkbox"
          className="size-4 rounded border-ink-300"
          {...register("active")}
        />
        Insumo ativo (aparece para seleção em novas compras)
      </label>

      <div className="flex justify-end gap-3 border-t border-ink-100 pt-6">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={pending}>
          {insumo ? "Salvar alterações" : "Criar insumo"}
        </Button>
      </div>
    </form>
  );
}
