import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 4000;

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to Virallenth"
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "Virallenth backend is running"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Virallenth backend started");
  console.log("Running on port 4000");
});
