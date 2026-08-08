const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const db = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Mock Auth endpoint (plaintext password for MVP)
app.post('/api/auth/register', (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  db.run(`INSERT INTO users (username, password, role) VALUES (?, ?, ?)`,
    [username, password, role],
    function(err) {
      if (err) {
        return res.status(400).json({ error: 'Username may already exist' });
      }
      res.json({ id: this.lastID, username, role });
    }
  );
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  db.get(`SELECT * FROM users WHERE username = ? AND password = ?`, [username, password], (err, user) => {
    if (err || !user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    // Simple token replacement for MVP
    res.json({ token: `fake-jwt-for-user-${user.id}`, user });
  });
});

app.post('/api/tips', (req, res) => {
  const { viewerId, modelId, amount } = req.body;

  db.run(`INSERT INTO tips (viewerId, modelId, amount) VALUES (?, ?, ?)`,
    [viewerId, modelId, amount],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });

      // Update model balance
      db.run(`UPDATE users SET balance = balance + ? WHERE id = ?`, [amount, modelId]);

      // Notify model via socket
      io.to(`user_${modelId}`).emit('new_tip', { amount, viewerId });

      res.json({ success: true, tipId: this.lastID });
    }
  );
});

// WebRTC Signaling via Socket.io
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);
    // Register the socket for notifications (e.g. roomId could be user_${userId})
  });

  socket.on('offer', (data) => {
    socket.to(data.roomId).emit('offer', data);
  });

  socket.on('answer', (data) => {
    socket.to(data.roomId).emit('answer', data);
  });

  socket.on('ice-candidate', (data) => {
    socket.to(data.roomId).emit('ice-candidate', data);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
