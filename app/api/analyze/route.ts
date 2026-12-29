import { NextRequest, NextResponse } from "next/server";
import { analyzeDeterministically, verifyGrounding } from "@/lib/analyzer";
import { BriefAnalysisSchema } from "@/lib/schema";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawInput = typeof body?.text === "string" ? body.text.trim() : "";

    if (!rawInput || rawInput.length < 5) {
      return NextResponse.json(
        { error: "Please paste a project request (at least 5 characters)." },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey) {
      try {
        const llmRes = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0,
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content:
                  "You are BriefReady. Extract project requirements strictly from the user's text without inventing assumptions. Return JSON matching: { engine: 'hybrid-llm', readinessScore: number, items: [{ id, category, status ('Confirmed'|'Unclear'|'Missing'), summary, source_quote (exact verbatim substring or null), reason }], briefFields: [{ id, label, value ('To be confirmed' if missing), confirmed: boolean }], checklist: [{ id, text, confirmed: boolean, checked: false }], clientQuestions: [{ id, priority ('Critical Blocker'|'Clarifying Detail'), question, relatedTo }] }.",
              },
              { role: "user", content: rawInput },
            ],
          }),
        });

        if (llmRes.ok) {
          const data = await llmRes.json();
          const parsed = JSON.parse(data.choices[0].message.content);
          const validated = BriefAnalysisSchema.parse({
            ...parsed,
            engine: "hybrid-llm",
          });
          return NextResponse.json(verifyGrounding(rawInput, validated));
        }
      } catch {
        // Fall back to deterministic engine
      }
    }

    const fallbackResult = analyzeDeterministically(rawInput);
    return NextResponse.json(fallbackResult);
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze request." },
      { status: 500 }
    );
  }
}
