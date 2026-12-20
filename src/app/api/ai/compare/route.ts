import { NextResponse } from "next/server";
import { callLLM, checkAiRateLimit } from "@/lib/ai/service";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkAiRateLimit(ip)) {
    return NextResponse.json({ error: "Too many AI requests. Try again later." }, { status: 429 });
  }

  const { resumeData, jobDescription } = await request.json();
  if (!resumeData || !jobDescription) {
    return NextResponse.json({ error: "Missing CV or job description" }, { status: 400 });
  }

  try {
    const prompt = `Compare the provided CV with the following job description. Identify strengths and potential gaps in skills or experience based ONLY on the provided CV content. Never invent experience, numbers, or skills. If the CV is missing information required by the job description, point out what information the user needs to add.

    Job Description:
    ${jobDescription}

    CV Data:
    ${JSON.stringify(resumeData)}`;
    
    const suggestion = await callLLM(prompt);
    return NextResponse.json({ suggestion });
  } catch (error) {
    return NextResponse.json({ error: "Failed to compare CV" }, { status: 500 });
  }
}
