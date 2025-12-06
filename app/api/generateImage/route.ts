// app/api/generateImage/route.ts
import { NextResponse } from "next/server";

const CREATE_TASK_URL = "https://llm.api.cloud.yandex.net/foundationModels/v1/imageGenerationAsync";
// try multiple status endpoints: imageGenerationResults (some accounts) and operations (common)
const STATUS_ENDPOINTS = [
  "https://llm.api.cloud.yandex.net/foundationModels/v1/imageGenerationResults",
  "https://llm.api.cloud.yandex.net/operations"
];

const API_KEY = process.env.YANDEX_API_KEY;
const MODEL_URI = process.env.YANDEX_IMAGE_MODEL_URI || "art://b1g8ne2o4e6p8cp6e1b2/yandex-art/latest";

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function safeParseJson(res: Response | null) {
  try {
    if (!res) return null;
    // first try .json(); if it fails, try text and try JSON.parse
    try {
      return await res.json();
    } catch {
      const txt = await res.text();
      try {
        return JSON.parse(txt);
      } catch {
        // return raw text for debugging
        return txt;
      }
    }
  } catch (e) {
    return null;
  }
}

function extractRemoteId(createData: any) {
  if (!createData) return null;
  return (
    createData.id ||
    createData.name ||
    createData.operationId ||
    createData.operation?.id ||
    createData.taskId ||
    null
  );
}

function extractImageFromStatus(status: any, mimeType = "image/png"): { url?: string; dataUrl?: string } | null {
  if (!status) return null;
  try {
    if (status.response) {
      // response.image (base64) or response.result[0].url etc.
      if (typeof status.response.image === "string" && status.response.image) {
        return { dataUrl: `data:${mimeType};base64,${status.response.image}` };
      }
      if (status.response.result && Array.isArray(status.response.result) && status.response.result[0]) {
        const r0 = status.response.result[0];
        if (typeof r0.url === "string" && r0.url) return { url: r0.url };
        if (typeof r0.image === "string" && r0.image) return { dataUrl: `data:${mimeType};base64,${r0.image}` };
      }
    }

    if (status.result && Array.isArray(status.result) && status.result[0]) {
      const r0 = status.result[0];
      if (typeof r0.url === "string" && r0.url) return { url: r0.url };
      if (typeof r0.image === "string" && r0.image) return { dataUrl: `data:${mimeType};base64,${r0.image}` };
      if (r0.content && Array.isArray(r0.content) && r0.content[0]) {
        const c0 = r0.content[0];
        if (typeof c0.imageUrl === "string" && c0.imageUrl) return { url: c0.imageUrl };
        if (typeof c0.image === "string" && c0.image) return { dataUrl: `data:${mimeType};base64,${c0.image}` };
      }
    }

    // sometimes status might be plain text or nested differently
    return null;
  } catch {
    return null;
  }
}

/**
 * POST: create async generation task. Try short server-side polling (timeoutMs). Return:
 *  - 200 + { taskId, dataUrl } if image ready
 *  - 202 + { taskId, message, createData } if pending
 */
