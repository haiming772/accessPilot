import { describe, it, beforeEach, expect } from "vitest";
import { findCandidates } from "../src/content/selectors";

describe("findCandidates", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <button role="button">Statements</button>
      <label for="amount">Amount</label>
      <input id="amount" type="text" />
    `;
  });

  it("finds buttons by visible text", async () => {
    const matches = await findCandidates("Statements");
    expect(matches.length).toBeGreaterThan(0);
  });

  it("finds inputs via labels", async () => {
    const matches = await findCandidates("Amount");
    expect(matches.length).toBeGreaterThan(0);
  });
});