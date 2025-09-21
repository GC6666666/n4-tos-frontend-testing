/**
 * Health Service for N4 TOS Frontend
 * Handles system health monitoring and performance checks
 */

import { ApiError } from './orderService';

// Types for health data
export interface HealthStatus {
  status: 'UP' | 'DOWN' | 'DEGRADED' | 'UNKNOWN';
  timestamp: string;
  version?: string;
  uptime?: number;
  details: {
    database?: ComponentHealth;
    redis?: ComponentHealth;
    external_apis?: ComponentHealth;
    disk_space?: ComponentHealth;
    memory?: ComponentHealth;
    cpu?: ComponentHealth;
  };
}

export interface ComponentHealth {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  details?: Record<string, any>;
  responseTime?: number;
  error?: string;
}

export interface PerformanceHealth {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  timestamp: string;
  metrics: {
    cpu_usage: number;
    memory_usage: number;
    disk_usage: number;
    active_connections: number;
    response_time_avg: number;
    error_rate: number;
  };
  thresholds: {
    cpu_warning: number;
    cpu_critical: number;
    memory_warning: number;
    memory_critical: number;
    response_time_warning: number;
    response_time_critical: number;
  };
}

export interface TransportOrderGeneratorHealth {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  timestamp: string;
  version?: string;
  active_jobs: number;
  queue_size: number;
  last_generation: string;
  details: {
    scenarios_loaded: number;
    templates_available: number;
    generation_rate: number;
    error_count_24h: number;
  };
}

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const PERFORMANCE_HEALTH_ENDPOINT = `${API_BASE_URL}/v1/performance/health`;
const GENERATOR_HEALTH_ENDPOINT = `${API_BASE_URL}/v1/transport-order-generator/health`;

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

  async get<T>(url: string): Promise<T> {
    return this.request<T>(url, { method: 'GET' });
  }
}

/**
 * Health service for system monitoring
 */
export class HealthService {
  private client = new ApiClient();
  private healthInterval?: number;
  private healthSubscribers: Array<(health: HealthStatus) => void> = [];

  /**
   * Get system performance health
   * API: GET /api/v1/performance/health
   */
  async getPerformanceHealth(): Promise<PerformanceHealth> {
    try {
      const response = await this.client.get<any>(PERFORMANCE_HEALTH_ENDPOINT);
      
      // Transform response to match our interface
      const healthData = response.data || response;
      
      return {
        status: healthData.status || 'UP',
        timestamp: healthData.timestamp || new Date().toISOString(),
        metrics: {
          cpu_usage: healthData.metrics?.cpu_usage || healthData.cpu_usage || 0,
          memory_usage: healthData.metrics?.memory_usage || healthData.memory_usage || 0,
          disk_usage: healthData.metrics?.disk_usage || healthData.disk_usage || 0,
          active_connections: healthData.metrics?.active_connections || healthData.active_connections || 0,
          response_time_avg: healthData.metrics?.response_time_avg || healthData.response_time || 0,
          error_rate: healthData.metrics?.error_rate || healthData.error_rate || 0,
        },
        thresholds: {
          cpu_warning: 70,
          cpu_critical: 90,
          memory_warning: 80,
          memory_critical: 95,
          response_time_warning: 1000,
          response_time_critical: 5000,
          ...healthData.thresholds,
        },
      };
    } catch (error) {
      console.error('Failed to fetch performance health:', error);
      
      // Return degraded status in case of error
      return {
        status: 'DOWN',
        timestamp: new Date().toISOString(),
        metrics: {
          cpu_usage: 0,
          memory_usage: 0,
          disk_usage: 0,
          active_connections: 0,
          response_time_avg: 0,
          error_rate: 100,
        },
        thresholds: {
          cpu_warning: 70,
          cpu_critical: 90,
          memory_warning: 80,
          memory_critical: 95,
          response_time_warning: 1000,
          response_time_critical: 5000,
        },
      };
    }
  }

