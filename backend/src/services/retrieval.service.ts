import { pool } from "../config/db";

import {
  createEmbedding,
  embeddingModel,
} from "./gemini.service";

export interface RetrievedSource {
  sourceId: string;
  documentId: string;
  title: string;
  filename: string;
  version: number;
  page: number;
  content: string;
  similarity: number;
}

export async function retrieveSources(
  userId: string,
  question: string
): Promise<RetrievedSource[]> {

  const embedding = await createEmbedding(
    question,
    "RETRIEVAL_QUERY"
  );

  const result = await pool.query(
    `SELECT
      d.id AS document_id,
      d.title,
      v.original_filename,
      v.version_number,
      p.page_number,
      c.content,

      1 - (
        c.embedding <=> $1::vector
      ) AS similarity

     FROM document_chunks c

     JOIN document_pages p
       ON p.id = c.page_id

     JOIN document_versions v
       ON v.id = p.version_id

     JOIN documents d
       ON d.id = v.document_id

     WHERE d.user_id = $2

       AND v.version_number = d.current_version

       AND c.embedding_model = $3

     ORDER BY c.embedding <=> $1::vector

     LIMIT 8`,
    [
      JSON.stringify(embedding),
      userId,
      embeddingModel,
    ]
  );
console.log("RETRIEVAL DEBUG:", {
  userId,
  question,
  totalResults: result.rows.length,
  scores: result.rows.map((row) => ({
    title: row.title,
    page: row.page_number,
    similarity: Number(row.similarity),
  })),
});
  return result.rows

    .filter(
      (row) => Number(row.similarity) >= 0.20
    )

    .map((row, index) => ({
      sourceId: `S${index + 1}`,
      documentId: row.document_id,
      title: row.title,
      filename: row.original_filename,
      version: row.version_number,
      page: row.page_number,
      content: row.content,
      similarity: Number(row.similarity),
    }));
}