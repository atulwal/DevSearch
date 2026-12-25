import express from "express";
import pool from "./db.js";
import { preprocess } from "./preprocess.js";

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

  const tokens = preprocess(q);
  const uniqueTokens = [...new Set(tokens)];

  if (tokens.length === 0) {
    return res.json({
      query: q,
      count: 0,
      results: [],
    });
  }

  try {
    const sql = `
      SELECT d.id, d.source, d.source_id, d.url, d.score, d.title, d.author, d.created_at,
       COUNT(DISTINCT t.id) AS matched_terms,
       SUM(p.term_frequency) AS total_tf
FROM terms t
JOIN postings p ON p.term_id = t.id
JOIN documents d ON d.id = p.document_id
WHERE t.term = ANY($1)
GROUP BY d.id
ORDER BY matched_terms DESC, total_tf DESC, d.score DESC NULLS LAST
LIMIT 20
    `;
    const result = await pool.query(sql, [uniqueTokens]);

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
