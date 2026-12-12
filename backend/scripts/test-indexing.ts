import { pool } from "../src/config/db";
import { indexDocuments } from "../src/services/indexing.service";

async function main() {

  const email = process.argv[2];

  if (!email) {
    throw new Error("Please provide a test account email");
  }

  const result = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email.toLowerCase()]
  );

  if (!result.rowCount) {
    throw new Error("Test user not found");
  }

  const userId = result.rows[0].id;

  console.log("Starting document indexing...");

  const indexed = await indexDocuments(userId);

  console.log("Indexed pages:", indexed.indexedPages);

  console.log("Indexed chunks:", indexed.indexedChunks);

  console.log("Remaining pages:", indexed.remainingPages);

  console.log("SUCCESS: Indexing batch completed");
}

main()
  .catch((error) => {
    console.error("Indexing failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });