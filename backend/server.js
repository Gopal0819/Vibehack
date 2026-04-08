import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import { users, rooms, addUserToStore, getUserFromStore, removeUserFromStore, addSparksToUser, MESSAGE_TTL } from './store.js';
import { checkToxicity } from './services/toxicityFilter.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ─── In-memory audio store ─────────────────────────────────────────────────
const audioStore = new Map(); // audioId → { buffer, mimeType, expiresAt }

// HTTP: Upload audio blob
app.post('/upload-audio', express.raw({ type: '*/*', limit: '10mb' }), (req, res) => {
  if (!req.body || req.body.length === 0) {
    return res.status(400).json({ error: 'No audio data received' });
  }
  const mimeType = req.headers['x-audio-mime'] || 'audio/webm';
  const audioId = uuidv4();
  const expiresAt = Date.now() + MESSAGE_TTL;
  audioStore.set(audioId, { buffer: req.body, mimeType, expiresAt });
  // auto-delete after TTL
  setTimeout(() => audioStore.delete(audioId), MESSAGE_TTL);
  res.json({ audioId, expiresAt });
});

// HTTP: Serve audio blob by ID
app.get('/audio/:id', (req, res) => {
  const entry = audioStore.get(req.params.id);
  if (!entry || Date.now() > entry.expiresAt) {
    return res.status(404).json({ error: 'Audio not found or expired' });
  }
  res.set('Content-Type', entry.mimeType);
  res.set('Accept-Ranges', 'bytes');
  res.set('Access-Control-Allow-Origin', '*');
  res.send(entry.buffer);
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  maxHttpBufferSize: 10e6  // 10MB - needed for audio binary data
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('join_vibe', ({ vibe }) => {
    const ghostId = `Phantom_${Math.floor(1000 + Math.random() * 9000)}`;
    const roomId = `room_${vibe}`;
    
    socket.join(roomId);
    
    const user = { id: ghostId, vibe, sparks: 0, roomId };
    addUserToStore(socket.id, user);

    if (!rooms.has(roomId)) {
      rooms.set(roomId, { users: new Set(), messages: [] });
    }
    rooms.get(roomId).users.add(socket.id);

    // Tell user their identity
    socket.emit('session_created', user);

    // Broadcast updated online count to everyone in the room
    const onlineCount = rooms.get(roomId).users.size;
    io.to(roomId).emit('room_user_count', { count: onlineCount });

    // Notify others
    socket.to(roomId).emit('sys_message', {
      id: uuidv4(),
      text: `A new ghost joined the ${vibe} vibe.`,
      type: 'system',
      timestamp: Date.now(),
      expiresAt: Date.now() + MESSAGE_TTL
    });
  });

  socket.on('send_message', (data) => {
    const user = getUserFromStore(socket.id);
    if (!user) return;

    // Reject huge image payloads
    if (data.imageData && data.imageData.length > 3 * 1024 * 1024) return;

    // Toxicity Check
    if (data.text) {
      const toxicity = checkToxicity(data.text);
      if (toxicity.isToxic) {
        socket.emit('sys_message', {
          id: uuidv4(),
          text: `Your message was blocked: ${toxicity.reason} Let's keep it positive. (Pause for 5s)`,
          type: 'system_error',
          timestamp: Date.now(),
          expiresAt: Date.now() + 10000
        });
        socket.emit('chill_mode', { duration: 5000 });
        return;
      }
    }

    const message = {
      id: uuidv4(),
      senderId: user.id,
      text: data.text || '',
      imageData: data.imageData || null,
      audioId: data.audioId || null,   // just an ID reference, not binary
      audioMime: data.audioMime || null,
      timestamp: Date.now(),
      expiresAt: Date.now() + MESSAGE_TTL,
      reactions: {}
    };

    const room = rooms.get(user.roomId);
    if (room) {
      room.messages.push(message);
      io.to(user.roomId).emit('new_message', message);
    }
  });

  socket.on('edit_message', ({ messageId, newText }) => {
    const user = getUserFromStore(socket.id);
    if (!user) return;
    
    const toxicity = checkToxicity(newText);
    if (toxicity.isToxic) {
      socket.emit('sys_message', {
        id: uuidv4(),
        text: `Your edit was blocked: ${toxicity.reason} Let's keep it positive. (Pause for 5s)`,
        type: 'system_error',
        timestamp: Date.now(),
        expiresAt: Date.now() + 10000
      });
      socket.emit('chill_mode', { duration: 5000 });
      return;
    }

    const room = rooms.get(user.roomId);
    if (room) {
      const msgIndex = room.messages.findIndex(m => m.id === messageId && m.senderId === user.id);
      if (msgIndex !== -1) {
        room.messages[msgIndex].text = newText;
        io.to(user.roomId).emit('message_edited', { messageId, newText });
      }
    }
  });

  socket.on('delete_message', ({ messageId }) => {
    const user = getUserFromStore(socket.id);
    if (!user) return;
    
    const room = rooms.get(user.roomId);
    if (room) {
      const msgIndex = room.messages.findIndex(m => m.id === messageId && m.senderId === user.id);
      if (msgIndex !== -1) {
        room.messages.splice(msgIndex, 1);
        io.to(user.roomId).emit('message_deleted', { messageId });
      }
    }
  });

  socket.on('toggle_reaction', ({ messageId, emoji }) => {
    const user = getUserFromStore(socket.id);
    if (!user) return;
    
    // curated emojis only
    if (!['❤️', '👍', '😂', '😮', '🔥', '👎'].includes(emoji)) return;

    const room = rooms.get(user.roomId);
    if (room) {
      const msgIndex = room.messages.findIndex(m => m.id === messageId);
      if (msgIndex !== -1) {
        const msg = room.messages[msgIndex];
        if (!msg.reactions) msg.reactions = {};
        
        // Ensure a user only has one active reaction on this message at a time
        for (const existingEmoji in msg.reactions) {
          if (existingEmoji !== emoji) {
            const idx = msg.reactions[existingEmoji].indexOf(user.id);
            if (idx !== -1) {
              msg.reactions[existingEmoji].splice(idx, 1);
              if (msg.reactions[existingEmoji].length === 0) {
                delete msg.reactions[existingEmoji];
              }
            }
          }
        }

        if (!msg.reactions[emoji]) msg.reactions[emoji] = [];
        
        const userIndex = msg.reactions[emoji].indexOf(user.id);
        if (userIndex === -1) {
          msg.reactions[emoji].push(user.id);
        } else {
          msg.reactions[emoji].splice(userIndex, 1);
        }
        
        if (msg.reactions[emoji].length === 0) {
          delete msg.reactions[emoji];
        }

        io.to(user.roomId).emit('reaction_updated', { messageId, reactions: msg.reactions });
      }
    }
  });

  socket.on('disconnect', () => {
    const user = getUserFromStore(socket.id);
    if (user) {
      socket.to(user.roomId).emit('sys_message', {
        id: uuidv4(),
        text: `A ghost faded away.`,
        type: 'system',
        timestamp: Date.now(),
        expiresAt: Date.now() + MESSAGE_TTL
      });
      const room = rooms.get(user.roomId);
      if (room) {
        room.users.delete(socket.id);
        // Broadcast updated count to remaining users
        io.to(user.roomId).emit('room_user_count', { count: room.users.size });
      }
      removeUserFromStore(socket.id);
    }
    console.log(`User disconnected: ${socket.id}`);
  });
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Ghost Protocol server running on port ${PORT}`);
});
