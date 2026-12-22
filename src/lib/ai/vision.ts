import "server-only";

import {
  parseExtractionResult,
  readJsonObject,
  type ExtractionResult,
} from "@/lib/ai/extraction";
import type { AllowedImageType } from "@/lib/storage/images";

const EXTRACTION_PROMPT = `간호조무사 시험 문제 이미지를 분석해 JSON만 반환하세요.
과목은 기초간호학 개요, 기초간호 임상실무, 보건간호학 개요, 공중보건학 개론 중 하나로 적으세요.
이미지에 실제로 보이는 내용만 추출하세요.
읽을 수 없는 값은 null로 두세요.
정답이나 해설이 이미지에 없으면 추측하지 말고 null로 두세요.
한 이미지에 여러 문제가 있으면 questions 배열에 각각 넣으세요.
문제 번호와 보기 번호를 구분하세요.
응답 형식:
{
  "subject": string | null,
  "chapter": string | null,
  "questions": [
    {
      "question_number": number | null,
      "question_text": string | null,
      "options": [{"number": 1, "text": "보기"}],
      "correct_answer": number | null,
      "explanation": string | null,
      "difficulty": "easy" | "medium" | "hard",
      "confidence": number
    }
  ]
}`;

function getVisionConfig() {
  const apiKey =
    process.env.AI_VISION_API_KEY || process.env.OPENAI_API_KEY || "";
  const baseUrl = (
    process.env.AI_VISION_BASE_URL || "https://api.openai.com/v1"
  ).replace(/\/$/, "");
  const model = process.env.AI_VISION_MODEL || "gpt-4o-mini";

  if (!apiKey) {
    throw new Error("missing_vision_key");
  }

  return { apiKey, baseUrl, model };
}

export async function extractQuestionsFromImage(input: {
  bytes: Uint8Array;
  mimeType: AllowedImageType;
}): Promise<ExtractionResult> {
  const { apiKey, baseUrl, model } = getVisionConfig();
  const imageBase64 = Buffer.from(input.bytes).toString("base64");

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: EXTRACTION_PROMPT },
            {
              type: "image_url",
              image_url: {
                url: `data:${input.mimeType};base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error("vision_request_failed");
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: unknown } }>;
  };
  const content = payload.choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    throw new Error("vision_empty_result");
  }

  const parsed = parseExtractionResult(readJsonObject(content));

  if (!parsed) {
    throw new Error("vision_invalid_json");
  }

  return parsed;
}
