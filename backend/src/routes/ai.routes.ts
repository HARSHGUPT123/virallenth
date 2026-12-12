import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware";

import {
  indexKnowledge,
  askQuestion,
} from "../controllers/ai.controller";

const router = Router();

router.use(authenticate);

router.post("/index", indexKnowledge);

router.post("/ask", askQuestion);

export default router;