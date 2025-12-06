// lib/supabaseAdmin.ts
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const SUPABASE_IMAGE_BUCKET = process.env.SUPABASE_IMAGE_BUCKET || "backups";

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn("[supabaseAdmin] missing SUPABASE env vars");
}

export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

/**
 * Upload image to Supabase storage.
 * Accepts either: data:image/png;base64,... OR an external http(s) url.
 * Returns publicUrl or throws.
 */
export async function uploadImageToSupabase({
  input, // string: dataUrl or external url
  filename, // e.g. `pets/${id}.png` or `pets/${Date.now()}.png`
  bucket = SUPABASE_IMAGE_BUCKET,
  makePublic = true, // if true -> return public url, else signed url
}: {
  input: string;
  filename: string;
  bucket?: string;
  makePublic?: boolean;
}) {
  // prepare buffer and contentType
  let buffer: Buffer;
  let contentType = "image/png";

  if (input.startsWith("data:")) {
    // data URL
    const match = input.match(/^data:(.+);base64,(.*)$/);
    if (!match) throw new Error("Invalid data url");
    contentType = match[1];
    const b64 = match[2];
    buffer = Buffer.from(b64, "base64");
  } else if (input.startsWith("http://") || input.startsWith("https://")) {
    // fetch external url and convert
    const res = await fetch(input);
    if (!res.ok) throw new Error("Failed to fetch external image: " + res.status);
    const ab = await res.arrayBuffer();
    buffer = Buffer.from(ab);
    const ct = res.headers.get("content-type");
    if (ct) contentType = ct;
  } else {
    throw new Error("Unsupported input format");
  }

  // upload to supabase storage
  const { data, error } = await supabaseAdmin.storage
    .from(bucket)
    .upload(filename, buffer, {
      contentType,
      upsert: true,
      cacheControl: "3600",
    });

  if (error) {
    throw error;
  }

  // get public or signed url
  if (makePublic) {
    const { publicUrl, error: pubErr } = supabaseAdmin.storage.from(bucket).getPublicUrl(filename);
    if (pubErr) throw pubErr;
    return publicUrl.publicUrl;
  } else {
    // signed url valid for 1 hour (3600)
    const { data: signedData, error: signedErr } = await supabaseAdmin.storage
      .from(bucket)
      .createSignedUrl(filename, 60 * 60);
    if (signedErr) throw signedErr;
    return signedData.signedUrl;
  }
}
