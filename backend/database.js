const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'app.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
  }
});

// Initialize tables
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('model', 'viewer')),
      balance REAL DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      viewerId INTEGER NOT NULL,
      modelId INTEGER NOT NULL,
      scheduledAt DATETIME NOT NULL,
      status TEXT DEFAULT 'pending',
      FOREIGN KEY (viewerId) REFERENCES users(id),
      FOREIGN KEY (modelId) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS tips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      viewerId INTEGER NOT NULL,
      modelId INTEGER NOT NULL,
      amount REAL NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (viewerId) REFERENCES users(id),
      FOREIGN KEY (modelId) REFERENCES users(id)
    )
  `);
});

module.exports = db;
