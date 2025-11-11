import { z } from "zod";

export const intentSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("NAVIGATE"), target: z.string().min(1) }),
  z.object({ kind: z.literal("CLICK"), target: z.string().min(1) }),
  z.object({ kind: z.literal("FILL"), target: z.string().min(1), value: z.string() }),
  z.object({ kind: z.literal("READ"), target: z.string().optional() }),
  z.object({ kind: z.literal("SCROLL"), direction: z.enum(["up", "down"]) }),
  z.object({ kind: z.literal("FILTER"), field: z.string().min(1), value: z.string() }),
  z.object({ kind: z.literal("SUBMIT"), target: z.string().optional() }),
  z.object({ kind: z.literal("CONFIRM"), text: z.string().optional() }),
  z.object({ kind: z.literal("CANCEL"), text: z.string().optional() })
]);

export type Intent = z.infer<typeof intentSchema>;

export const intentEnvelopeSchema = z.object({
  intent: intentSchema,
  requiresConfirmation: z.boolean().optional(),
  summary: z.string().optional(),
  disambiguation: z.array(z.string()).optional()
});

export type IntentEnvelope = z.infer<typeof intentEnvelopeSchema>;

export const parseRequestSchema = z.object({
  utterance: z.string().min(1),
  pageContext: z
    .object({
      url: z.string().optional(),
      title: z.string().optional()
    })
    .optional()
});

export type ParseRequest = z.infer<typeof parseRequestSchema>;

export interface IntentParseResult extends IntentEnvelope {
  raw: string;
}
