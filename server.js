const express = require('express');
const path = require('path');
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}
const db = new Pool({ connectionString: process.env.DATABASE_URL });
db.on('error', err => console.error(err.message));

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const wrap = fn => (req, res, next) => fn(req, res).catch(next);

function read(req, res) {
  const title = String(req.body.title ?? '').trim();
  const priority = req.body.priority;
  const due = req.body.due || null;
  if (!title || title.length > 200 || !['low', 'medium', 'high'].includes(priority) || (due && !/^\d{4}-\d{2}-\d{2}$/.test(due))) {
    res.status(400).json({ error: 'Enter a task (up to 200 characters), a priority and a valid date.' });
    return null;
  }
  return [title, priority, due, req.body.done === true];
}

const COLS = "id, title, priority, to_char(due,'YYYY-MM-DD') AS due, done";

app.get('/api/todos', wrap(async (req, res) => {
  const r = await db.query(`SELECT ${COLS} FROM todos ORDER BY done, due NULLS LAST, id DESC`);
  res.json(r.rows);
}));

app.post('/api/todos', wrap(async (req, res) => {
  const v = read(req, res);
  if (!v) return;
  const r = await db.query(`INSERT INTO todos (title,priority,due,done) VALUES ($1,$2,$3,$4) RETURNING ${COLS}`, v);
  res.status(201).json(r.rows[0]);
}));

app.put('/api/todos/:id', wrap(async (req, res) => {
  const v = read(req, res);
  if (!v) return;
  const r = await db.query(`UPDATE todos SET title=$1,priority=$2,due=$3,done=$4 WHERE id=$5 RETURNING ${COLS}`, [...v, Number(req.params.id) || 0]);
  if (!r.rowCount) return res.status(404).json({ error: 'Task not found.' });
  res.json(r.rows[0]);
}));

app.delete('/api/todos/:id', wrap(async (req, res) => {
  const r = await db.query('DELETE FROM todos WHERE id=$1', [Number(req.params.id) || 0]);
  if (!r.rowCount) return res.status(404).json({ error: 'Task not found.' });
  res.status(204).end();
}));

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: 'The request could not be completed.' });
});

db.query(`CREATE TABLE IF NOT EXISTS todos (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('low','medium','high')),
  due DATE,
  done BOOLEAN NOT NULL DEFAULT false
)`)
  .then(() => app.listen(process.env.PORT || 3000, () => console.log(`Open http://localhost:${process.env.PORT || 3000}`)))
  .catch(err => { console.error('Database connection failed:', err.message); process.exit(1); });
