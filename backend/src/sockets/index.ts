import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { verifyAccessToken } from '../utils/jwt';
import { SellerStore } from '../models/SellerStore';

let io: Server | null = null;

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (token) {
        const payload = verifyAccessToken(token);
        socket.data.userId = payload.sub;
        socket.data.role = payload.role;
      }
      next();
    } catch {
      next(); // allow anonymous connections for public live data
    }
  });

  io.on('connection', async (socket: Socket) => {
    const userId = socket.data.userId as string | undefined;
    if (userId) {
      socket.join(`user:${userId}`);
      if (socket.data.role === 'seller') {
        const store = await SellerStore.findOne({ owner: userId });
        if (store) socket.join(`store:${store._id}`);
      }
    }
    socket.on('order:watch', (orderId: string) => socket.join(`order:${orderId}`));
    logger.debug(`socket connected ${socket.id} user=${userId ?? 'anon'}`);
  });

  return io;
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  io?.to(`user:${userId}`).emit(event, payload);
}
export function emitToStore(storeId: string, event: string, payload: unknown): void {
  io?.to(`store:${storeId}`).emit(event, payload);
}
export function emitToOrder(orderId: string, event: string, payload: unknown): void {
  io?.to(`order:${orderId}`).emit(event, payload);
}
export function emitPublic(event: string, payload: unknown): void {
  io?.emit(event, payload);
}
