/**
 * Equipment Service for N4 TOS Frontend
 * Handles device monitoring, status queries, and registration operations
 * Supports real-time monitoring with 500ms update frequency
 */

import { ApiError } from './orderService';

// Types for equipment data
export interface EquipmentStatus {
  equipmentId: string;
  status: 'AVAILABLE' | 'WORKING' | 'MAINTENANCE' | 'ERROR' | 'OFFLINE';
  position?: {
    x: number;
    y: number;
    z?: number;
  };
  load?: {
    containerId?: string;
    weight?: number;
    type?: string;
  };
  timestamp: string;
  health: {
    cpu?: number;
    memory?: number;
    temperature?: number;
    connectivity: boolean;
  };
  workOrder?: {
    orderId: number;
    currentStep?: string;
    progress?: number;
  };
}

export interface EquipmentRegistration {
  equipmentId: string;
  equipmentType: 'YARD_CRANE' | 'SHIP_CRANE' | 'RTG' | 'TRUCK' | 'OTHER';
  location: {
    yardId: string;
    blockId?: string;
    position: {
      x: number;
      y: number;
    };
  };
  capabilities: string[];
  metadata?: Record<string, any>;
}

export interface EquipmentListResponse {
  equipment: EquipmentStatus[];
  total: number;
  timestamp: string;
}

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const EQUIPMENT_ENDPOINT = `${API_BASE_URL}/v1/n4/equipment-status`;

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
}

/**
 * Equipment service with monitoring and management operations
 */
export class EquipmentService {
  private client = new ApiClient();
  private monitoringInterval?: number;
  private subscribers: Array<(equipment: EquipmentStatus[]) => void> = [];

  /**
   * Get status for all equipment
   * API: GET /api/v1/n4/equipment-status
   */
  async getAllEquipmentStatus(): Promise<EquipmentListResponse> {
    try {
      const response = await this.client.get<any>(EQUIPMENT_ENDPOINT);
      
      return {
        equipment: Array.isArray(response.data) ? response.data : response.equipment || [],
        total: response.total || response.equipment?.length || 0,
        timestamp: response.timestamp || new Date().toISOString(),
      };
    } catch (error) {
      console.error('Failed to fetch equipment status:', error);
      throw error;
    }
  }

  /**
   * Get status for specific equipment
   * API: GET /api/v1/n4/equipment-status/{equipmentId}
   */
  async getEquipmentStatus(equipmentId: string): Promise<EquipmentStatus> {
    try {
      const response = await this.client.get<any>(`${EQUIPMENT_ENDPOINT}/${equipmentId}`);
      return response.data || response;
    } catch (error) {
      console.error(`Failed to fetch status for equipment ${equipmentId}:`, error);
      throw error;
    }
  }

  /**
   * Register new equipment
   * API: POST /api/v1/n4/equipment-status/register
   */
  async registerEquipment(equipmentData: EquipmentRegistration): Promise<{
    success: boolean;
    equipmentId?: string;
    error?: string;
  }> {
    try {
      const response = await this.client.post<any>(`${EQUIPMENT_ENDPOINT}/register`, equipmentData);
      
      return {
        success: true,
        equipmentId: response.equipmentId || response.data?.equipmentId,
      };
    } catch (error) {
      console.error('Failed to register equipment:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register equipment',
      };
    }
  }

  /**
   * Start real-time monitoring with 500ms update frequency
   */
  startRealTimeMonitoring(): void {
    if (this.monitoringInterval) {
      this.stopRealTimeMonitoring();
    }

    this.monitoringInterval = window.setInterval(async () => {
      try {
        const response = await this.getAllEquipmentStatus();
        this.notifySubscribers(response.equipment);
      } catch (error) {
        console.error('Real-time monitoring error:', error);
      }
    }, 500); // 500ms update frequency as specified

    console.log('Started real-time equipment monitoring (500ms interval)');
  }

  /**
   * Stop real-time monitoring
   */
  stopRealTimeMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = undefined;
      console.log('Stopped real-time equipment monitoring');
    }
  }

  /**
   * Subscribe to real-time equipment updates
   */
  subscribe(callback: (equipment: EquipmentStatus[]) => void): () => void {
    this.subscribers.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.subscribers.indexOf(callback);
      if (index > -1) {
        this.subscribers.splice(index, 1);
      }
    };
  }

  /**
   * Notify all subscribers of equipment updates
   */
  private notifySubscribers(equipment: EquipmentStatus[]): void {
    this.subscribers.forEach(callback => {
      try {
        callback(equipment);
      } catch (error) {
        console.error('Error in equipment monitoring subscriber:', error);
      }
    });
  }

  /**
   * Get equipment by type
   */
  async getEquipmentByType(equipmentType: string): Promise<EquipmentStatus[]> {
    try {
      const response = await this.getAllEquipmentStatus();
      return response.equipment.filter(eq => 
        eq.equipmentId.toLowerCase().includes(equipmentType.toLowerCase())
      );
    } catch (error) {
      console.error(`Failed to fetch equipment by type ${equipmentType}:`, error);
      return [];
    }
  }

  /**
   * Get equipment in specific yard/block
   */
  async getEquipmentInLocation(yardId?: string, blockId?: string): Promise<EquipmentStatus[]> {
    try {
      const response = await this.getAllEquipmentStatus();
      
      // Note: This filtering logic would need to be enhanced based on actual equipment data structure
      // For now, we'll return all equipment as location filtering may need backend support
      return response.equipment;
    } catch (error) {
      console.error('Failed to fetch equipment by location:', error);
      return [];
    }
  }

  /**
   * Check if monitoring is active
   */
  isMonitoring(): boolean {
    return this.monitoringInterval !== undefined;
  }

  /**
   * Get monitoring status
   */
  getMonitoringStatus(): {
    active: boolean;
    interval: number;
    subscriberCount: number;
  } {
    return {
      active: this.isMonitoring(),
      interval: 500,
      subscriberCount: this.subscribers.length,
    };
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.stopRealTimeMonitoring();
    this.subscribers = [];
  }
}

// Export a singleton instance
export const equipmentService = new EquipmentService();

// Export the class for dependency injection if needed
export default EquipmentService;