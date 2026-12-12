import { Request, Response } from "express";
import { z } from "zod";

import { indexDocuments } from "../services/indexing.service";
import { retrieveSources } from "../services/retrieval.service";
import { generateAnswer } from "../services/gemini.service";
import { pool } from "../config/db";

const questionSchema = z.object({
  question: z.string().trim().min(3).max(2000),
});

const answerSchema = z.object({
  answer: z.string().min(1).max(12000),
  supported: z.boolean(),

  citations: z.array(
    z.object({
      sourceId: z.string(),
      quote: z.string().min(1).max(2000),
    })
  ).max(16),
});

const refusal =
  "I could not find sufficient information in your uploaded documents.";

function normalize(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

export async function indexKnowledge(
  req: Request,
  res: Response
): Promise<void> {

  try {

    const result = await indexDocuments(
      req.user!.id
    );

    res.json({
      success: true,
      message: "Indexing batch completed",
      ...result,
    });

  } catch (error) {

    console.error(
      "Indexing error:",
      error instanceof Error
        ? error.name
        : "Unknown error"
    );

    res.status(503).json({
      success: false,
      message:
        "Unable to index documents. Check the AI configuration and quota, then retry.",
    });
  }
}

export async function askQuestion(
  req: Request,
  res: Response
): Promise<void> {

  const parsed = questionSchema.safeParse(
    req.body
  );

  if (!parsed.success) {

    res.status(400).json({
      success: false,
      message: "Please enter a valid question",
    });

    return;
  }

  function refuse() {
    res.json({
      success: true,
      supported: false,
      answer: refusal,
      citations: [],
    });
  }

  try {

    const sources = await retrieveSources(
      req.user!.id,
      parsed.data.question
    );

    console.log("Retrieved sources:", sources.length);

    if (!sources.length) {
      console.log("REFUSAL: No relevant sources found");
      refuse();
      return;
    }

    const rawAnswer = await generateAnswer(
      parsed.data.question,

      sources.map((source) => ({
        sourceId: source.sourceId,
        content: source.content,
      }))
    );
    console.log("GEMINI RAW RESPONSE:", rawAnswer);
    let decoded: unknown;

    try {
      decoded = JSON.parse(rawAnswer);
    } catch {
      decoded = null;
    }

    const result = answerSchema.safeParse(decoded);
    console.log("JSON validation:", result.success);

    if (!result.success) {
      console.log("Validation errors:", result.error.issues);
    }

    if (
      !result.success ||
      !result.data.supported ||
      !result.data.citations.length
    ) {
      refuse();
      return;
    }

    const citations = result.data.citations.flatMap(
      (citation) => {

        const source = sources.find(
          (item) =>
            item.sourceId === citation.sourceId
        );

        if (!source) return [];

        const quote = normalize(citation.quote);

        if (
          !quote ||
          !normalize(source.content).includes(quote)
        ) {
          return [];
        }

        return [{
          sourceId: source.sourceId,
          documentId: source.documentId,
          title: source.title,
          filename: source.filename,
          version: source.version,
          page: source.page,
          quote: citation.quote,
        }];
      }
    );
    console.log("Valid citations:", citations.length);
    console.log(
      "Generated citations:",
      result.data.citations.length
    );
    const inlineIds = [
      ...result.data.answer.matchAll(/\[(S\d+)\]/g)
    ].map((match) => match[1]);

    const validIds = new Set(
      citations.map(
        (citation) => citation.sourceId
      )
    );

    if (
      !citations.length ||
      citations.length !== result.data.citations.length ||
      !inlineIds.length ||
      inlineIds.some((id) => !validIds.has(id))
    ) {
      refuse();
      return;
    }

    // Recheck ownership and active versions
    // before returning the generated answer.

    for (const citation of citations) {

      

      const check = await pool.query(
        `SELECT id FROM documents
         WHERE id = $1
         AND user_id = $2
         AND current_version = $3`,
        [
          citation.documentId,
          req.user!.id,
          citation.version,
        ]
      );

      if (!check.rowCount) {
        refuse();
        return;
      }
    }

    res.json({
      success: true,
      supported: true,
      answer: result.data.answer,
      citations,
    });

  } catch (error) {

    console.error(
      "AI request error:",
      error instanceof Error
        ? error.name
        : "Unknown error"
    );

    res.status(503).json({
      success: false,
      message:
        "AI service temporarily unavailable. Please try again.",
    });
  }
}