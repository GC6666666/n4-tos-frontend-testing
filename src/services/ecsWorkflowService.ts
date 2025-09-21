/**
 * ECS Workflow Service for N4 TOS Frontend
 * Handles unified ECS operations and workflow step execution
 * Supports step-by-step execution (Steps 4-13) and ABORT scenarios
 */

import { ApiError } from './orderService';

// Types for ECS workflow data
export interface EcsWorkflowRequest {
  transportOrderId: number;
  equipmentId?: string;
  containerId?: string;
  parameters?: Record<string, any>;
}

export interface EcsWorkflowResponse {
  success: boolean;
  step?: number;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'FAILED' | 'ABORTED';
  message?: string;
  data?: any;
  timestamp: string;
  nextStep?: number;
  error?: string;
}

export interface EcsProcessResponse {
  success: boolean;
  processId?: string;
  status: 'STARTED' | 'FAILED' | 'ABORTED';
  message?: string;
  data?: any;
  abortScenario?: string;
  timestamp: string;
}

export type AbortScenarioType = 'ABORT_01' | 'ABORT_02' | 'ABORT_03' | 'ABORT_04' | 'ABORT_05' | 'ABORT_06';

export interface AbortScenarioRequest {
  transportOrderId: number;
  scenario: AbortScenarioType;
  reason?: string;
  parameters?: Record<string, any>;
}

export interface WorkflowStatus {
  transportOrderId: number;
  currentStep: number;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'ABORTED';
  stepsCompleted: number[];
  lastUpdate: string;
  equipmentId?: string;
  containerId?: string;
  error?: string;
}

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const ECS_ENDPOINT = `${API_BASE_URL}/v1/unified-ecs`;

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

  async post<T>(url: string, data?: any): Promise<T> {
    return this.request<T>(url, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }
}

/**
 * ECS Workflow service for unified operations
 */
export class EcsWorkflowService {
  private client = new ApiClient();
  private workflowStatuses = new Map<number, WorkflowStatus>();

