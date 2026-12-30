import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import WithdrawBetaPage from "@/app/(public)/beta-consent/withdraw/page";
import { OperatorDetails } from "@/components/content/OperatorDetails";

const actions = vi.hoisted(() => ({
  requestWithdrawalCode: vi.fn(), listWithdrawalChoices: vi.fn(), withdrawBetaRequest: vi.fn(),
}));
vi.mock("@/app/actions/beta-withdrawal.actions", () => actions);
vi.mock("@/components/startup/TurnstileWidget", () => ({
  default: ({ onToken }: { onToken: (token: string) => void }) =>
    <button type="button" onClick={() => onToken("verified")}>Security check</button>,
}));

it("verifies the mailbox before showing choices and withdraws only the selected request", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const email = "tester@example.test";
  const code = "a".repeat(32);
  actions.requestWithdrawalCode.mockResolvedValue({});
  actions.listWithdrawalChoices.mockResolvedValue({ choices: [
    { id: "1", name: "One", slug: "one" }, { id: "2", name: "Two", slug: "two" },
  ] });
  actions.withdrawBetaRequest.mockResolvedValue({});
  async function fill(text: string) {
    const input = host.querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  async function click(label: string) {
    const button = Array.from(host.querySelectorAll("button")).find(b => b.textContent?.includes(label))!;
    await act(async () => button.click());
  }
  try {
    await act(async () => root.render(<WithdrawBetaPage />));
    await fill(email);
    await click("Security check");
    await click("Email me a code");
    expect(actions.requestWithdrawalCode).toHaveBeenCalledWith({ email, token: "verified" });
    expect(actions.listWithdrawalChoices).not.toHaveBeenCalled();
    await fill(code);
    await click("Show my requests");
    expect(actions.listWithdrawalChoices).toHaveBeenCalledWith({ email, code });
    expect(actions.withdrawBetaRequest).not.toHaveBeenCalled();
    await click("Withdraw from Two");
    expect(actions.withdrawBetaRequest).toHaveBeenCalledWith({ email, code, id: "2" });
    expect(host.textContent).toContain("Two has been withdrawn");
    expect(host.textContent).not.toContain("Withdraw from One");
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

it("displays operator details only when both public values have been supplied", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  try {
    vi.stubEnv("ANSHKOSH_LEGAL_OPERATOR", "Test operator");
    vi.stubEnv("ANSHKOSH_BUSINESS_ADDRESS", " ");
    expect(renderToStaticMarkup(<OperatorDetails />)).toContain("Draft pending confirmation");
    vi.stubEnv("ANSHKOSH_BUSINESS_ADDRESS", "Test business address");
    expect(renderToStaticMarkup(<OperatorDetails />)).toContain("Test operator · Test business address");
  } finally { vi.unstubAllEnvs(); }
});
