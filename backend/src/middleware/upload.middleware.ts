import multer from "multer";

export const uploadPdf = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 1,
    fields: 2,
    parts: 3,
  },

  fileFilter: (_req, file, callback) => {
    if (
      file.mimetype !== "application/pdf" ||
      !file.originalname.toLowerCase().endsWith(".pdf")
    ) {
      callback(new Error("Only PDF files are allowed"));
      return;
    }

    callback(null, true);
  },
});