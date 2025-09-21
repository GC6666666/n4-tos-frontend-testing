/**
 * Order management type definitions for N4 TOS Frontend
 * These types represent the data structures used throughout the order management system
 */

export interface TransportOrder {
  toGkey: number;
  toNbr: string;
  toStatus: OrderStatus;
  toVersion: number;
  equipmentId?: string;
  yardId?: string;
  blockId?: string;
  bayNumber?: number;
  cellNumber?: number;
  tierLevel?: number;
  workInstruction?: string;
  priority?: number;
  created?: Date;
  updated?: Date;
  completedAt?: Date;
  startedAt?: Date;
  estimatedTime?: number;
  actualTime?: number;
  notes?: string;
}

export enum OrderStatus {
  ENTERED = 'ENTERED',
  WORKING = 'WORKING',
  COMPLETE = 'COMPLETE',
  CANCELLED = 'CANCELLED',
  SUSPENDED = 'SUSPENDED',
  FAILED = 'FAILED'
}

export interface OrderFormData {
  toNbr?: string;
  equipmentId?: string;
  yardId?: string;
  blockId?: string;
  bayNumber?: number;
  cellNumber?: number;
  tierLevel?: number;
  workInstruction?: string;
  priority?: number;
  notes?: string;
}

export interface OrderValidationErrors {
  toNbr?: string;
  equipmentId?: string;
  yardId?: string;
  blockId?: string;
  bayNumber?: string;
  cellNumber?: string;
  tierLevel?: string;
  workInstruction?: string;
  priority?: string;
  notes?: string;
}

export interface OrderSearchParams {
  status?: OrderStatus;
  equipmentId?: string;
  yardId?: string;
  blockId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface OrderListResponse {
  orders: TransportOrder[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface OrderStatistics {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  averageCompletionTime: number;
  ordersByStatus: Record<OrderStatus, number>;
  ordersByEquipment: Record<string, number>;
}

export interface OrderHistoryEntry {
  id: number;
  orderId: number;
  previousStatus: OrderStatus;
  newStatus: OrderStatus;
  timestamp: Date;
  notes?: string;
  userId?: string;
}

export interface OrderTimeline {
  orderId: number;
  history: OrderHistoryEntry[];
}

export interface CreateOrderRequest {
  order: OrderFormData;
}

export interface UpdateOrderRequest {
  orderId: number;
  order: Partial<OrderFormData>;
}

export interface OrderOperationResponse {
  success: boolean;
  order?: TransportOrder;
  error?: string;
  validationErrors?: OrderValidationErrors;
}