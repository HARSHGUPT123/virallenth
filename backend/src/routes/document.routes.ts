import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware";
import { uploadPdf } from "../middleware/upload.middleware";

import {
  uploadDocument,
  listDocuments,
  replaceDocument,
  deleteDocument,
} from "../controllers/document.controller";

const router = Router();

router.use(authenticate);

router.get("/", listDocuments);

router.post(
  "/",
  uploadPdf.single("file"),
  uploadDocument
);

router.put(
  "/:id/replace",
  uploadPdf.single("file"),
  replaceDocument
);

router.delete(
  "/:id",
  deleteDocument
);

export default router;