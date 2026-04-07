import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import Database from "better-sqlite3";

const db = new Database("expenses.db");

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    first_name TEXT,
    last_name TEXT
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    user_id INTEGER REFERENCES users(id),
    color_code TEXT
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    category_id INTEGER REFERENCES categories(id),
    amount DECIMAL(12, 2) NOT NULL,
    date TEXT NOT NULL,
    description TEXT
  );
`);

// Seed initial data if empty
const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
if (userCount.count === 0) {
  db.prepare("INSERT INTO users (email, first_name, last_name) VALUES (?, ?, ?)").run("demo@example.com", "Demo", "User");
  const categories = ["Food", "Transport", "Entertainment", "Bills", "Shopping"];
  const colors = ["#ef4444", "#3b82f6", "#f59e0b", "#10b981", "#8b5cf6"];
  categories.forEach((name, i) => {
    db.prepare("INSERT INTO categories (name, user_id, color_code) VALUES (?, ?, ?)").run(name, 1, colors[i]);
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- API Routes ---

  // Get all expenses for a user
  app.get("/api/expenses/:userId", (req, res) => {
    const { userId } = req.params;
    const expenses = db.prepare(`
      SELECT e.*, c.name as category_name, c.color_code 
      FROM expenses e 
      LEFT JOIN categories c ON e.category_id = c.id 
      WHERE e.user_id = ? 
      ORDER BY e.date DESC
    `).all(userId);
    res.json(expenses);
  });

  // Add a new expense
  app.post("/api/expenses", (req, res) => {
    const { user_id, category_id, amount, date, description } = req.body;
    try {
      const result = db.prepare(`
        INSERT INTO expenses (user_id, category_id, amount, date, description) 
        VALUES (?, ?, ?, ?, ?)
      `).run(user_id, category_id, amount, date, description);
      res.status(201).json({ id: result.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Delete an expense
  app.delete("/api/expenses/:id", (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM expenses WHERE id = ?").run(id);
    res.json({ message: "Deleted successfully" });
  });

  // Get spending by category
  app.get("/api/spending-by-category/:userId", (req, res) => {
    const { userId } = req.params;
    const results = db.prepare(`
      SELECT c.name, SUM(e.amount) as total
      FROM expenses e
      JOIN categories c ON e.category_id = c.id
      WHERE e.user_id = ?
      GROUP BY c.name
    `).all(userId);
    
    const output = (results as any[]).reduce((acc, curr) => {
      acc[curr.name] = curr.total;
      return acc;
    }, {});
    
    res.json(output);
  });

  // Get categories
  app.get("/api/categories/:userId", (req, res) => {
    const { userId } = req.params;
    const categories = db.prepare("SELECT * FROM categories WHERE user_id = ? OR user_id IS NULL").all(userId);
    res.json(categories);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
