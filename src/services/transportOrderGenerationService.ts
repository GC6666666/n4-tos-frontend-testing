/**
 * Transport Order Generation Service for N4 TOS Frontend
 * Handles automated order generation, scenarios, and validation
 */

import { ApiError } from './orderService';

// Types for order generation
export interface OrderGenerationRequest {
  count: number;
  equipmentId?: string;
  yardId?: string;
  blockId?: string;
  orderType?: string;
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  parameters?: Record<string, any>;
}

export interface BatchGenerationRequest {
  batches: Array<{
    count: number;
    batchName?: string;
    delay?: number;
    parameters?: OrderGenerationRequest;
  }>;
  maxConcurrency?: number;
  stopOnError?: boolean;
}

export interface ScenarioGenerationRequest {
  scenarioId: string;
  parameters?: Record<string, any>;
  overrides?: Partial<OrderGenerationRequest>;
}

export interface GenerationResponse {
  success: boolean;
  jobId?: string;
  ordersGenerated?: number;
  orderIds?: number[];
  batchId?: string;
  message?: string;
  errors?: string[];
  timestamp: string;
  estimatedDuration?: number;
}

export interface GenerationScenario {
  id: string;
  name: string;
  description: string;
  category: 'BASIC' | 'STRESS_TEST' | 'EQUIPMENT_SPECIFIC' | 'CUSTOM';
  parameters: {
    defaultCount: number;
    equipmentTypes?: string[];
    orderTypes?: string[];
    complexity: 'LOW' | 'MEDIUM' | 'HIGH';
  };
  template: OrderGenerationRequest;
  isActive: boolean;
  created: string;
  lastUsed?: string;
  usageCount: number;
}

export interface DetailedGenerationRequest {
  scenario?: {
    name: string;
    description: string;
    equipmentTypes: string[];
    distributionPattern: 'UNIFORM' | 'BURST' | 'RANDOM' | 'WEIGHTED';
    timeRange: {
      start: string;
      end: string;
    };
  };
  generation: {
    totalOrders: number;
    batchSize: number;
    interval: number;
    equipmentDistribution: Record<string, number>;
    orderTypeDistribution: Record<string, number>;
    priorityDistribution: Record<string, number>;
  };
  validation: {
    enableValidation: boolean;
    maxErrorRate: number;
    requiredFields: string[];
    businessRules: string[];
  };
  execution: {
    dryRun: boolean;
    maxConcurrency: number;
    stopOnError: boolean;
    notifyOnCompletion: boolean;
  };
}

export interface GenerationPreview {
  totalOrders: number;
  estimatedDuration: number;
  distribution: {
    byEquipment: Record<string, number>;
    byOrderType: Record<string, number>;
    byPriority: Record<string, number>;
    timeline: Array<{
      timestamp: string;
      ordersCount: number;
      batchNumber: number;
    }>;
  };
  validation: {
    isValid: boolean;
    warnings: string[];
    errors: string[];
  };
  resourceEstimate: {
    cpuUsage: number;
    memoryUsage: number;
    networkBandwidth: number;
  };
}

export interface ScenarioStatistics {
  totalScenarios: number;
  activeScenarios: number;
  scenariosByCategory: Record<string, number>;
  usageStatistics: {
    mostUsed: Array<{
      scenarioId: string;
      name: string;
      usageCount: number;
      lastUsed: string;
    }>;
    recentlyCreated: Array<{
      scenarioId: string;
      name: string;
      created: string;
    }>;
  };
  performanceMetrics: {
    averageGenerationTime: number;
    successRate: number;
    totalOrdersGenerated: number;
  };
}

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const N4_ORDERS_ENDPOINT = `${API_BASE_URL}/v1/n4/transport-orders`;
const GENERATOR_ENDPOINT = `${API_BASE_URL}/v1/transport-order-generator`;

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
 * Transport Order Generation service
 */
export class TransportOrderGenerationService {
  private client = new ApiClient();

