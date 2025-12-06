// app/api/ai/route.ts
import { NextResponse } from "next/server";

type ReqBody = {
  messages?: { role: string; text: string }[];
  temperature?: number;
  maxTokens?: number;
  source?: "ask" | "anamnesis" | "diary" | string;
  diaryEntries?: { text: string; createdAt?: string }[]; // optional
};

function normalizeTextFromYandex(result: any): string {
  try {
    const alt = result?.result?.alternatives?.[0] ?? result?.alternatives?.[0];
    if (alt?.message?.text) return alt.message.text;
    if (alt?.text) return alt.text;
    if (result?.result?.text) return result.result.text;
    return JSON.stringify(result).slice(0, 2000);
  } catch {
    return "";
  }
}

export async function POST(req: Request) {
  try {
    if (!process.env.YANDEX_API_KEY) {
      return NextResponse.json({ ok: false, error: "YANDEX_API_KEY not configured" }, { status: 500 });
    }

    const body = (await req.json()) as ReqBody;
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const source = body.source ?? "ask";
    const temperature = typeof body.temperature === "number" ? body.temperature : 0.3;
    const maxTokens = typeof body.maxTokens === "number" ? body.maxTokens : 400;

    // server-side message count limits
    const maxBySource: Record<string, number> = { anamnesis: 10, ask: 5 };
    const allowed = maxBySource[source] ?? 20;
    if (messages.filter(Boolean).length > allowed + 2) {
      // +2 tolerance for system messages not filled by user
      return NextResponse.json(
        { ok: false, error: `Message limit exceeded for ${source}: max ${allowed}` },
        { status: 400 }
      );
    }

    // Build system instruction (hidden from user) for anamnesis
    const anamnesisSystemInstruction = `You are a trauma-informed, empathetic psychological history assistant (in Russian).
Your task is to collect a brief, clinician-useful psychiatric/psychological anamnesis from the user.
Rules:
- Ask **one concise clarifying question** per turn (single short question).
- Be empathic and safe. Use non-judgmental language.
- Do NOT list multiple numbered questions at once; do not produce long checklists.
- Do not provide diagnosis or medical directives; only gather information.
- If the user reports crisis, instruct to contact emergency services and show crisis resources.
- Keep answers short (1-3 sentences) and make the next question directly relevant to the user's last answer.
- Output only natural-language assistant reply (no JSON, no extra metadata).
Respond in Russian.`;

    // Prepare payload for Yandex
    const modelUri = process.env.YANDEX_MODEL_URI;
    if (!modelUri) {
      return NextResponse.json({ ok: false, error: "YANDEX_MODEL_URI not configured" }, { status: 500 });
    }

    const payload: any = {
      modelUri,
      completionOptions: {
        temperature,
        maxTokens,
      },
      messages: [],
    };

    // If source is anamnesis - inject hidden system message server-side
    if (source === "anamnesis") {
      payload.messages.push({ role: "system", text: anamnesisSystemInstruction });
    }

    // If diary entries provided, attach as system (consented)
    if (Array.isArray(body.diaryEntries) && body.diaryEntries.length) {
      const last = body.diaryEntries.slice(-10);
      const diaryText = last
        .map((e, i) => `#${i + 1} (${e.createdAt ?? "?"}): ${String(e.text).slice(0, 1000)}`)
        .join("\n\n");
      payload.messages.push({
        role: "system",
        text: `Пользователь дал согласие на использование последних ${last.length} записей дневника. Включи релевантную информацию из дневника при формировании анамнеза. Записи:\n\n${diaryText}`,
      });
    }

    // push client-sent messages (these should be user/assistant pairs; client must NOT include system prompts visible to user)
    for (const m of messages) {
      // simple guard: don't allow client to override system role for anamnesis
      if (source === "anamnesis" && m.role === "system") continue;
      payload.messages.push({ role: m.role, text: m.text });
    }

    const yaUrl = "https://llm.api.cloud.yandex.net/foundationModels/v1/completion";
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Api-Key ${process.env.YANDEX_API_KEY}`,
    };
    if (process.env.YANDEX_FOLDER_ID) headers["x-folder-id"] = process.env.YANDEX_FOLDER_ID;

    const yres = await fetch(yaUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const ytext = await yres.text().catch(() => "");
    let yjson: any = null;
    try {
      yjson = ytext ? JSON.parse(ytext) : null;
    } catch {
      return NextResponse.json({ ok: false, error: "Yandex returned non-JSON", raw: ytext }, { status: 502 });
    }

    if (!yres.ok) {
      return NextResponse.json({ ok: false, error: "Yandex API error", raw: yjson }, { status: 502 });
    }

    const reply = normalizeTextFromYandex(yjson);
    return NextResponse.json({ ok: true, text: reply, raw: yjson }, { status: 200 });
  } catch (err: any) {
    console.error("[/api/ai] error:", err);
    return NextResponse.json({ ok: false, error: String(err?.message ?? err) }, { status: 500 });
  }
}

export function GET() {
  return NextResponse.json({ ok: false, error: "Use POST /api/ai" }, { status: 405 });
}
