export function chunkText(
  text: string,
  chunkSize = 1800,
  overlap = 250
): string[] {

  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();

  if (!normalized) return [];

  const chunks: string[] = [];

  let start = 0;

  while (start < normalized.length) {

    let end = Math.min(
      start + chunkSize,
      normalized.length
    );

    if (end < normalized.length) {

      const boundary = Math.max(
        normalized.lastIndexOf("\n", end),
        normalized.lastIndexOf(" ", end)
      );

      if (boundary > start + chunkSize / 2) {
        end = boundary;
      }
    }

    const chunk = normalized
      .slice(start, end)
      .trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= normalized.length) {
      break;
    }

    start = Math.max(
      start + 1,
      end - overlap
    );
  }

  return chunks;
}