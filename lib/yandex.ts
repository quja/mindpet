// lib/yandex.ts
import { v4 as uuidv4 } from "uuid";

const API_KEY = process.env.YANDEX_API_KEY!;
const FOLDER_ID = process.env.YANDEX_FOLDER_ID!;
const MODEL_URI = process.env.YANDEX_IMAGE_MODEL_URI!;

export async function generateYandexImage(prompt: string) {
  const url = "https://llm.api.cloud.yandex.net/foundationModels/v1/imageGeneration";

  const body = {
    modelUri: MODEL_URI,
    generationOptions: {
      mimeType: "image/png",
      preset: "art",
      size: "1024x1024",
      // Очень важная часть ⬇ делает фон прозрачным
      style: { background: "transparent" }
    },
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: prompt
          }
        ]
      }
    ]
  };

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Api-Key ${API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!resp.ok) {
    const errorText = await resp.text();
    console.error("Yandex image generation error:", errorText);
    throw new Error(errorText);
  }

  const data = await resp.json();

  const base64 = data.result?.image;
  if (!base64) throw new Error("No image returned from Yandex");

  return `data:image/png;base64,${base64}`;
}
