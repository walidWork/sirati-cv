import { NextResponse } from "next/server";
import { callLLM, checkAiRateLimit } from "@/lib/ai/service";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkAiRateLimit(ip)) {
    return NextResponse.json({ error: "Too many AI requests. Try again later." }, { status: 429 });
  }

  const { bulletPoint } = await request.json();
  if (!bulletPoint) return NextResponse.json({ error: "Missing bullet point" }, { status: 400 });

  try {
    const prompt = `Improve this CV bullet point for better ATS readability and impact. Do not invent new skills, numbers, or experiences. If the bullet point lacks necessary details (like impact metrics), suggest what the user should provide instead of inventing them.
    
    Bullet: ${bulletPoint}`;
    
    const suggestion = await callLLM(prompt);
    return NextResponse.json({ suggestion });
  } catch (error) {
    return NextResponse.json({ error: "Failed to improve bullet" }, { status: 500 });
  }
}
