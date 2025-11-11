import { describe, it, expect } from "vitest";
import { intentEnvelopeSchema } from "../src/background/schema";

describe("intentEnvelopeSchema", () => {
  it("accepts valid click intent", () => {
    const payload = { intent: { kind: "CLICK", target: "Statements" } };
    expect(intentEnvelopeSchema.parse(payload).intent.target).toBe("Statements");
  });

  it("rejects malformed intents", () => {
    expect(() => intentEnvelopeSchema.parse({ intent: { kind: "CLICK" } })).toThrow();
  });
});