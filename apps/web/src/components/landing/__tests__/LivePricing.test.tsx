import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LivePricing from "../LivePricing";

const plans = [
  { id: "FREE", name: "Free", prices: "free", limits: { apiKeys: 3, members: 3, aiAssistant: false, aiInterview: true, aiMonthlyCap: 0 } },
  { id: "BASIC", name: "Basic", prices: { brl: { amount: 4990, formatted: "R$ 49.90/month" }, usd: { amount: 990, formatted: "$9.90/month" } }, limits: { apiKeys: 5, members: 6, aiAssistant: true, aiInterview: true, aiMonthlyCap: 1000 } },
  { id: "PREMIUM", name: "Premium", prices: { brl: { amount: 9990, formatted: "R$ 99.90/month" }, usd: { amount: 1990, formatted: "$19.90/month" } }, limits: { apiKeys: 10, members: 15, aiAssistant: true, aiInterview: true, aiMonthlyCap: 3000 } },
  { id: "ENTERPRISE", name: "Enterprise", prices: "custom", limits: { apiKeys: 1000, members: 1000, aiAssistant: true, aiInterview: true, aiMonthlyCap: 3000 } },
];

describe("LivePricing", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("shows SSR copy and reserves cards while live plans load", () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));
    render(<LivePricing apiUrl="https://api.example" />);
    expect(screen.getByRole("heading", { name: /plans built around your team/i })).toBeTruthy();
    expect(screen.getAllByTestId("plan-skeleton")).toHaveLength(4);
  });

  it("loads all plans, formats USD cents, and switches to BRL", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ plans }), { status: 200 }));
    const user = userEvent.setup();
    render(<LivePricing apiUrl="https://api.example/" />);
    expect(await screen.findByText("$9.90/month")).toBeTruthy();
    expect(screen.getAllByText("Free").length).toBeGreaterThan(0);
    expect(screen.getByText("Custom pricing")).toBeTruthy();
    expect(screen.getByText("1,000 monthly AI messages")).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith("https://api.example/api/v1/public/plans", expect.objectContaining({ method: "GET", credentials: "omit" }));
    await user.click(screen.getByRole("button", { name: "BRL" }));
    expect(screen.getByText(/49,90\/month/)).toBeTruthy();
  });

  it("distinguishes unavailable price from free and retries failed requests", async () => {
    const unknownPlans = plans.map((plan) => plan.id === "BASIC" ? { ...plan, prices: null } : plan);
    vi.mocked(fetch)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(new Response(JSON.stringify({ plans: unknownPlans }), { status: 200 }));
    const user = userEvent.setup();
    render(<LivePricing apiUrl="https://api.example" />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByText("Price unavailable")).toBeTruthy();
    expect(screen.getAllByText("Free").length).toBeGreaterThan(0);
  });

  it("rejects malformed payload and reports HTTP errors", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(JSON.stringify({ plans: [{ id: "OLD", name: "Legacy", prices: 12, limits: {} }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response("rate limited", { status: 429 }));
    const user = userEvent.setup();
    render(<LivePricing apiUrl="https://api.example" />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/try again shortly/i);
  });

  it("rejects empty or duplicate plan responses instead of silently presenting an incomplete table", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(JSON.stringify({ plans: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ plans: [plans[0], plans[0], plans[2], plans[3]] }), { status: 200 }));
    const user = userEvent.setup();
    render(<LivePricing apiUrl="https://api.example" />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByText("Choose Free")).toBeNull();
  });

  it("aborts the request when unmounted", async () => {
    let signal: AbortSignal | undefined;
    vi.mocked(fetch).mockImplementation((_input, init) => {
      signal = init?.signal as AbortSignal;
      return new Promise(() => {});
    });
    const { unmount } = render(<LivePricing apiUrl="https://api.example" />);
    await waitFor(() => expect(signal).toBeDefined());
    unmount();
    expect(signal?.aborted).toBe(true);
  });
});
