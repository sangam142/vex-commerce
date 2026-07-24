import { EventEmitter } from 'events';
import { Types } from 'mongoose';

export interface OrderEventPayload {
  orderId: string;
  orderNumber: string;
  userId: string;
  storeIds: string[];
  total?: number;
  status?: string;
}

export interface StockLowPayload {
  productId: string;
  productName: string;
  storeId: string;
  stock: number;
}

interface Events {
  'order.created': (p: OrderEventPayload) => void;
  'order.status_changed': (p: OrderEventPayload) => void;
  'payment.succeeded': (p: OrderEventPayload) => void;
  'payment.refunded': (p: OrderEventPayload & { amount: number }) => void;
  'stock.low': (p: StockLowPayload) => void;
  'user.registered': (p: { userId: string; email: string; name: string; verifyToken: string }) => void;
}

class TypedBus extends EventEmitter {
  emitEvent<K extends keyof Events>(event: K, ...args: Parameters<Events[K]>): boolean {
    return super.emit(event, ...args);
  }
  onEvent<K extends keyof Events>(event: K, listener: Events[K]): this {
    return super.on(event, listener as (...args: unknown[]) => void);
  }
}

export const bus = new TypedBus();
export const toId = (v: Types.ObjectId | string) => String(v);