  /**
   * Get transport order generator health
   * API: GET /api/v1/transport-order-generator/health
   */
  async getTransportOrderGeneratorHealth(): Promise<TransportOrderGeneratorHealth> {
    try {
      const response = await this.client.get<any>(GENERATOR_HEALTH_ENDPOINT);
      const healthData = response.data || response;
      
      return {
        status: healthData.status || 'UP',
        timestamp: healthData.timestamp || new Date().toISOString(),
        version: healthData.version,
        active_jobs: healthData.active_jobs || 0,
        queue_size: healthData.queue_size || 0,
        last_generation: healthData.last_generation || new Date().toISOString(),
        details: {
          scenarios_loaded: healthData.details?.scenarios_loaded || healthData.scenarios_loaded || 0,
          templates_available: healthData.details?.templates_available || healthData.templates_available || 0,
          generation_rate: healthData.details?.generation_rate || healthData.generation_rate || 0,
          error_count_24h: healthData.details?.error_count_24h || healthData.error_count_24h || 0,
        },
      };
    } catch (error) {
      console.error('Failed to fetch transport order generator health:', error);
      
      return {
        status: 'DOWN',
        timestamp: new Date().toISOString(),
        active_jobs: 0,
        queue_size: 0,
        last_generation: new Date().toISOString(),
        details: {
          scenarios_loaded: 0,
          templates_available: 0,
          generation_rate: 0,
          error_count_24h: 1,
        },
      };
    }
  }

  /**
   * Get overall system health (combines all health checks)
   */
  async getOverallHealth(): Promise<HealthStatus> {
    try {
      const [performanceHealth, generatorHealth] = await Promise.allSettled([
        this.getPerformanceHealth(),
        this.getTransportOrderGeneratorHealth(),
      ]);

      const perfStatus = performanceHealth.status === 'fulfilled' ? performanceHealth.value.status : 'DOWN';
      const genStatus = generatorHealth.status === 'fulfilled' ? generatorHealth.value.status : 'DOWN';
      
      // Determine overall status
      let overallStatus: 'UP' | 'DOWN' | 'DEGRADED';
      if (perfStatus === 'DOWN' || genStatus === 'DOWN') {
        overallStatus = 'DOWN';
      } else if (perfStatus === 'DEGRADED' || genStatus === 'DEGRADED') {
        overallStatus = 'DEGRADED';
      } else {
        overallStatus = 'UP';
      }

      return {
        status: overallStatus,
        timestamp: new Date().toISOString(),
        uptime: Date.now() - new Date('2024-01-01').getTime(), // Placeholder uptime
        details: {
          database: { status: perfStatus },
          external_apis: { status: genStatus },
          memory: { 
            status: performanceHealth.status === 'fulfilled' && performanceHealth.value.metrics.memory_usage < 80 ? 'UP' : 'DEGRADED'
          },
          cpu: {
            status: performanceHealth.status === 'fulfilled' && performanceHealth.value.metrics.cpu_usage < 70 ? 'UP' : 'DEGRADED'
          },
        },
      };
    } catch (error) {
      console.error('Failed to fetch overall health:', error);
      
      return {
        status: 'DOWN',
        timestamp: new Date().toISOString(),
        details: {},
      };
    }
  }

  /**
   * Start periodic health monitoring
   */
  startHealthMonitoring(interval: number = 5000): void {
    if (this.healthInterval) {
      this.stopHealthMonitoring();
    }

    this.healthInterval = window.setInterval(async () => {
      try {
        const health = await this.getOverallHealth();
        this.notifyHealthSubscribers(health);
      } catch (error) {
        console.error('Health monitoring error:', error);
      }
    }, interval);

    console.log(`Started health monitoring (${interval}ms interval)`);
  }

  /**
   * Stop health monitoring
   */
  stopHealthMonitoring(): void {
    if (this.healthInterval) {
      clearInterval(this.healthInterval);
      this.healthInterval = undefined;
      console.log('Stopped health monitoring');
    }
  }

  /**
   * Subscribe to health updates
   */
  subscribeToHealth(callback: (health: HealthStatus) => void): () => void {
    this.healthSubscribers.push(callback);
    
    return () => {
      const index = this.healthSubscribers.indexOf(callback);
      if (index > -1) {
        this.healthSubscribers.splice(index, 1);
      }
    };
  }

  /**
   * Notify health subscribers
   */
  private notifyHealthSubscribers(health: HealthStatus): void {
    this.healthSubscribers.forEach(callback => {
      try {
        callback(health);
      } catch (error) {
        console.error('Error in health monitoring subscriber:', error);
      }
    });
  }

  /**
   * Check if health monitoring is active
   */
  isHealthMonitoring(): boolean {
    return this.healthInterval !== undefined;
  }

  /**
   * Get health monitoring status
   */
  getHealthMonitoringStatus(): {
    active: boolean;
    subscriberCount: number;
  } {
    return {
      active: this.isHealthMonitoring(),
      subscriberCount: this.healthSubscribers.length,
    };
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.stopHealthMonitoring();
    this.healthSubscribers = [];
  }
}

// Export a singleton instance
export const healthService = new HealthService();

// Export the class for dependency injection if needed
export default HealthService;