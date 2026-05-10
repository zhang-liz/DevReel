import { z } from "zod";
import { cleanEnvSecret } from "@/lib/env";

type ChatMessage = {
  role: "system" | "user";
  content: string;
};

export async function generateStructured<T>({
  schema,
  system,
  prompt,
  fallback,
}: {
  schema: z.ZodType<T>;
  system: string;
  prompt: string;
  fallback: () => T;
}): Promise<T> {
  const apiKey = cleanEnvSecret(process.env.OPENAI_API_KEY);

  if (!apiKey) {
    return fallback();
  }

  const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        `${system}\n\nReturn only valid JSON. Do not include markdown fences or commentary.`,
    },
    { role: "user", content: prompt },
  ];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let response: Response;

  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });
  } catch {
    return fallback();
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    return fallback();
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;

  if (!content) {
    return fallback();
  }

  try {
    return schema.parse(JSON.parse(content));
  } catch {
    return fallback();
  }
}
