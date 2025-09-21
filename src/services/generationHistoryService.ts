/**
 * Generation History Service for N4 TOS Frontend
 * Handles all API communications for order generation history and analytics
 */

import {
  GenerationHistoryEntry,
  GenerationHistoryFilter,
  GenerationAnalytics,
  GenerationJob,
  GenerationJobStatus,
  TimeSeriesData,
  PerformanceMetrics,
  BatchStatistics,
  GenerationScenarioType
} from '../types/generation.types';

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const GENERATION_ENDPOINT = `${API_BASE_URL}/v1/generation`;
const HISTORY_ENDPOINT = `${GENERATION_ENDPOINT}/history`;
const ANALYTICS_ENDPOINT = `${GENERATION_ENDPOINT}/analytics`;

/**
 * HTTP client wrapper with error handling (reused from orderService pattern)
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
 * Generation History service with all history and analytics operations
 */
export class GenerationHistoryService {
  private client = new ApiClient();

  /**
   * Get generation history with filtering and pagination
   */
  async getGenerationHistory(filter?: GenerationHistoryFilter): Promise<{
    entries: GenerationHistoryEntry[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const queryParams: Record<string, string> = {};
    
    if (filter) {
      if (filter.status?.length) {
        queryParams.status = filter.status.join(',');
      }
      if (filter.dateFrom) {
        queryParams.dateFrom = filter.dateFrom.toISOString();
      }
      if (filter.dateTo) {
        queryParams.dateTo = filter.dateTo.toISOString();
      }
      if (filter.scenarioType?.length) {
        queryParams.scenarioType = filter.scenarioType.join(',');
      }
      if (filter.createdBy) {
        queryParams.createdBy = filter.createdBy;
      }
      if (filter.hasErrors !== undefined) {
        queryParams.hasErrors = filter.hasErrors.toString();
      }
      if (filter.page) {
        queryParams.page = filter.page.toString();
      }
      if (filter.pageSize) {
        queryParams.pageSize = filter.pageSize.toString();
      }
    }

    try {
      const response = await this.client.get<any>(HISTORY_ENDPOINT, queryParams);
      
      return {
        entries: Array.isArray(response.data) ? response.data : response.entries || [],
        total: response.total || response.totalCount || 0,
        page: response.page || response.pageNumber || 1,
        pageSize: response.pageSize || response.size || 10,
        totalPages: response.totalPages || Math.ceil((response.total || 0) / (response.pageSize || 10))
      };
    } catch (error) {
      console.error('Failed to fetch generation history:', error);
      throw error;
    }
  }

  /**
   * Get detailed information about a specific generation job
   */
  async getGenerationJobDetails(jobId: string): Promise<GenerationJob> {
    try {
      const response = await this.client.get<any>(`${GENERATION_ENDPOINT}/jobs/${jobId}`);
      return response.data || response;
    } catch (error) {
      console.error(`Failed to fetch job details for ${jobId}:`, error);
      throw error;
    }
  }

  /**
   * Get generation analytics and statistics
   */
  async getGenerationAnalytics(
    dateFrom?: Date,
    dateTo?: Date,
    scenarioTypes?: GenerationScenarioType[]
  ): Promise<GenerationAnalytics> {
    const queryParams: Record<string, string> = {};
    
    if (dateFrom) {
      queryParams.dateFrom = dateFrom.toISOString();
    }
    if (dateTo) {
      queryParams.dateTo = dateTo.toISOString();
    }
    if (scenarioTypes?.length) {
      queryParams.scenarioTypes = scenarioTypes.join(',');
    }

    try {
      const response = await this.client.get<any>(ANALYTICS_ENDPOINT, queryParams);
      const analytics = response.data || response;
      
      // Ensure we have proper default values
      return {
        totalJobs: analytics.totalJobs || 0,
        totalOrdersGenerated: analytics.totalOrdersGenerated || 0,
        averageJobDuration: analytics.averageJobDuration || 0,
        successRate: analytics.successRate || 0,
        jobsByStatus: analytics.jobsByStatus || this.getDefaultJobsByStatus(),
        jobsByScenarioType: analytics.jobsByScenarioType || this.getDefaultJobsByScenarioType(),
        ordersGeneratedOverTime: analytics.ordersGeneratedOverTime || [],
        performanceMetrics: analytics.performanceMetrics || this.getDefaultPerformanceMetrics(),
      };
    } catch (error) {
      console.error('Failed to fetch generation analytics:', error);
      
      // Return default analytics in case of error
      return this.getDefaultAnalytics();
    }
  }

  /**
   * Get time series data for orders generated over time
   */
  async getOrdersGeneratedTimeSeries(
    dateFrom: Date,
    dateTo: Date,
    granularity: 'hour' | 'day' | 'week' | 'month' = 'day'
  ): Promise<TimeSeriesData[]> {
    const queryParams = {
      dateFrom: dateFrom.toISOString(),
      dateTo: dateTo.toISOString(),
      granularity,
    };

    try {
      const response = await this.client.get<any>(`${ANALYTICS_ENDPOINT}/timeseries`, queryParams);
      return response.data || response || [];
    } catch (error) {
      console.error('Failed to fetch time series data:', error);
      return [];
    }
  }

  /**
   * Get performance metrics for a specific time period
   */
  async getPerformanceMetrics(
    dateFrom: Date,
    dateTo: Date
  ): Promise<PerformanceMetrics> {
    const queryParams = {
      dateFrom: dateFrom.toISOString(),
      dateTo: dateTo.toISOString(),
    };

    try {
      const response = await this.client.get<any>(`${ANALYTICS_ENDPOINT}/performance`, queryParams);
      return response.data || response || this.getDefaultPerformanceMetrics();
    } catch (error) {
      console.error('Failed to fetch performance metrics:', error);
      return this.getDefaultPerformanceMetrics();
    }
  }

  /**
   * Get batch statistics for a specific job
   */
  async getBatchStatistics(jobId: string): Promise<BatchStatistics[]> {
    try {
      const response = await this.client.get<any>(`${GENERATION_ENDPOINT}/jobs/${jobId}/batches`);
      return response.data || response.batches || [];
    } catch (error) {
      console.error(`Failed to fetch batch statistics for job ${jobId}:`, error);
      return [];
    }
  }

  /**
   * Delete generation history entries (bulk operation)
   */
  async deleteHistoryEntries(entryIds: string[]): Promise<{
    success: boolean;
    deletedCount: number;
    errors?: string[];
  }> {
    try {
      const response = await this.client.post<any>(`${HISTORY_ENDPOINT}/delete`, {
        entryIds,
      });
      
      return {
        success: true,
        deletedCount: response.deletedCount || entryIds.length,
        errors: response.errors,
      };
    } catch (error) {
      console.error('Failed to delete history entries:', error);
      
      return {
        success: false,
        deletedCount: 0,
        errors: [error instanceof Error ? error.message : 'Failed to delete entries'],
      };
    }
  }

  /**
   * Export generation history to CSV/Excel
   */
  async exportHistory(
    filter?: GenerationHistoryFilter,
    format: 'csv' | 'excel' = 'csv'
  ): Promise<Blob> {
    const queryParams: Record<string, string> = { format };
    
    if (filter) {
      if (filter.status?.length) {
        queryParams.status = filter.status.join(',');
      }
      if (filter.dateFrom) {
        queryParams.dateFrom = filter.dateFrom.toISOString();
      }
      if (filter.dateTo) {
        queryParams.dateTo = filter.dateTo.toISOString();
      }
      if (filter.scenarioType?.length) {
        queryParams.scenarioType = filter.scenarioType.join(',');
      }
      if (filter.createdBy) {
        queryParams.createdBy = filter.createdBy;
      }
      if (filter.hasErrors !== undefined) {
        queryParams.hasErrors = filter.hasErrors.toString();
      }
    }

    try {
      const url = `${HISTORY_ENDPOINT}/export?${new URLSearchParams(queryParams)}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Export failed with status ${response.status}`);
      }
      
      return await response.blob();
    } catch (error) {
      console.error('Failed to export history:', error);
      throw error;
    }
  }

  /**
   * Get recent generation jobs (for dashboard widgets)
   */
  async getRecentJobs(limit: number = 10): Promise<GenerationHistoryEntry[]> {
    try {
      const response = await this.client.get<any>(`${HISTORY_ENDPOINT}/recent`, {
        limit: limit.toString(),
      });
      
      return response.data || response.entries || [];
    } catch (error) {
      console.error('Failed to fetch recent jobs:', error);
      return [];
    }
  }

  /**
   * Get top performing scenarios
   */
  async getTopScenarios(
    limit: number = 5,
    metric: 'usage' | 'success_rate' | 'efficiency' = 'usage'
  ): Promise<Array<{
    scenarioName: string;
    scenarioType: GenerationScenarioType;
    value: number;
    label: string;
  }>> {
    try {
      const response = await this.client.get<any>(`${ANALYTICS_ENDPOINT}/top-scenarios`, {
        limit: limit.toString(),
        metric,
      });
      
      return response.data || response.scenarios || [];
    } catch (error) {
      console.error('Failed to fetch top scenarios:', error);
      return [];
    }
  }

  // Helper methods for default values
  private getDefaultJobsByStatus(): Record<GenerationJobStatus, number> {
    return {
      [GenerationJobStatus.PENDING]: 0,
      [GenerationJobStatus.RUNNING]: 0,
      [GenerationJobStatus.COMPLETED]: 0,
      [GenerationJobStatus.FAILED]: 0,
      [GenerationJobStatus.CANCELLED]: 0,
      [GenerationJobStatus.PAUSED]: 0,
    };
  }

  private getDefaultJobsByScenarioType(): Record<GenerationScenarioType, number> {
    return {
      [GenerationScenarioType.BASIC]: 0,
      [GenerationScenarioType.BULK]: 0,
      [GenerationScenarioType.STRESS_TEST]: 0,
      [GenerationScenarioType.EQUIPMENT_SPECIFIC]: 0,
      [GenerationScenarioType.TIME_BASED]: 0,
      [GenerationScenarioType.CUSTOM]: 0,
    };
  }

  private getDefaultPerformanceMetrics(): PerformanceMetrics {
    return {
      averageOrdersPerSecond: 0,
      peakOrdersPerSecond: 0,
      averageBatchDuration: 0,
      errorRate: 0,
      resourceUtilization: 0,
    };
  }

  private getDefaultAnalytics(): GenerationAnalytics {
    return {
      totalJobs: 0,
      totalOrdersGenerated: 0,
      averageJobDuration: 0,
      successRate: 0,
      jobsByStatus: this.getDefaultJobsByStatus(),
      jobsByScenarioType: this.getDefaultJobsByScenarioType(),
      ordersGeneratedOverTime: [],
      performanceMetrics: this.getDefaultPerformanceMetrics(),
    };
  }
}

// Export a singleton instance
export const generationHistoryService = new GenerationHistoryService();

// Export the class for dependency injection if needed
export default GenerationHistoryService;