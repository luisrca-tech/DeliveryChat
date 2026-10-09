import { z } from "zod";

const moneyAmountSchema = z.object({
  amount: z.number().int().nonnegative(),
  formatted: z.string(),
});

const planPricesSchema = z.union([
  z.literal("free"),
  z.literal("custom"),
  z.null(),
  z.object({ brl: moneyAmountSchema, usd: moneyAmountSchema }),
]);

export const publicPlansSchema = z.object({
  plans: z.array(z.object({
    id: z.enum(["FREE", "BASIC", "PREMIUM", "ENTERPRISE"]),
    name: z.string().min(1),
    prices: planPricesSchema,
    limits: z.object({
      apiKeys: z.number().int().nonnegative(),
      members: z.number().int().nonnegative(),
      aiAssistant: z.boolean(),
      aiInterview: z.boolean(),
      aiMonthlyCap: z.number().int().nonnegative(),
    }),
  })).length(4).refine((plans) => new Set(plans.map((plan) => plan.id)).size === 4, "Expected four distinct plans"),
});

export type PublicPlan = z.infer<typeof publicPlansSchema>["plans"][number];
export type PlanCurrency = "usd" | "brl";

export function formatPlanPrice(amountCents: number, currency: PlanCurrency) {
  const locale = currency === "usd" ? "en-US" : "pt-BR";
  const code = currency.toUpperCase();
  const amount = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountCents / 100);
  return `${amount}/month`;
}
