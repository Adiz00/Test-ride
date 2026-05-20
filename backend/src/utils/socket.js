const { Server } = require('socket.io');
const { verifyAccessToken } = require('../config/jwt');
const Ride = require('../models/Ride');

let io;
const userSockets = new Map();

function getTokenFromHandshake(socket) {
  const auth = socket.handshake.auth || {};
  const authorization = auth.authorization || auth.token || socket.handshake.headers.authorization;
  if (!authorization) return null;
  return authorization.startsWith('Bearer ') ? authorization.slice(7) : authorization;
}

async function socketAuth(socket, next) {
  const token = getTokenFromHandshake(socket);
  if (!token) {
    return next(new Error('Authentication error: access token required'));
  }

  try {
    const payload = verifyAccessToken(token);
    socket.user = { id: payload.id, role: payload.role };
    return next();
  } catch (error) {
    return next(new Error('Authentication error: invalid or expired token'));
  }
}

function joinRoomForUser(userId, roomName) {
  const socketIds = userSockets.get(userId);
  if (!socketIds || !io) return;

  socketIds.forEach((socketId) => {
    const socket = io.sockets.sockets.get(socketId);
    if (socket) {
      socket.join(roomName);
    }
  });
}

function leaveRoomForUser(userId, roomName) {
  const socketIds = userSockets.get(userId);
  if (!socketIds || !io) return;

  socketIds.forEach((socketId) => {
    const socket = io.sockets.sockets.get(socketId);
    if (socket) {
      socket.leave(roomName);
    }
  });
}

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
      methods: ['GET', 'POST', 'PATCH'],
      credentials: true,
    },
  });

  io.use(socketAuth);

  io.on('connection', (socket) => {
    const { id: userId, role } = socket.user;
    const sockets = userSockets.get(userId) || new Set();
    sockets.add(socket.id);
    userSockets.set(userId, sockets);

    if (role === 'driver') {
      socket.join(`driver:${userId}`);
      socket.join('drivers');
    }

    socket.on('driver:location', async ({ lat, lng }) => {
      if (socket.user.role !== 'driver') {
        return;
      }

      const ride = await Ride.findOne({ driver: socket.user.id, status: 'in-progress' });
      if (!ride) {
        return;
      }

      io.to(`ride:${ride._id}`).emit('ride:locationUpdate', {
        rideId: ride._id,
        lat,
        lng,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('disconnect', () => {
      const activeSockets = userSockets.get(userId);
      if (!activeSockets) return;
      activeSockets.delete(socket.id);
      if (activeSockets.size === 0) {
        userSockets.delete(userId);
      }
    });
  });

  return io;
}

function getIo() {
  if (!io) {
    throw new Error('Socket.io is not initialized');
  }
  return io;
}

module.exports = { initSocket, getIo, joinRoomForUser, leaveRoomForUser };

