import cors from "cors";
import express from "express";
import { database } from "./database.js";
import { createStudentRouter } from "./routes/studentRoutes.js";

const app = express();
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...(process.env.CLIENT_ORIGIN || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean),
]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    return callback(new Error("This origin is not allowed to access the API."));
  },
}));
app.use(express.json({ limit: "32kb" }));

app.get("/", (req, res) => {
  return res.json({ message: "Student Management API is running." });
});

app.get("/api/health", (req, res) => {
  return res.json({ status: "ok", database: "connected" });
});

app.use("/api/students", createStudentRouter(database));

app.use((req, res) => {
  return res.status(404).json({ message: "API endpoint not found." });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body must contain valid JSON." });
  }
  if (error.message === "This origin is not allowed to access the API.") {
    return res.status(403).json({ message: error.message });
  }

  console.error("API request failed:", error);
  return res.status(500).json({ message: "An unexpected server error occurred." });
});

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid port number between 1 and 65535.");
}

const httpServer = app.listen(port, () => {
  console.log(`Student API running on port ${port}. SQLite database is ready.`);
});

function shutdown(signal) {
  console.log(`${signal} received. Closing the API server.`);
  httpServer.close(error => {
    if (error) {
      console.error("Failed to close the HTTP server:", error.message);
      process.exitCode = 1;
    }
    database.close();
  });
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
