/**
 * Order service for N4 TOS Frontend
 * Handles all API communications for order management operations
 */

import {
  TransportOrder,
  OrderFormData,
  OrderSearchParams,
  OrderListResponse,
  OrderStatistics,
  OrderTimeline,
  CreateOrderRequest,
  UpdateOrderRequest,
  OrderOperationResponse,
  OrderStatus
} from '../types/order.types';

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const ORDERS_ENDPOINT = `${API_BASE_URL}/v1/n4/transport-orders`;
const UNIFIED_ECS_ENDPOINT = `${API_BASE_URL}/v1/unified-ecs`;

/**
 * HTTP client wrapper with error handling
 */
class ApiClient {
  private async request<T>(url: string, options: RequestInit = {}): Promise<T> {
    const defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    const config: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `HTTP ${response.status}` };
        }
        
        throw new ApiError(
          errorData.message || `Request failed with status ${response.status}`,
          response.status,
          errorData
        );
      }

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      }
      
      return await response.text() as unknown as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      
      throw new ApiError(
        error instanceof Error ? error.message : 'Network request failed',
        0,
        error
      );
    }
  }

  async get<T>(url: string, params?: Record<string, any>): Promise<T> {
    const urlWithParams = params ? `${url}?${new URLSearchParams(params)}` : url;
    return this.request<T>(urlWithParams, { method: 'GET' });
  }

  async post<T>(url: string, data?: any): Promise<T> {
    return this.request<T>(url, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(url: string, data?: any): Promise<T> {
    return this.request<T>(url, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(url: string, data?: any): Promise<T> {
    return this.request<T>(url, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(url: string): Promise<T> {
    return this.request<T>(url, { method: 'DELETE' });
  }
}

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Order service class with all CRUD operations
 */
export class OrderService {
  private client = new ApiClient();

  /**
   * Get a list of transport orders with pagination and filtering
   */
  async getOrders(params?: OrderSearchParams): Promise<OrderListResponse> {
    const queryParams: Record<string, string> = {};
    
    if (params) {
      if (params.status) queryParams.status = params.status;
      if (params.equipmentId) queryParams.equipmentId = params.equipmentId;
      if (params.yardId) queryParams.yardId = params.yardId;
      if (params.blockId) queryParams.blockId = params.blockId;
      if (params.dateFrom) queryParams.dateFrom = params.dateFrom.toISOString();
      if (params.dateTo) queryParams.dateTo = params.dateTo.toISOString();
      if (params.search) queryParams.search = params.search;
      if (params.page) queryParams.page = params.page.toString();
      if (params.pageSize) queryParams.pageSize = params.pageSize.toString();
      if (params.sortBy) queryParams.sortBy = params.sortBy;
      if (params.sortDirection) queryParams.sortDirection = params.sortDirection;
    }

    try {
      const response = await this.client.get<any>(ORDERS_ENDPOINT, queryParams);
      
      // Transform API response to match our interface
      return {
        orders: Array.isArray(response.data) ? response.data : response.orders || [],
        total: response.total || response.totalCount || 0,
        page: response.page || response.pageNumber || 1,
        pageSize: response.pageSize || response.size || 10,
        totalPages: response.totalPages || Math.ceil((response.total || 0) / (response.pageSize || 10))
      };
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      throw error;
    }
  }

  /**
   * Get a single transport order by ID
   */
  async getOrder(orderId: number): Promise<TransportOrder> {
    try {
      const response = await this.client.get<any>(`${ORDERS_ENDPOINT}/${orderId}`);
      return response.data || response;
    } catch (error) {
      console.error(`Failed to fetch order ${orderId}:`, error);
      throw error;
    }
  }

  /**
   * Create a new transport order
   */
  async createOrder(orderData: OrderFormData): Promise<OrderOperationResponse> {
    try {
      const request: CreateOrderRequest = { order: orderData };
      const response = await this.client.post<any>(ORDERS_ENDPOINT, request);
      
      return {
        success: true,
        order: response.data || response.order || response,
      };
    } catch (error) {
      console.error('Failed to create order:', error);
      
      if (error instanceof ApiError) {
        return {
          success: false,
          error: error.message,
          validationErrors: error.data?.validationErrors,
        };
      }
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create order',
      };
    }
  }

  /**
   * Update an existing transport order
   */
  async updateOrder(orderId: number, orderData: Partial<OrderFormData>): Promise<OrderOperationResponse> {
    try {
      const request: UpdateOrderRequest = { orderId, order: orderData };
      const response = await this.client.put<any>(`${ORDERS_ENDPOINT}/${orderId}`, request);
      
      return {
        success: true,
        order: response.data || response.order || response,
      };
    } catch (error) {
      console.error(`Failed to update order ${orderId}:`, error);
      
      if (error instanceof ApiError) {
        return {
          success: false,
          error: error.message,
          validationErrors: error.data?.validationErrors,
        };
      }
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update order',
      };
    }
  }

  /**
   * Delete a transport order
   */
  async deleteOrder(orderId: number): Promise<OrderOperationResponse> {
    try {
      await this.client.delete(`${ORDERS_ENDPOINT}/${orderId}`);
      
      return {
        success: true,
      };
    } catch (error) {
      console.error(`Failed to delete order ${orderId}:`, error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete order',
      };
    }
  }

  /**
   * Cancel a transport order
   */
  async cancelOrder(orderId: number, reason?: string): Promise<OrderOperationResponse> {
    try {
      const response = await this.client.patch<any>(`${ORDERS_ENDPOINT}/${orderId}/cancel`, {
        reason,
      });
      
      return {
        success: true,
        order: response.data || response.order || response,
      };
    } catch (error) {
      console.error(`Failed to cancel order ${orderId}:`, error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to cancel order',
      };
    }
  }

  /**
   * Get order statistics
   */
  async getOrderStatistics(): Promise<OrderStatistics> {
    try {
      const response = await this.client.get<any>(`${ORDERS_ENDPOINT}/statistics`);
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch order statistics:', error);
      
      // Return default statistics in case of error
      return {
        totalOrders: 0,
        activeOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        averageCompletionTime: 0,
        ordersByStatus: {
          [OrderStatus.ENTERED]: 0,
          [OrderStatus.WORKING]: 0,
          [OrderStatus.COMPLETE]: 0,
          [OrderStatus.CANCELLED]: 0,
          [OrderStatus.SUSPENDED]: 0,
          [OrderStatus.FAILED]: 0,
        },
        ordersByEquipment: {},
      };
    }
  }

  /**
   * Get order timeline/history
   */
  async getOrderTimeline(orderId: number): Promise<OrderTimeline> {
    try {
      const response = await this.client.get<any>(`${ORDERS_ENDPOINT}/${orderId}/timeline`);
      return response.data || response;
    } catch (error) {
      console.error(`Failed to fetch timeline for order ${orderId}:`, error);
      
      return {
        orderId,
        history: [],
      };
    }
  }

  /**
   * Get available equipment list for dropdown
   */
  async getEquipmentList(): Promise<string[]> {
    try {
      const response = await this.client.get<any>(`${API_BASE_URL}/v1/n4/equipment-status`);
      const equipment = response.data || response.equipment || response;
      
      if (Array.isArray(equipment)) {
        return equipment.map(eq => eq.equipmentId || eq.id).filter(Boolean);
      }
      
      return [];
    } catch (error) {
      console.error('Failed to fetch equipment list:', error);
      return [];
    }
  }

  /**
   * Get available yards list for dropdown
   */
  async getYardsList(): Promise<string[]> {
    try {
      // This would typically come from a yards endpoint
      // For now, return some default values
      return ['YARD1', 'YARD2', 'YARD3'];
    } catch (error) {
      console.error('Failed to fetch yards list:', error);
      return [];
    }
  }

  /**
   * Get available blocks for a specific yard
   */
  async getBlocksForYard(yardId: string): Promise<string[]> {
    try {
      // This would typically come from a blocks endpoint
      // For now, return some default values based on yard
      const blocksByYard: Record<string, string[]> = {
        'YARD1': ['A', 'B', 'C', 'D'],
        'YARD2': ['E', 'F', 'G', 'H'],
        'YARD3': ['I', 'J', 'K', 'L'],
      };
      
      return blocksByYard[yardId] || [];
    } catch (error) {
      console.error(`Failed to fetch blocks for yard ${yardId}:`, error);
      return [];
    }
  }
}

// Export a singleton instance
export const orderService = new OrderService();

// Export the class for dependency injection if needed
export default OrderService;