  /**
   * Process transport orders (with optional ABORT scenario)
   * API: POST /api/v1/unified-ecs/process-transport-orders
   */
  async processTransportOrders(
    transportOrderIds: number[],
    abortScenario?: AbortScenarioType
  ): Promise<EcsProcessResponse> {
    try {
      const request = {
        transportOrderIds,
        abortScenario,
      };
      
      const response = await this.client.post<any>(`${ECS_ENDPOINT}/process-transport-orders`, request);
      
      return {
        success: true,
        processId: response.processId || response.id,
        status: response.status || 'STARTED',
        message: response.message,
        data: response.data,
        abortScenario: response.abortScenario || abortScenario,
        timestamp: response.timestamp || new Date().toISOString(),
      };
    } catch (error) {
      console.error('Failed to process transport orders:', error);
      
      return {
        success: false,
        status: 'FAILED',
        message: error instanceof Error ? error.message : 'Failed to process transport orders',
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Execute Step 4: Yard crane arrives at origin point
   * API: POST /api/v1/unified-ecs/execute-step-4
   */
  async executeStep4(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(4, 'execute-step-4', request, 'Yard crane arriving at origin point');
  }

  /**
   * Execute Step 5: Spreader lands on container
   * API: POST /api/v1/unified-ecs/execute-step-5
   */
  async executeStep5(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(5, 'execute-step-5', request, 'Spreader landing on container');
  }

  /**
   * Execute Step 6: Container pickup
   * API: POST /api/v1/unified-ecs/execute-step-6
   */
  async executeStep6(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(6, 'execute-step-6', request, 'Container pickup operation');
  }

  /**
   * Execute Step 7: Moving to destination
   * API: POST /api/v1/unified-ecs/execute-step-7
   */
  async executeStep7(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(7, 'execute-step-7', request, 'Moving to destination');
  }

  /**
   * Execute Step 8: Arrived at destination
   * API: POST /api/v1/unified-ecs/execute-step-8
   */
  async executeStep8(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(8, 'execute-step-8', request, 'Arrived at destination');
  }

  /**
   * Execute Step 9: Move complete
   * API: POST /api/v1/unified-ecs/execute-step-9
   */
  async executeStep9(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(9, 'execute-step-9', request, 'Move operation complete');
  }

  /**
   * Execute Step 10: N4 polls for completion status
   * API: POST /api/v1/unified-ecs/execute-step-10
   */
  async executeStep10(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(10, 'execute-step-10', request, 'N4 polling completion status');
  }

  /**
   * Execute Step 11: Mark transport order as complete
   * API: POST /api/v1/unified-ecs/execute-step-11
   */
  async executeStep11(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(11, 'execute-step-11', request, 'Marking transport order complete');
  }

  /**
   * Execute Step 12: Raise spreader
   * API: POST /api/v1/unified-ecs/execute-step-12
   */
  async executeStep12(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(12, 'execute-step-12', request, 'Raising spreader');
  }

  /**
   * Execute Step 13: Initialize crane state
   * API: POST /api/v1/unified-ecs/execute-step-13
   */
  async executeStep13(request: EcsWorkflowRequest): Promise<EcsWorkflowResponse> {
    return this.executeWorkflowStep(13, 'execute-step-13', request, 'Initializing crane state');
  }

  /**
   * Execute complete workflow (Steps 4-13)
   */
  async executeCompleteWorkflow(
    transportOrderId: number,
    equipmentId?: string,
    containerId?: string
  ): Promise<EcsWorkflowResponse[]> {
    const request: EcsWorkflowRequest = {
      transportOrderId,
      equipmentId,
      containerId,
    };

    const results: EcsWorkflowResponse[] = [];
    
    try {
      // Update workflow status
      this.updateWorkflowStatus(transportOrderId, {
        status: 'IN_PROGRESS',
        currentStep: 4,
        equipmentId,
        containerId,
      });

      // Execute steps sequentially
      const steps = [
        () => this.executeStep4(request),
        () => this.executeStep5(request),
        () => this.executeStep6(request),
        () => this.executeStep7(request),
        () => this.executeStep8(request),
        () => this.executeStep9(request),
        () => this.executeStep10(request),
        () => this.executeStep11(request),
        () => this.executeStep12(request),
        () => this.executeStep13(request),
      ];

      for (let i = 0; i < steps.length; i++) {
        const stepNumber = i + 4;
        const result = await steps[i]();
        results.push(result);

        // Update workflow status
        if (result.success) {
          this.updateWorkflowStatus(transportOrderId, {
            currentStep: stepNumber + 1,
            stepsCompleted: [...this.getWorkflowStatus(transportOrderId)?.stepsCompleted || [], stepNumber],
          });
        } else {
          this.updateWorkflowStatus(transportOrderId, {
            status: 'FAILED',
            error: result.error,
          });
          break;
        }
      }

      // Mark as completed if all steps succeeded
      if (results.every(r => r.success)) {
        this.updateWorkflowStatus(transportOrderId, {
          status: 'COMPLETED',
          currentStep: 14, // After step 13
        });
      }

    } catch (error) {
      this.updateWorkflowStatus(transportOrderId, {
        status: 'FAILED',
        error: error instanceof Error ? error.message : 'Workflow execution failed',
      });
    }

    return results;
  }

  /**
   * Execute ABORT scenario
   */
  async executeAbortScenario(request: AbortScenarioRequest): Promise<EcsProcessResponse> {
    try {
      const response = await this.client.post<any>(`${ECS_ENDPOINT}/process-transport-orders`, {
        transportOrderIds: [request.transportOrderId],
        abortScenario: request.scenario,
        reason: request.reason,
        parameters: request.parameters,
      });

      // Update workflow status
      this.updateWorkflowStatus(request.transportOrderId, {
        status: 'ABORTED',
        error: `Aborted with scenario ${request.scenario}: ${request.reason || 'No reason provided'}`,
      });

      return {
        success: true,
        processId: response.processId || response.id,
        status: 'ABORTED',
        message: response.message || `Abort scenario ${request.scenario} executed`,
        data: response.data,
        abortScenario: request.scenario,
        timestamp: response.timestamp || new Date().toISOString(),
      };
    } catch (error) {
      console.error(`Failed to execute abort scenario ${request.scenario}:`, error);
      
      return {
        success: false,
        status: 'FAILED',
        message: error instanceof Error ? error.message : 'Failed to execute abort scenario',
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Get workflow status for a transport order
   */
  getWorkflowStatus(transportOrderId: number): WorkflowStatus | undefined {
    return this.workflowStatuses.get(transportOrderId);
  }

  /**
   * Get all workflow statuses
   */
  getAllWorkflowStatuses(): WorkflowStatus[] {
    return Array.from(this.workflowStatuses.values());
  }

  /**
   * Clear workflow status
   */
  clearWorkflowStatus(transportOrderId: number): void {
    this.workflowStatuses.delete(transportOrderId);
  }

  /**
   * Clear all workflow statuses
   */
  clearAllWorkflowStatuses(): void {
    this.workflowStatuses.clear();
  }

  /**
   * Get available abort scenarios
   */
  getAbortScenarios(): Array<{ value: AbortScenarioType; label: string; description: string }> {
    return [
      { value: 'ABORT_01', label: 'Abort 01', description: 'Emergency stop during pickup' },
      { value: 'ABORT_02', label: 'Abort 02', description: 'Equipment malfunction' },
      { value: 'ABORT_03', label: 'Abort 03', description: 'Container positioning error' },
      { value: 'ABORT_04', label: 'Abort 04', description: 'Communication timeout' },
      { value: 'ABORT_05', label: 'Abort 05', description: 'Safety system triggered' },
      { value: 'ABORT_06', label: 'Abort 06', description: 'Manual operator intervention' },
    ];
  }

  /**
   * Helper method to execute individual workflow steps
   */
  private async executeWorkflowStep(
    stepNumber: number,
    endpoint: string,
    request: EcsWorkflowRequest,
    description: string
  ): Promise<EcsWorkflowResponse> {
    try {
      const response = await this.client.post<any>(`${ECS_ENDPOINT}/${endpoint}`, request);
      
      return {
        success: true,
        step: stepNumber,
        status: response.status || 'COMPLETED',
        message: response.message || `${description} completed successfully`,
        data: response.data,
        timestamp: response.timestamp || new Date().toISOString(),
        nextStep: stepNumber + 1 > 13 ? undefined : stepNumber + 1,
      };
    } catch (error) {
      console.error(`Failed to execute step ${stepNumber}:`, error);
      
      return {
        success: false,
        step: stepNumber,
        status: 'FAILED',
        message: `${description} failed`,
        error: error instanceof Error ? error.message : `Step ${stepNumber} execution failed`,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Helper method to update workflow status
   */
  private updateWorkflowStatus(transportOrderId: number, updates: Partial<WorkflowStatus>): void {
    const current = this.workflowStatuses.get(transportOrderId) || {
      transportOrderId,
      currentStep: 4,
      status: 'PENDING',
      stepsCompleted: [],
      lastUpdate: new Date().toISOString(),
    };

    this.workflowStatuses.set(transportOrderId, {
      ...current,
      ...updates,
      transportOrderId,
      lastUpdate: new Date().toISOString(),
    });
  }
}

// Export a singleton instance
export const ecsWorkflowService = new EcsWorkflowService();

// Export the class for dependency injection if needed
export default EcsWorkflowService;