import cors from "cors";
import "dotenv/config";
import express from "express";
import { connectDB } from "./config/db";
import authRoutes from "./routes/auth.routes";
import postRoutes from "./routes/post.routes";
import userRoutes from "./routes/user.routes";
import commentRoutes from "./routes/comment.routes";
import feedRoutes from "./routes/feed.routes";
import shareRoutes from "./routes/share.routes";

import swaggerUi from "swagger-ui-express";
import { openapiSpec } from "./docs/openapi";

const app = express();
const PORT = process.env.PORT || 5000;

// ---------- Middleware ----------
app.use(cors());
app.use(express.json());
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openapiSpec));
// ---------- Routes ----------
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "MIVLO API is running" });
});
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/users", userRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/feed", feedRoutes);
app.use("/api/shares", shareRoutes);
//Swager API docs
app.get("/api/docs.json", (req, res) => {
  res.json(openapiSpec);
});

// ---------- Start ----------
async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      // 2. only then accept requests
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Could not start server:", error);
    process.exit(1); // stop the app, there's no point running without a DB
  }
}

startServer();
