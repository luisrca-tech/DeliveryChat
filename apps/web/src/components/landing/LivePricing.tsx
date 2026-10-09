import { useEffect, useState } from "react";
import {
  formatPlanPrice,
  publicPlansSchema,
  type PlanCurrency,
  type PublicPlan,
} from "./livePlans";

type LivePricingProps = { apiUrl: string };
type LoadState = "loading" | "ready" | "error";

function PlanCard({ plan, currency }: { plan: PublicPlan; currency: PlanCurrency }) {
  const price = plan.prices;
  const displayPrice = price === "free"
    ? "Free"
    : price === "custom"
      ? "Custom pricing"
      : price === null
        ? "Price unavailable"
        : formatPlanPrice(price[currency].amount, currency);

  const features = [
    `${plan.limits.apiKeys} API keys`,
    `${plan.limits.members} team members`,
    `AI assistant ${plan.limits.aiAssistant ? "included" : "not included"}`,
    `AI interview ${plan.limits.aiInterview ? "included" : "not included"}`,
    `${plan.limits.aiMonthlyCap.toLocaleString("en-US")} monthly AI messages`,
  ];

  return (
    <article className="plan-card">
      <h3 className="plan-name">{plan.name}</h3>
      <p className="plan-price">{displayPrice}</p>
      <ul className="plan-features">
        {features.map((feature) => <li key={feature}>{feature}</li>)}
      </ul>
      <a className="plan-link" href="/register">Choose {plan.name}</a>
    </article>
  );
}

function PlanSkeletons() {
  return (
    <div className="pricing-grid" aria-label="Loading plans" aria-busy="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div className="plan-card plan-card-skeleton" data-testid="plan-skeleton" key={index} />
      ))}
    </div>
  );
}

export default function LivePricing({ apiUrl }: LivePricingProps) {
  const [currency, setCurrency] = useState<PlanCurrency>("usd");
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState("loading");
    setErrorMessage("");

    const baseUrl = apiUrl.replace(/\/+$/, "");
    fetch(`${baseUrl}/api/v1/public/plans`, {
      method: "GET",
      credentials: "omit",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (controller.signal.aborted) return;
        if (!response.ok) {
          throw new Error(response.status === 429
            ? "Plans are temporarily unavailable. Please try again shortly."
            : "Plans could not be loaded. Please try again.");
        }
        const parsed = publicPlansSchema.safeParse(await response.json());
        if (controller.signal.aborted) return;
        if (!parsed.success) {
          throw new Error("Plan information could not be verified. Please try again.");
        }
        setPlans(parsed.data.plans);
        setState("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setErrorMessage(error instanceof Error && error.message.startsWith("Plan")
          ? error.message
          : "Plans could not be loaded. Please try again.");
        setState("error");
      });

    return () => controller.abort();
  }, [apiUrl, attempt]);

  return (
    <section id="pricing" className="landing-section pricing-section">
      <div className="landing-container">
        <div className="pricing-content">
          <p className="landing-eyebrow">05 / Room for your team to grow</p>
          <h2>Plans built around your team</h2>
          <p>Compare current plans and choose the setup that fits your conversations.</p>

          <div className="currency-switch" aria-label="Display currency">
            {(["usd", "brl"] as const).map((value) => (
              <button
                aria-pressed={currency === value}
                key={value}
                onClick={() => setCurrency(value)}
                type="button"
              >
                {value.toUpperCase()}
              </button>
            ))}
          </div>

          <noscript>
            <style>{`.pricing-grid[aria-busy="true"], .currency-switch { display: none; }`}</style>
            <div className="pricing-feedback">
              <p>Enable JavaScript to see current prices, or explore plans when you create your account.</p>
              <a className="landing-text-link" href="/register">Create your account</a>
            </div>
          </noscript>
          {state === "loading" && <PlanSkeletons />}
          {state === "error" && (
            <div className="pricing-feedback" role="alert">
              <p>{errorMessage}</p>
              <button onClick={() => setAttempt((current) => current + 1)} type="button">
                Try again
              </button>
            </div>
          )}
          {state === "ready" && (
            <div className="pricing-grid">
              {plans.map((plan) => <PlanCard key={plan.id} plan={plan} currency={currency} />)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
