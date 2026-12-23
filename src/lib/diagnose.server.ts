// Asks the AI model for a structured vehicle diagnosis.
import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";
import { z } from "zod/v4";

import { Cause, SEVERITIES } from "@/lib/api-schemas/garage";
import { apiError } from "@/lib/api-route";

const Result = z.object({
  severity: z.enum(SEVERITIES),
  summary: z.string(),
  causes: z.array(Cause),
  cost_min_inr: z.number(),
  cost_max_inr: z.number(),
  diy_checks: z.array(z.string()),
});

const JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["severity", "summary", "causes", "cost_min_inr", "cost_max_inr", "diy_checks"],
  properties: {
    severity: { type: "string", enum: ["safe", "caution", "stop"] },
    summary: { type: "string" },
    causes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["cause", "probability", "explanation"],
        properties: {
          cause: { type: "string" },
          probability: { type: "integer" },
          explanation: { type: "string" },
        },
      },
    },
    cost_min_inr: { type: "integer" },
    cost_max_inr: { type: "integer" },
    diy_checks: { type: "array", items: { type: "string" } },
  },
};

const INSTRUCTIONS = `You are a careful vehicle mechanic helping a driver in India.
Given their vehicle and symptoms (and possibly an OBD-II code or a photo), return:
- severity: "safe" (safe to drive), "caution" (drive with caution, get it checked soon) or "stop" (stop immediately, do not drive). When brakes, steering, overheating, fuel leaks, smoke or battery damage may be involved, err on the side of safety.
- summary: one short plain sentence, under 120 characters, naming the likely problem so a driver can forward it to a mechanic.
- causes: 2 to 4 likely causes, most likely first, with probability as a whole percentage (together at most 100) and a one-sentence explanation.
- cost_min_inr and cost_max_inr: a realistic repair cost range in Indian rupees at an independent garage.
- diy_checks: 2 to 5 short, safe checks the driver can do before calling a mechanic. Never suggest anything dangerous such as opening a hot radiator cap or touching high-voltage EV parts.
Write in plain English without jargon. If the description is not about a vehicle problem, say so in the summary, use severity "safe", an empty causes list and zero costs.`;

export async function diagnose(args: { description: string; photo: string | undefined }) {
  const content: (
    | { type: "input_text"; text: string }
    | { type: "input_image"; image_url: string; detail: "auto" }
  )[] = [{ type: "input_text", text: args.description }];
  if (args.photo) content.push({ type: "input_image", image_url: args.photo, detail: "auto" });

  let text = "";
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content }],
      text: {
        format: { type: "json_schema", name: "diagnosis", schema: JSON_SCHEMA, strict: true },
      },
    });
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.completed") completed = true;
    }
    if (!completed) throw new Error("The diagnosis stream ended early");
    return Result.parse(JSON.parse(text));
  } catch (error) {
    console.error(
      "[diagnose]",
      error instanceof GatewayError ? { code: error.code, status: error.httpStatus } : error,
    );
    if (error instanceof PaymentRequiredError) {
      throw apiError(402, "AI diagnosis is paused because the app is out of AI credits.");
    }
    if (error instanceof RateLimitError) {
      throw apiError(429, "Too many checks right now. Try again in a minute.");
    }
    throw apiError(502, "The diagnosis service didn't answer. Try again.");
  }
}
