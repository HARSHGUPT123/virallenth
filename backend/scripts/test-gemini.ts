import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const ai = new GoogleGenAI({ apiKey });

  console.log("Testing Gemini chat model...");

  const response = await ai.models.generateContent({
    model:
      process.env.GEMINI_CHAT_MODEL ||
      "gemini-2.5-flash",
    contents:
      "Reply with exactly: Virallenth AI is working",
  });

  console.log("AI response:", response.text);

  console.log("Testing embedding model...");

  const embedding = await ai.models.embedContent({
    model:
      process.env.GEMINI_EMBEDDING_MODEL ||
      "gemini-embedding-001",
    contents: "Virallenth document intelligence",
    config: {
      outputDimensionality: 768,
    },
  });

  const dimensions =
    embedding.embeddings?.[0]?.values?.length;

  if (dimensions !== 768) {
    throw new Error(
      `Unexpected embedding dimensions: ${dimensions}`
    );
  }

  console.log("Embedding dimensions:", dimensions);
  console.log("SUCCESS: Gemini integration is working");
}

main().catch((error) => {
  console.error("Gemini test failed:", error.message);
  process.exit(1);
});