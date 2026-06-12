const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');

let io = null;
const userSockets = new Map(); // Maps userId -> [socketId]
const restaurantRooms = new Map(); // Maps restaurantId -> room

const initSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: '*', // Allow all origins for development ease
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    // Handshake parsing for authentication
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    let userId = null;
    let userRole = null;

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkey12345');
        userId = decoded.id;
        userRole = decoded.role;

        // Register user socket
        if (!userSockets.has(userId)) {
          userSockets.set(userId, []);
        }
        userSockets.get(userId).push(socket.id);
        console.log(`Socket connected: User ${userId} (${userRole}) with socket ID ${socket.id}`);
      } catch (err) {
        console.log('Socket handshake JWT validation failed:', err.message);
      }
    } else {
      console.log(`Socket connected anonymously: socket ID ${socket.id}`);
    }

    // Join restaurant room for live order/booking updates (for owners/staff)
    socket.on('joinRestaurant', (restaurantId) => {
      socket.join(`restaurant_${restaurantId}`);
      console.log(`Socket ${socket.id} joined restaurant room: restaurant_${restaurantId}`);
    });

    // Join personal user room for targeted notifications
    if (userId) {
      socket.join(`user_${userId}`);
    }

    // Handle disconnect
    socket.on('disconnect', () => {
      if (userId && userSockets.has(userId)) {
        const sockets = userSockets.get(userId).filter(sid => sid !== socket.id);
        if (sockets.length === 0) {
          userSockets.delete(userId);
        } else {
          userSockets.set(userId, sockets);
        }
        console.log(`Socket disconnected: User ${userId}`);
      }
    });
  });

  return io;
};

// Send real-time notification to a specific user
const sendToUser = (userId, event, data) => {
  if (io) {
    io.to(`user_${userId}`).emit(event, data);
    console.log(`Realtime: Emitting event ${event} to user_${userId}`);
  }
};

// Broadcast to restaurant owners/staff
const sendToRestaurant = (restaurantId, event, data) => {
  if (io) {
    io.to(`restaurant_${restaurantId}`).emit(event, data);
    console.log(`Realtime: Emitting event ${event} to restaurant_${restaurantId}`);
  }
};

// Broadcast to all connected clients (e.g. system notifications)
const broadcast = (event, data) => {
  if (io) {
    io.emit(event, data);
    console.log(`Realtime: Broadcasting event ${event} to all clients`);
  }
};

module.exports = {
  initSocket,
  sendToUser,
  sendToRestaurant,
  broadcast
};
