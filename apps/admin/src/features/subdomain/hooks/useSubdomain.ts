import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { subdomainSchema } from "../schemas/subdomain";
import type { SubdomainFormData } from "../types/subdomain";
import { checkTenantExists } from "../lib/subdomain.client";
import { buildTenantEntryUrl } from "../lib/tenantEntryUrl";
import { getTenantUrlMode, persistTenant } from "@/lib/subdomain";

export function useSubdomain() {
  const [isValidating, setIsValidating] = useState(false);
  const [tenantExists, setTenantExists] = useState<boolean | null>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const form = useForm<SubdomainFormData>({
    resolver: zodResolver(subdomainSchema),
    defaultValues: { subdomain: "" },
    mode: "onChange",
  });

  const { setValue, setError, clearErrors, formState } = form;

  const validateTenant = async (subdomain: string) => {
    if (!subdomain) {
      setTenantExists(null);
      return;
    }

    const result = subdomainSchema.safeParse({ subdomain });
    if (!result.success) {
      setTenantExists(null);
      return;
    }

    setIsValidating(true);
    const exists = await checkTenantExists(subdomain);
    setTenantExists(exists);
    setIsValidating(false);

    if (!exists) {
      setError("subdomain", {
        type: "manual",
        message: "Workspace not found. Check the ID and try again.",
      });
    } else {
      clearErrors("subdomain");
    }
  };

  const handleSubdomainChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    setValue("subdomain", formatted, { shouldValidate: true });
    setTenantExists(null);

    if (debounceTimeoutRef.current) clearTimeout(debounceTimeoutRef.current);
    debounceTimeoutRef.current = setTimeout(() => {
      void validateTenant(formatted);
    }, 500);
  };

  const onSubmit = (data: SubdomainFormData) => {
    if (!tenantExists) return;

    const mode = getTenantUrlMode();
    if (mode === "query") persistTenant(data.subdomain);

    window.location.href = buildTenantEntryUrl(
      new URL(window.location.href),
      data.subdomain,
      mode,
    );
  };

  const canSubmit =
    tenantExists === true &&
    !formState.errors.subdomain &&
    !formState.isSubmitting &&
    !isValidating;

  return {
    form,
    isValidating,
    tenantExists,
    handleSubdomainChange,
    onSubmit: form.handleSubmit(onSubmit),
    canSubmit,
  };
}
