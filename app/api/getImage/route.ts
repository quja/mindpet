import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { operationId } = await req.json();

    if (!operationId) {
      return NextResponse.json({ error: "operationId is required" }, { status: 400 });
    }

    const res = await fetch(
      `https://llm.api.cloud.yandex.net/foundationModels/v1/operations/${operationId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Api-Key ${process.env.YANDEX_API_KEY}`,
        },
      }
    );

    const data = await res.json();

    // Если done=true, возвращаем Base64 картинки
    if (data.done && data.response?.image?.length > 0) {
      return NextResponse.json({ imageBase64: data.response.image[0] });
    }

    return NextResponse.json({ done: false });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Ошибка получения результата" }, { status: 500 });
  }
}
