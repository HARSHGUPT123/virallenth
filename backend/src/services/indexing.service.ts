import { pool } from "../config/db";
import { chunkText } from "./chunk.service";

import {
  createEmbedding,
  embeddingModel,
} from "./gemini.service";

export async function indexDocuments(
  userId: string
) {

  const result = await pool.query(
    `SELECT p.id, p.content

     FROM document_pages p

     JOIN document_versions v
       ON v.id = p.version_id

     JOIN documents d
       ON d.id = v.document_id

     WHERE d.user_id = $1

       AND v.version_number = d.current_version

       AND LENGTH(TRIM(p.content)) > 0

       AND NOT EXISTS (
         SELECT 1
         FROM document_chunks c
         WHERE c.page_id = p.id
         AND c.embedding_model = $2
       )

     ORDER BY d.id, p.page_number

     LIMIT 10`,
    [userId, embeddingModel]
  );

  let indexedPages = 0;
  let indexedChunks = 0;

  for (const page of result.rows) {

    const chunks = chunkText(page.content);

    if (!chunks.length) continue;

    const embeddings: number[][] = [];

    for (const chunk of chunks) {

      const embedding = await createEmbedding(
        chunk,
        "RETRIEVAL_DOCUMENT"
      );

      embeddings.push(embedding);
    }

    const client = await pool.connect();

    try {

      await client.query("BEGIN");

      for (
        let index = 0;
        index < chunks.length;
        index++
      ) {

        await client.query(
          `INSERT INTO document_chunks (
            page_id,
            chunk_index,
            content,
            embedding,
            embedding_model
          )

          VALUES ($1, $2, $3, $4::vector, $5)

          ON CONFLICT (
            page_id,
            chunk_index,
            embedding_model
          ) DO NOTHING`,
          [
            page.id,
            index,
            chunks[index],
            JSON.stringify(embeddings[index]),
            embeddingModel,
          ]
        );
      }

      await client.query("COMMIT");

      indexedPages++;
      indexedChunks += chunks.length;

    } catch (error) {

      await client.query("ROLLBACK").catch(() => {});

      throw error;

    } finally {

      client.release();
    }
  }

  const remaining = await pool.query(
    `SELECT COUNT(*)::int AS count

     FROM document_pages p

     JOIN document_versions v
       ON v.id = p.version_id

     JOIN documents d
       ON d.id = v.document_id

     WHERE d.user_id = $1

       AND v.version_number = d.current_version

       AND LENGTH(TRIM(p.content)) > 0

       AND NOT EXISTS (
         SELECT 1
         FROM document_chunks c
         WHERE c.page_id = p.id
         AND c.embedding_model = $2
       )`,
    [userId, embeddingModel]
  );

  return {
    indexedPages,
    indexedChunks,
    remainingPages: remaining.rows[0].count,
  };
}