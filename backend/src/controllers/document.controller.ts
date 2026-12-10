import { Request, Response } from "express";
import { PoolClient } from "pg";
import { z } from "zod";

import { pool } from "../config/db";
import {
  extractPdf,
  ExtractedPdf,
} from "../services/pdf.service";

const idSchema = z.string().uuid();

function validId(id: unknown): id is string {
  return idSchema.safeParse(id).success;
}

async function saveVersion(
  client: PoolClient,
  documentId: string,
  version: number,
  file: Express.Multer.File,
  extracted: ExtractedPdf
) {
  const result = await client.query(
    `INSERT INTO document_versions (
      document_id,
      version_number,
      original_filename,
      file_size,
      file_data,
      page_count
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING id`,
    [
      documentId,
      version,
      file.originalname.slice(0, 255),
      file.size,
      file.buffer,
      extracted.pageCount,
    ]
  );

  const versionId = result.rows[0].id;

  for (const page of extracted.pages) {
    await client.query(
      `INSERT INTO document_pages (
        version_id,
        page_number,
        content
      )
      VALUES ($1, $2, $3)`,
      [
        versionId,
        page.pageNumber,
        page.content,
      ]
    );
  }

  return versionId;
}

export async function uploadDocument(
  req: Request,
  res: Response
): Promise<void> {

  if (!req.file) {
    res.status(400).json({
      success: false,
      message: "Please select a PDF file",
    });
    return;
  }

  const file = req.file;

  const titleResult = z.string()
    .trim()
    .min(1)
    .max(255)
    .safeParse(
      req.body?.title ||
      file.originalname.replace(/\.pdf$/i, "")
    );

  if (!titleResult.success) {
    res.status(400).json({
      success: false,
      message: "Invalid document title",
    });
    return;
  }

  let extracted: ExtractedPdf;

  try {
    extracted = await extractPdf(file.buffer);
  } catch (error) {
    res.status(422).json({
      success: false,
      message: error instanceof Error
        ? error.message
        : "Unable to read PDF",
    });
    return;
  }

  let client: PoolClient | undefined;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO documents (user_id, title)
       VALUES ($1, $2)
       RETURNING id, title, current_version,
                 status, created_at`,
      [
        req.user!.id,
        titleResult.data,
      ]
    );

    const document = result.rows[0];

    await saveVersion(
      client,
      document.id,
      1,
      file,
      extracted
    );

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Document uploaded successfully",
      document: {
        ...document,
        page_count: extracted.pageCount,
        file_size: file.size,
      },
    });

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Upload error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to upload document",
    });

  } finally {
    client?.release();
  }
}

export async function listDocuments(
  req: Request,
  res: Response
): Promise<void> {

  try {
    const result = await pool.query(
      `SELECT
        d.id,
        d.title,
        d.status,
        d.current_version,
        d.created_at,
        d.updated_at,
        v.original_filename,
        v.file_size,
        v.page_count

       FROM documents d

       JOIN document_versions v
         ON v.document_id = d.id
         AND v.version_number = d.current_version

       WHERE d.user_id = $1

       ORDER BY d.updated_at DESC`,
      [req.user!.id]
    );

    res.json({
      success: true,
      documents: result.rows,
    });

  } catch (error) {
    console.error("List documents error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve documents",
    });
  }
}

export async function replaceDocument(
  req: Request,
  res: Response
): Promise<void> {

  const documentId = req.params.id;

  if (!validId(documentId)) {
    res.status(400).json({
      success: false,
      message: "Invalid document ID",
    });
    return;
  }

  if (!req.file) {
    res.status(400).json({
      success: false,
      message: "Please select a replacement PDF",
    });
    return;
  }

  const file = req.file;

  let client: PoolClient | undefined;

  try {
    const ownership = await pool.query(
      `SELECT id FROM documents
       WHERE id = $1 AND user_id = $2`,
      [documentId, req.user!.id]
    );

    if (!ownership.rowCount) {
      res.status(404).json({
        success: false,
        message: "Document not found",
      });
      return;
    }

    let extracted: ExtractedPdf;

    try {
      extracted = await extractPdf(file.buffer);
    } catch (error) {
      res.status(422).json({
        success: false,
        message: error instanceof Error
          ? error.message
          : "Unable to read PDF",
      });
      return;
    }

    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `SELECT id, current_version
       FROM documents
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [documentId, req.user!.id]
    );

    if (!result.rowCount) {
      await client.query("ROLLBACK");

      res.status(404).json({
        success: false,
        message: "Document not found",
      });
      return;
    }

    const nextVersion =
      result.rows[0].current_version + 1;

    await saveVersion(
      client,
      documentId,
      nextVersion,
      file,
      extracted
    );

    await client.query(
      `UPDATE documents
       SET current_version = $1,
           updated_at = NOW(),
           status = 'ready'
       WHERE id = $2 AND user_id = $3`,
      [
        nextVersion,
        documentId,
        req.user!.id,
      ]
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      message: "Document replaced successfully",
      version: nextVersion,
    });

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Replace document error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to replace document",
    });

  } finally {
    client?.release();
  }
}

export async function deleteDocument(
  req: Request,
  res: Response
): Promise<void> {

  const documentId = req.params.id;

  if (!validId(documentId)) {
    res.status(400).json({
      success: false,
      message: "Invalid document ID",
    });
    return;
  }

  try {
    const result = await pool.query(
      `DELETE FROM documents
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [
        documentId,
        req.user!.id,
      ]
    );

    if (!result.rowCount) {
      res.status(404).json({
        success: false,
        message: "Document not found",
      });
      return;
    }

    res.json({
      success: true,
      message: "Document deleted successfully",
    });

  } catch (error) {
    console.error("Delete document error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete document",
    });
  }
}