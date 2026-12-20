import { NextResponse } from "next/server";
import { callLLM, checkAiRateLimit } from "@/lib/ai/service";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkAiRateLimit(ip)) {
    return NextResponse.json({ error: "Too many AI requests. Try again later." }, { status: 429 });
  }

  const { resumeData } = await request.json();
  if (!resumeData) return NextResponse.json({ error: "Missing CV data" }, { status: 400 });

  try {
    const prompt = `Write a professional professional summary for this CV. Do not invent any experience, skills, or achievements. Use only the provided information. If the CV lacks necessary details to write a strong summary, ask the user to provide them.
    
    CV Data: ${JSON.stringify(resumeData.summary)}`;
    
    const suggestion = await callLLM(prompt);
    return NextResponse.json({ suggestion });
  } catch (error) {
    return NextResponse.json({ error: "Failed to generate summary" }, { status: 500 });
  }
}
