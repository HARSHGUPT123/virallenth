import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import aiRoutes from "./routes/ai.routes";

import { connectDatabase, pool } from "./config/db";
import authRoutes from "./routes/auth.routes";
import multer from "multer";
import documentRoutes from "./routes/document.routes";

import type {
  Request,
  Response,
  NextFunction,
} from "express";

dotenv.config();

if (
  !process.env.JWT_SECRET ||
  process.env.JWT_SECRET.length < 32
) {
  throw new Error("A secure JWT_SECRET is required");
}

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(helmet());

app.use(
  cors({
    origin: [
      "http://127.0.0.1:3000",
      "http://localhost:3000",
      process.env.FRONTEND_URL || "",
    ],
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to Virallenth",
  });
});

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      success: true,
      message: "Virallenth backend is running",
      database: "connected",
    });
  } catch {
    res.status(503).json({
      success: false,
      message: "Database unavailable",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/ai", aiRoutes);

app.use(
  (
    error: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    if (error instanceof multer.MulterError) {
      res.status(
        error.code === "LIMIT_FILE_SIZE" ? 413 : 400
      ).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "PDF must be smaller than 20 MB"
            : error.message,
      });

      return;
    }

    if (error.message === "Only PDF files are allowed") {
      res.status(400).json({
        success: false,
        message: error.message,
      });

      return;
    }

    console.error("Request error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to process request",
    });
  }
);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

async function startServer() {
  try {
    await connectDatabase();

    app.listen(PORT, "0.0.0.0", () => {
      console.log("Virallenth backend started");
      console.log(`Running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();