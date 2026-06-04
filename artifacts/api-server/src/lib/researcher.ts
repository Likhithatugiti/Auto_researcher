import OpenAI from "openai";
import { tavily } from "@tavily/core";
import { db } from "@workspace/db";
import { researchSessionsTable, researchStepsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const tavilyClient = tavily({ apiKey: process.env.TAVILY_API_KEY ?? "" });

async function addStep(
  sessionId: number,
  type: "thinking" | "searching" | "reading" | "synthesizing" | "done" | "error",
  content: string,
  metadata?: string
) {
  await db.insert(researchStepsTable).values({ sessionId, type, content, metadata });
}

async function updateSession(
  sessionId: number,
  data: { status?: "running" | "completed" | "failed"; report?: string }
) {
  await db
    .update(researchSessionsTable)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(researchSessionsTable.id, sessionId));
}

interface SubQuestion {
  question: string;
  angle: string;
}

async function planResearch(question: string): Promise<SubQuestion[]> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_completion_tokens: 1024,
    messages: [
      {
        role: "system",
        content: `You are a senior research analyst. Given a research question, decompose it into 3-5 specific sub-questions that together will produce a comprehensive answer. Each sub-question should target a different angle.

Respond in JSON format:
{
  "subQuestions": [
    { "question": "...", "angle": "..." }
  ]
}`,
      },
      {
        role: "user",
        content: `Research question: ${question}`,
      },
    ],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content) as { subQuestions?: SubQuestion[] };
  return parsed.subQuestions ?? [];
}

interface SearchResult {
  url: string;
  title: string;
  content: string;
}

async function searchAndRead(query: string): Promise<SearchResult[]> {
  const results = await tavilyClient.search(query, {
    maxResults: 4,
    searchDepth: "advanced",
    includeAnswer: false,
  });

  return results.results.map((r) => ({
    url: r.url,
    title: r.title ?? r.url,
    content: r.content ?? "",
  }));
}

async function synthesizeReport(
  question: string,
  findings: Array<{ subQuestion: string; results: SearchResult[] }>
): Promise<string> {
  const context = findings
    .map((f) => {
      const sources = f.results
        .map((r, i) => `[${i + 1}] ${r.title}\nURL: ${r.url}\n${r.content.slice(0, 800)}`)
        .join("\n\n");
      return `## Sub-question: ${f.subQuestion}\n\n${sources}`;
    })
    .join("\n\n---\n\n");

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_completion_tokens: 4096,
    messages: [
      {
        role: "system",
        content: `You are a senior research analyst. Write a comprehensive, structured research report based on the provided sources.

Format the report in Markdown with:
- An executive summary at the top
- Clear sections with ## headings for each major finding
- Inline citations like [1], [2] referencing the sources
- A ## Sources section at the end listing all referenced URLs
- A ## Key Takeaways section with 3-5 bullet points

Write in a professional, analytical tone. Be specific and cite evidence. Avoid vague statements.`,
      },
      {
        role: "user",
        content: `Research question: ${question}\n\n# Research Findings\n\n${context}`,
      },
    ],
  });

  return response.choices[0]?.message?.content ?? "Unable to synthesize report.";
}

export async function runResearchAgent(sessionId: number, question: string): Promise<void> {
  try {
    await updateSession(sessionId, { status: "running" });

    // Step 1: Plan
    await addStep(
      sessionId,
      "thinking",
      `Breaking down your question into focused sub-questions to ensure comprehensive coverage...`
    );

    const subQuestions = await planResearch(question);

    if (subQuestions.length === 0) {
      throw new Error("Failed to decompose research question");
    }

    await addStep(
      sessionId,
      "thinking",
      `Identified ${subQuestions.length} research angles:\n${subQuestions.map((q, i) => `${i + 1}. ${q.angle}: "${q.question}"`).join("\n")}`
    );

    // Step 2: Search and read for each sub-question
    const findings: Array<{ subQuestion: string; results: SearchResult[] }> = [];

    for (const sq of subQuestions) {
      await addStep(sessionId, "searching", `Searching: "${sq.question}"`);

      let results: SearchResult[] = [];
      try {
        results = await searchAndRead(sq.question);
      } catch (err) {
        logger.warn({ err, query: sq.question }, "Search failed for sub-question");
        results = [];
      }

      if (results.length > 0) {
        await addStep(
          sessionId,
          "reading",
          `Reading ${results.length} sources for "${sq.angle}":\n${results.map((r) => `- ${r.title} (${r.url})`).join("\n")}`,
          JSON.stringify(results.map((r) => ({ url: r.url, title: r.title })))
        );
      }

      findings.push({ subQuestion: sq.question, results });
    }

    // Step 3: Synthesize
    await addStep(
      sessionId,
      "synthesizing",
      `Synthesizing findings from ${findings.reduce((acc, f) => acc + f.results.length, 0)} sources into a structured report...`
    );

    const report = await synthesizeReport(question, findings);

    // Step 4: Done
    await addStep(sessionId, "done", "Research complete. Full report is ready below.");

    await updateSession(sessionId, { status: "completed", report });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    logger.error({ err, sessionId }, "Research agent failed");
    await addStep(sessionId, "error", `Research failed: ${message}`).catch(() => {});
    await updateSession(sessionId, { status: "failed" }).catch(() => {});
  }
}
