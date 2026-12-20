import express from "express";
import pool from "./db.js";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/search", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (!q) {
    return res.status(400).json({ error: "Query parameter 'q' is required" });
  }

  try {
    const pattern = `%${q}%`;
    const sql = `
      SELECT id, source, source_id, url, score, title, author, created_at
      FROM documents
      WHERE title ILIKE $1 OR body ILIKE $1
      ORDER BY score DESC NULLS LAST, created_at DESC
      LIMIT 20
    `;
    const result = await pool.query(sql, [pattern]);

    res.json({
      query: q,
      count: result.rows.length,
      results: result.rows,
    });
  } catch (err) {
    console.error("Search error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default app;
