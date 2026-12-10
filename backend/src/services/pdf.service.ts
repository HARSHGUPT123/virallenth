export interface ExtractedPage {
  pageNumber: number;
  content: string;
}

export interface ExtractedPdf {
  pageCount: number;
  pages: ExtractedPage[];
}

export async function extractPdf(
  buffer: Buffer
): Promise<ExtractedPdf> {

  if (
    buffer.length < 5 ||
    buffer.subarray(0, 5).toString() !== "%PDF-"
  ) {
    throw new Error("Invalid PDF file");
  }

  const pdfjs = await import(
    "pdfjs-dist/legacy/build/pdf.mjs"
  );

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    useSystemFonts: true,
  });

  try {
    const pdf = await loadingTask.promise;

    if (pdf.numPages > 500) {
      throw new Error("PDF exceeds the 500-page limit");
    }

    const pages: ExtractedPage[] = [];

    let totalCharacters = 0;

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);

      const textContent = await page.getTextContent();

      const content = textContent.items
        .map((item) => {
          if ("str" in item) {
            return item.str + (item.hasEOL ? "\n" : " ");
          }

          return "";
        })
        .join("")
        .trim();

      totalCharacters += content.length;

      if (totalCharacters > 5_000_000) {
        throw new Error("PDF contains too much extracted text");
      }

      pages.push({
        pageNumber,
        content,
      });

      page.cleanup();
    }

    if (!pages.some((page) => page.content.length > 0)) {
      throw new Error(
        "No readable text found. Scanned PDFs require OCR."
      );
    }

    return {
      pageCount: pdf.numPages,
      pages,
    };

  } finally {
    await loadingTask.destroy();
  }
}