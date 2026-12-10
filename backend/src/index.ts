import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { connectDatabase, pool } from "./config/db";
import authRoutes from "./routes/auth.routes";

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