export async function POST(req: Request) {
  if (!API_KEY) {
    return NextResponse.json({ error: "YANDEX_API_KEY not configured on server" }, { status: 500 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch (err) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const prompt = (body?.prompt || "").trim();
  if (!prompt) return NextResponse.json({ error: "Prompt is required" }, { status: 400 });

  const width = body?.width;
  const height = body?.height;
  const mimeType = body?.mimeType || "image/png";

  const localId = Math.random().toString(36).slice(2, 10);
  // store minimal in-memory tasks so GET ?id=localId works during dev (hot-reload persistent)
  const GLOBAL_KEY = "__mindpet_yandex_tasks__";
  // eslint-disable-next-line no-var
  if (!globalThis[GLOBAL_KEY]) (globalThis as any)[GLOBAL_KEY] = {};
  const tasks: Record<string, any> = (globalThis as any)[GLOBAL_KEY];

  tasks[localId] = { status: "pending", createdAt: Date.now(), remoteId: null, lastStatus: null };

  const payload: any = {
    modelUri: MODEL_URI,
    messages: [{ text: prompt }],
    generationOptions: { mimeType },
  };
  if (width) payload.width = width;
  if (height) payload.height = height;
  if (typeof body?.numImages === "number") payload.numImages = body.numImages;

  let createRes: Response | null = null;
  let createData: any = null;
  try {
    createRes = await fetch(CREATE_TASK_URL, {
      method: "POST",
      headers: { Authorization: `Api-Key ${API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    createData = await safeParseJson(createRes);
  } catch (err: any) {
    tasks[localId].lastStatus = { error: String(err) };
    console.warn("[generateImage] create request failed:", err?.message ?? err);
    return NextResponse.json({ taskId: localId, message: "task created (local), remote request failed", createData: tasks[localId].lastStatus }, { status: 202 });
  }

  tasks[localId].lastStatus = createData ?? null;
  const remoteId = extractRemoteId(createData);
  if (remoteId) tasks[localId].remoteId = remoteId;

  const timeoutMs = typeof body?.timeoutMs === "number" ? body.timeoutMs : 15000;
  const intervalMs = typeof body?.intervalMs === "number" ? body.intervalMs : 1500;
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    // If remoteId present, try multiple status endpoints
    if (tasks[localId].remoteId) {
      for (const base of STATUS_ENDPOINTS) {
        try {
          const url = `${base}/${encodeURIComponent(tasks[localId].remoteId)}`;
          const statusRes = await fetch(url, {
            headers: { Authorization: `Api-Key ${API_KEY}` },
          });
          const statusData = await safeParseJson(statusRes);
          // store lastStatus for debug
          tasks[localId].lastStatus = statusData ?? (typeof statusRes === "string" ? statusRes : null);

          // extract image
          const extracted = extractImageFromStatus(statusData, mimeType);
          const doneFlag = !!(statusData?.done || statusData?.response?.done || statusData?.status === "DONE");
          if (doneFlag && extracted) {
            tasks[localId].status = "done";
            tasks[localId].image = extracted.dataUrl ?? extracted.url;
            return NextResponse.json({ taskId: localId, dataUrl: tasks[localId].image }, { status: 200 });
          }
        } catch (err) {
          // ignore per-endpoint errors and try next endpoint
          console.warn("[generateImage] status fetch error (endpoint):", err?.message ?? err);
        }
      }
    } else {
      // no remoteId — maybe createData already contains image result
      const extractedFromCreate = extractImageFromStatus(createData, mimeType);
      if (extractedFromCreate) {
        tasks[localId].status = "done";
        tasks[localId].image = extractedFromCreate.dataUrl ?? extractedFromCreate.url;
        return NextResponse.json({ taskId: localId, dataUrl: tasks[localId].image }, { status: 200 });
      }
    }

    await delay(intervalMs);
  }

  // timeout: return task id so client can poll
  return NextResponse.json({ taskId: localId, message: "generation pending", createData: tasks[localId].lastStatus }, { status: 202 });
}

/**
 * GET: ?id=<localId> - returns normalized status for client polling
 */
export async function GET(req: Request) {
  if (!API_KEY) return NextResponse.json({ error: "YANDEX_API_KEY not configured" }, { status: 500 });

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id query parameter required" }, { status: 400 });

  const GLOBAL_KEY = "__mindpet_yandex_tasks__";
  const tasks: Record<string, any> = (globalThis as any)[GLOBAL_KEY] ?? {};
  const task = tasks[id];
  if (!task) return NextResponse.json({ error: "task not found" }, { status: 404 });

  if (task.status === "done") {
    return NextResponse.json({ status: "done", taskId: id, dataUrl: task.image }, { status: 200 });
  }

  // if we have remoteId, do a one-shot poll across endpoints
  if (task.remoteId) {
    for (const base of STATUS_ENDPOINTS) {
      try {
        const statusRes = await fetch(`${base}/${encodeURIComponent(task.remoteId)}`, {
          headers: { Authorization: `Api-Key ${API_KEY}` },
        });
        const statusData = await safeParseJson(statusRes);
        task.lastStatus = statusData ?? (await statusRes.text().catch(() => null));

        const extracted = extractImageFromStatus(statusData);
        const doneFlag = !!(statusData?.done || statusData?.response?.done || statusData?.status === "DONE");
        if (doneFlag && extracted) {
          task.status = "done";
          task.image = extracted.dataUrl ?? extracted.url;
          return NextResponse.json({ status: "done", taskId: id, dataUrl: task.image }, { status: 200 });
        }
        // not done — return pending with raw debug
        return NextResponse.json({ status: "pending", taskId: id, raw: statusData ?? task.lastStatus }, { status: 200 });
      } catch (err) {
        task.lastStatus = { error: String(err) };
        // try next endpoint
      }
    }
    // if none of the endpoints responded successfully
    return NextResponse.json({ status: "pending", taskId: id, raw: task.lastStatus }, { status: 200 });
  }

  // no remoteId — return lastStatus (may include createData)
  return NextResponse.json({ status: "pending", taskId: id, raw: task.lastStatus }, { status: 200 });
}