  /**
   * Generate single transport order
   * API: POST /api/v1/n4/transport-orders/generate/single
   */
  async generateSingleOrder(request: OrderGenerationRequest): Promise<GenerationResponse> {
    try {
      const response = await this.client.post<any>(`${N4_ORDERS_ENDPOINT}/generate/single`, request);
      
      return {
        success: true,
        jobId: response.jobId || response.id,
        ordersGenerated: 1,
        orderIds: response.orderIds || (response.orderId ? [response.orderId] : []),
        message: response.message || 'Single order generated successfully',
        timestamp: response.timestamp || new Date().toISOString(),
        estimatedDuration: response.estimatedDuration || 1000,
      };
    } catch (error) {
      console.error('Failed to generate single order:', error);
      
      return {
        success: false,
        ordersGenerated: 0,
        message: error instanceof Error ? error.message : 'Failed to generate order',
        errors: [error instanceof Error ? error.message : 'Generation failed'],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Generate multiple transport orders in batches
   * API: POST /api/v1/n4/transport-orders/generate/batch
   */
  async generateBatchOrders(request: BatchGenerationRequest): Promise<GenerationResponse> {
    try {
      const response = await this.client.post<any>(`${N4_ORDERS_ENDPOINT}/generate/batch`, request);
      
      return {
        success: true,
        jobId: response.jobId || response.id,
        ordersGenerated: response.ordersGenerated || response.totalOrders || 0,
        orderIds: response.orderIds || [],
        batchId: response.batchId,
        message: response.message || 'Batch orders generated successfully',
        timestamp: response.timestamp || new Date().toISOString(),
        estimatedDuration: response.estimatedDuration,
      };
    } catch (error) {
      console.error('Failed to generate batch orders:', error);
      
      return {
        success: false,
        ordersGenerated: 0,
        message: error instanceof Error ? error.message : 'Failed to generate batch orders',
        errors: [error instanceof Error ? error.message : 'Batch generation failed'],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Get available generation scenarios
   * API: GET /api/v1/n4/transport-orders/generate/scenarios
   */
  async getGenerationScenarios(): Promise<GenerationScenario[]> {
    try {
      const response = await this.client.get<any>(`${N4_ORDERS_ENDPOINT}/generate/scenarios`);
      
      const scenarios = response.data || response.scenarios || response;
      
      if (Array.isArray(scenarios)) {
        return scenarios.map(scenario => ({
          id: scenario.id || scenario.scenarioId,
          name: scenario.name,
          description: scenario.description || '',
          category: scenario.category || 'CUSTOM',
          parameters: {
            defaultCount: scenario.parameters?.defaultCount || scenario.defaultCount || 10,
            equipmentTypes: scenario.parameters?.equipmentTypes || scenario.equipmentTypes || [],
            orderTypes: scenario.parameters?.orderTypes || scenario.orderTypes || [],
            complexity: scenario.parameters?.complexity || scenario.complexity || 'MEDIUM',
          },
          template: scenario.template || scenario.parameters || {},
          isActive: scenario.isActive !== false,
          created: scenario.created || scenario.createdAt || new Date().toISOString(),
          lastUsed: scenario.lastUsed || scenario.lastUsedAt,
          usageCount: scenario.usageCount || 0,
        }));
      }
      
      return [];
    } catch (error) {
      console.error('Failed to fetch generation scenarios:', error);
      return this.getDefaultScenarios();
    }
  }

  /**
   * Generate orders based on scenario
   * API: POST /api/v1/n4/transport-orders/generate/by-scenario/{scenarioId}
   */
  async generateByScenario(scenarioId: string, request: ScenarioGenerationRequest): Promise<GenerationResponse> {
    try {
      const response = await this.client.post<any>(
        `${N4_ORDERS_ENDPOINT}/generate/by-scenario/${scenarioId}`,
        request
      );
      
      return {
        success: true,
        jobId: response.jobId || response.id,
        ordersGenerated: response.ordersGenerated || response.totalOrders || 0,
        orderIds: response.orderIds || [],
        message: response.message || `Orders generated using scenario ${scenarioId}`,
        timestamp: response.timestamp || new Date().toISOString(),
        estimatedDuration: response.estimatedDuration,
      };
    } catch (error) {
      console.error(`Failed to generate orders by scenario ${scenarioId}:`, error);
      
      return {
        success: false,
        ordersGenerated: 0,
        message: error instanceof Error ? error.message : 'Failed to generate orders by scenario',
        errors: [error instanceof Error ? error.message : 'Scenario generation failed'],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Generate orders with detailed configuration
   * API: POST /api/v1/transport-order-generator/generate
   */
  async generateDetailed(request: DetailedGenerationRequest): Promise<GenerationResponse> {
    try {
      const response = await this.client.post<any>(`${GENERATOR_ENDPOINT}/generate`, request);
      
      return {
        success: true,
        jobId: response.jobId || response.id,
        ordersGenerated: response.ordersGenerated || response.totalOrders || 0,
        orderIds: response.orderIds || [],
        message: response.message || 'Detailed order generation completed',
        timestamp: response.timestamp || new Date().toISOString(),
        estimatedDuration: response.estimatedDuration,
      };
    } catch (error) {
      console.error('Failed to generate detailed orders:', error);
      
      return {
        success: false,
        ordersGenerated: 0,
        message: error instanceof Error ? error.message : 'Failed to generate detailed orders',
        errors: [error instanceof Error ? error.message : 'Detailed generation failed'],
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Get scenario statistics
   * API: GET /api/v1/transport-order-generator/scenarios/statistics
   */
  async getScenarioStatistics(): Promise<ScenarioStatistics> {
    try {
      const response = await this.client.get<any>(`${GENERATOR_ENDPOINT}/scenarios/statistics`);
      const stats = response.data || response;
      
      return {
        totalScenarios: stats.totalScenarios || 0,
        activeScenarios: stats.activeScenarios || 0,
        scenariosByCategory: stats.scenariosByCategory || {},
        usageStatistics: {
          mostUsed: stats.usageStatistics?.mostUsed || [],
          recentlyCreated: stats.usageStatistics?.recentlyCreated || [],
        },
        performanceMetrics: {
          averageGenerationTime: stats.performanceMetrics?.averageGenerationTime || 0,
          successRate: stats.performanceMetrics?.successRate || 0,
          totalOrdersGenerated: stats.performanceMetrics?.totalOrdersGenerated || 0,
        },
      };
    } catch (error) {
      console.error('Failed to fetch scenario statistics:', error);
      
      return {
        totalScenarios: 0,
        activeScenarios: 0,
        scenariosByCategory: {},
        usageStatistics: {
          mostUsed: [],
          recentlyCreated: [],
        },
        performanceMetrics: {
          averageGenerationTime: 0,
          successRate: 0,
          totalOrdersGenerated: 0,
        },
      };
    }
  }

  /**
   * Preview generation distribution
   * API: POST /api/v1/transport-order-generator/preview
   */
  async previewGeneration(request: DetailedGenerationRequest): Promise<GenerationPreview> {
    try {
      const response = await this.client.post<any>(`${GENERATOR_ENDPOINT}/preview`, request);
      const preview = response.data || response;
      
      return {
        totalOrders: preview.totalOrders || 0,
        estimatedDuration: preview.estimatedDuration || 0,
        distribution: {
          byEquipment: preview.distribution?.byEquipment || {},
          byOrderType: preview.distribution?.byOrderType || {},
          byPriority: preview.distribution?.byPriority || {},
          timeline: preview.distribution?.timeline || [],
        },
        validation: {
          isValid: preview.validation?.isValid !== false,
          warnings: preview.validation?.warnings || [],
          errors: preview.validation?.errors || [],
        },
        resourceEstimate: {
          cpuUsage: preview.resourceEstimate?.cpuUsage || 0,
          memoryUsage: preview.resourceEstimate?.memoryUsage || 0,
          networkBandwidth: preview.resourceEstimate?.networkBandwidth || 0,
        },
      };
    } catch (error) {
      console.error('Failed to preview generation:', error);
      
      return {
        totalOrders: 0,
        estimatedDuration: 0,
        distribution: {
          byEquipment: {},
          byOrderType: {},
          byPriority: {},
          timeline: [],
        },
        validation: {
          isValid: false,
          warnings: [],
          errors: ['Failed to generate preview'],
        },
        resourceEstimate: {
          cpuUsage: 0,
          memoryUsage: 0,
          networkBandwidth: 0,
        },
      };
    }
  }

  /**
   * Validate generation request
   * API: POST /api/v1/transport-order-generator/validate
   */
  async validateGenerationRequest(request: DetailedGenerationRequest): Promise<{
    isValid: boolean;
    warnings: string[];
    errors: string[];
    suggestions: string[];
  }> {
    try {
      const response = await this.client.post<any>(`${GENERATOR_ENDPOINT}/validate`, request);
      const validation = response.data || response;
      
      return {
        isValid: validation.isValid !== false,
        warnings: validation.warnings || [],
        errors: validation.errors || [],
        suggestions: validation.suggestions || [],
      };
    } catch (error) {
      console.error('Failed to validate generation request:', error);
      
      return {
        isValid: false,
        warnings: [],
        errors: [error instanceof Error ? error.message : 'Validation failed'],
        suggestions: ['Check your request parameters and try again'],
      };
    }
  }

  /**
   * Get default scenarios when API is not available
   */
  private getDefaultScenarios(): GenerationScenario[] {
    return [
      {
        id: 'basic-load-test',
        name: 'Basic Load Test',
        description: 'Generate a moderate number of orders for basic load testing',
        category: 'BASIC',
        parameters: {
          defaultCount: 100,
          equipmentTypes: ['YARD_CRANE', 'RTG'],
          orderTypes: ['DISCHARGE', 'LOAD'],
          complexity: 'LOW',
        },
        template: {
          count: 100,
          priority: 'NORMAL',
        },
        isActive: true,
        created: new Date().toISOString(),
        usageCount: 0,
      },
      {
        id: 'stress-test',
        name: 'Stress Test',
        description: 'High-volume order generation for stress testing',
        category: 'STRESS_TEST',
        parameters: {
          defaultCount: 1000,
          equipmentTypes: ['YARD_CRANE', 'RTG', 'SHIP_CRANE'],
          orderTypes: ['DISCHARGE', 'LOAD', 'REHANDLE'],
          complexity: 'HIGH',
        },
        template: {
          count: 1000,
          priority: 'HIGH',
        },
        isActive: true,
        created: new Date().toISOString(),
        usageCount: 0,
      },
      {
        id: 'equipment-specific',
        name: 'Equipment Specific Test',
        description: 'Generate orders for specific equipment types',
        category: 'EQUIPMENT_SPECIFIC',
        parameters: {
          defaultCount: 50,
          equipmentTypes: ['YARD_CRANE'],
          orderTypes: ['DISCHARGE', 'LOAD'],
          complexity: 'MEDIUM',
        },
        template: {
          count: 50,
          equipmentId: 'YC001',
          priority: 'NORMAL',
        },
        isActive: true,
        created: new Date().toISOString(),
        usageCount: 0,
      },
    ];
  }
}

// Export a singleton instance
export const transportOrderGenerationService = new TransportOrderGenerationService();

// Export the class for dependency injection if needed
export default TransportOrderGenerationService;