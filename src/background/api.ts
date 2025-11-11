import { intentEnvelopeSchema, type ParseRequest, type IntentEnvelope } from "./schema";

const SYSTEM_PROMPT = `You are AccessPilot, a compliance-focused intent parser. Only answer with JSON matching {"intent": Intent}. Never include prose. Intent schema:
type Intent =
  | { kind: "NAVIGATE"; target: string }
  | { kind: "CLICK"; target: string }
  | { kind: "FILL"; target: string; value: string }
  | { kind: "READ"; target?: string }
  | { kind: "SCROLL"; direction: "up" | "down" }
  | { kind: "FILTER"; field: string; value: string }
  | { kind: "SUBMIT"; target?: string }
  | { kind: "CONFIRM"; text?: string }
  | { kind: "CANCEL"; text?: string };
Return JSON in this shape: { "intent": Intent, "requiresConfirmation"?: boolean, "summary"?: string, "disambiguation"?: string[] }`;

interface ChatCompletionChunk {
  choices: Array<{
    message: { content: string };
  }>;
}

async function parseResponse(text: string): Promise<IntentEnvelope> {
  try {
    const json = JSON.parse(text);
    return intentEnvelopeSchema.parse(json);
  } catch {
    throw new Error("Invalid intent payload returned by model");
  }
}

export async function requestIntent(
  apiKey: string,
  payload: ParseRequest
): Promise<IntentEnvelope> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            command: payload.utterance,
            page: payload.pageContext
          })
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`ChatGPT API error: ${response.status}`);
  }

  const data = (await response.json()) as ChatCompletionChunk;
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No content returned by ChatGPT API");
  }
  return parseResponse(content);
}
