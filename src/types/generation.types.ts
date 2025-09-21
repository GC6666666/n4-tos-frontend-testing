/**
 * Order Generation System Type Definitions for N4 TOS Frontend
 * These types are used by the order generation wizard, scenarios, and batch operations
 * Critical dependency for Stream C - export all essential types for other streams
 */

import { TransportOrder, OrderFormData, OrderStatus } from './order.types';

// =============================================================================
// Generation Wizard Types
// =============================================================================

export interface GenerationWizardStep {
  key: string;
  title: string;
  description?: string;
  completed: boolean;
  disabled: boolean;
}

export interface GenerationWizardState {
  currentStep: number;
  steps: GenerationWizardStep[];
  canProceed: boolean;
  canGoBack: boolean;
}

// =============================================================================
// Generation Scenario Types
// =============================================================================

export enum GenerationScenarioType {
  BASIC = 'BASIC',
  BULK = 'BULK',
  STRESS_TEST = 'STRESS_TEST',
  EQUIPMENT_SPECIFIC = 'EQUIPMENT_SPECIFIC',
  TIME_BASED = 'TIME_BASED',
  CUSTOM = 'CUSTOM'
}

export enum GenerationPattern {
  SEQUENTIAL = 'SEQUENTIAL',
  RANDOM = 'RANDOM',
  WEIGHTED = 'WEIGHTED',
  TIME_DISTRIBUTED = 'TIME_DISTRIBUTED'
}

export interface GenerationScenario {
  id: string;
  name: string;
  description: string;
  type: GenerationScenarioType;
  pattern: GenerationPattern;
  isBuiltIn: boolean;
  isActive: boolean;
  orderCount: number;
  config: GenerationConfig;
  created: Date;
  updated: Date;
  tags: string[];
}

// =============================================================================
// Generation Configuration Types
// =============================================================================

export interface GenerationConfig {
  // Basic generation parameters
  orderCount: number;
  batchSize?: number;
  delayBetweenBatches?: number; // milliseconds
  
  // Order characteristics
  statusDistribution: StatusDistribution;
  equipmentDistribution: EquipmentDistribution;
  locationDistribution: LocationDistribution;
  priorityDistribution: PriorityDistribution;
  
  // Timing parameters
  timeRange?: TimeRangeConfig;
  
  // Advanced options
  generateDuplicates?: boolean;
  customPrefix?: string;
  validation?: ValidationConfig;
}

export interface StatusDistribution {
  [OrderStatus.ENTERED]: number;
  [OrderStatus.WORKING]: number;
  [OrderStatus.COMPLETE]: number;
  [OrderStatus.CANCELLED]: number;
  [OrderStatus.SUSPENDED]: number;
  [OrderStatus.FAILED]: number;
}

export interface EquipmentDistribution {
  equipmentIds: string[];
  distribution: 'EVEN' | 'WEIGHTED' | 'RANDOM';
  weights?: Record<string, number>;
}

export interface LocationDistribution {
  yardIds: string[];
  blockIds: string[];
  bayRange: [number, number];
  cellRange: [number, number];
  tierRange: [number, number];
  distribution: 'EVEN' | 'CLUSTERED' | 'RANDOM';
}

export interface PriorityDistribution {
  min: number;
  max: number;
  distribution: 'UNIFORM' | 'NORMAL' | 'WEIGHTED';
  weights?: Record<number, number>;
}

export interface TimeRangeConfig {
  startTime: Date;
  endTime: Date;
  pattern: 'UNIFORM' | 'PEAK_HOURS' | 'CUSTOM';
  customPattern?: HourlyDistribution[];
}

export interface HourlyDistribution {
  hour: number;
  weight: number;
}

export interface ValidationConfig {
  enforceUniqueOrderNumbers: boolean;
  validateLocationAvailability: boolean;
  validateEquipmentCapacity: boolean;
  skipInvalidOrders: boolean;
}

// =============================================================================
// Generation Template Types
// =============================================================================

export interface GenerationTemplate {
  id: string;
  name: string;
  description: string;
  scenario: GenerationScenario;
  isShared: boolean;
  createdBy: string;
  created: Date;
  updated: Date;
  version: number;
  tags: string[];
}

export interface TemplateCreateRequest {
  name: string;
  description: string;
  scenario: Omit<GenerationScenario, 'id' | 'created' | 'updated'>;
  tags?: string[];
}

export interface TemplateUpdateRequest {
  templateId: string;
  updates: Partial<TemplateCreateRequest>;
}

// =============================================================================
// Batch Generation Types
// =============================================================================

export enum GenerationJobStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  PAUSED = 'PAUSED'
}

export interface GenerationJob {
  id: string;
  name: string;
  scenarioId: string;
  status: GenerationJobStatus;
  totalOrders: number;
  completedOrders: number;
  failedOrders: number;
  startTime?: Date;
  endTime?: Date;
  estimatedDuration?: number; // milliseconds
  errorMessage?: string;
  progress: GenerationProgress;
  results?: GenerationResults;
}

export interface GenerationProgress {
  phase: GenerationPhase;
  percentage: number;
  currentBatch: number;
  totalBatches: number;
  ordersInCurrentBatch: number;
  estimatedTimeRemaining?: number; // milliseconds
  message?: string;
}

export enum GenerationPhase {
  INITIALIZING = 'INITIALIZING',
  VALIDATING = 'VALIDATING',
  GENERATING = 'GENERATING',
  PERSISTING = 'PERSISTING',
  FINALIZING = 'FINALIZING'
}

export interface GenerationResults {
  totalRequested: number;
  totalGenerated: number;
  totalFailed: number;
  orders: GeneratedOrder[];
  errors: GenerationError[];
  statistics: GenerationStatistics;
  duration: number; // milliseconds
}

export interface GeneratedOrder {
  order: TransportOrder;
  batchNumber: number;
  generatedAt: Date;
  status: 'SUCCESS' | 'FAILED';
  errorMessage?: string;
}

export interface GenerationError {
  batchNumber: number;
  orderIndex: number;
  errorType: string;
  errorMessage: string;
  timestamp: Date;
}

export interface GenerationStatistics {
  averageGenerationTime: number; // milliseconds per order
  batchStatistics: BatchStatistics[];
  statusBreakdown: Record<OrderStatus, number>;
  equipmentBreakdown: Record<string, number>;
  locationBreakdown: LocationBreakdown;
}

export interface BatchStatistics {
  batchNumber: number;
  orderCount: number;
  successCount: number;
  failureCount: number;
  duration: number; // milliseconds
  startTime: Date;
  endTime: Date;
}

export interface LocationBreakdown {
  yardBreakdown: Record<string, number>;
  blockBreakdown: Record<string, number>;
  bayBreakdown: Record<number, number>;
}

// =============================================================================
// API Request/Response Types
// =============================================================================

export interface GenerationRequest {
  scenario: GenerationScenario;
  config: GenerationConfig;
  dryRun?: boolean;
}

export interface GenerationResponse {
  success: boolean;
  jobId?: string;
  message?: string;
  errors?: string[];
  preview?: PreviewResults;
}

export interface PreviewResults {
  sampleOrders: OrderFormData[];
  estimatedDuration: number;
  warnings: string[];
}

export interface JobControlRequest {
  jobId: string;
  action: 'START' | 'PAUSE' | 'RESUME' | 'CANCEL';
}

export interface JobStatusResponse {
  job: GenerationJob;
  timestamp: Date;
}

// =============================================================================
// History and Analytics Types
// =============================================================================

export interface GenerationHistoryEntry {
  id: string;
  jobId: string;
  scenarioName: string;
  status: GenerationJobStatus;
  orderCount: number;
  duration?: number;
  startTime: Date;
  endTime?: Date;
  createdBy: string;
  errors?: number;
}

export interface GenerationHistoryFilter {
  status?: GenerationJobStatus[];
  dateFrom?: Date;
  dateTo?: Date;
  scenarioType?: GenerationScenarioType[];
  createdBy?: string;
  hasErrors?: boolean;
  page?: number;
  pageSize?: number;
}

export interface GenerationAnalytics {
  totalJobs: number;
  totalOrdersGenerated: number;
  averageJobDuration: number;
  successRate: number;
  jobsByStatus: Record<GenerationJobStatus, number>;
  jobsByScenarioType: Record<GenerationScenarioType, number>;
  ordersGeneratedOverTime: TimeSeriesData[];
  performanceMetrics: PerformanceMetrics;
}

export interface TimeSeriesData {
  timestamp: Date;
  value: number;
  label?: string;
}

export interface PerformanceMetrics {
  averageOrdersPerSecond: number;
  peakOrdersPerSecond: number;
  averageBatchDuration: number;
  errorRate: number;
  resourceUtilization: number;
}

// =============================================================================
// Form and UI Types
// =============================================================================

export interface GenerationFormData {
  scenarioId?: string;
  customScenario?: Partial<GenerationScenario>;
  config: Partial<GenerationConfig>;
  templateId?: string;
  jobName?: string;
  dryRun: boolean;
}

export interface GenerationFormErrors {
  scenarioId?: string;
  orderCount?: string;
  batchSize?: string;
  equipmentIds?: string;
  locationDistribution?: string;
  timeRange?: string;
  jobName?: string;
  general?: string;
}

export interface ScenarioFormData {
  name: string;
  description: string;
  type: GenerationScenarioType;
  pattern: GenerationPattern;
  config: GenerationConfig;
  tags: string[];
}

export interface ScenarioFormErrors {
  name?: string;
  description?: string;
  type?: string;
  pattern?: string;
  orderCount?: string;
  config?: string;
  tags?: string;
}

// =============================================================================
// Component Props Types
// =============================================================================

export interface OrderGenerationWizardProps {
  onComplete?: (job: GenerationJob) => void;
  onCancel?: () => void;
  initialData?: Partial<GenerationFormData>;
  mode?: 'create' | 'edit';
}

export interface GenerationScenariosProps {
  scenarios: GenerationScenario[];
  selectedScenario?: GenerationScenario;
  onScenarioSelect: (scenario: GenerationScenario) => void;
  onScenarioCreate: (scenario: ScenarioFormData) => void;
  onScenarioEdit: (scenarioId: string, updates: Partial<ScenarioFormData>) => void;
  onScenarioDelete: (scenarioId: string) => void;
  loading?: boolean;
}

export interface ScenarioConfigProps {
  scenario: GenerationScenario;
  config: Partial<GenerationConfig>;
  onConfigChange: (config: Partial<GenerationConfig>) => void;
  errors?: GenerationFormErrors;
  disabled?: boolean;
}

// =============================================================================
// Utility Types
// =============================================================================

export type GenerationEventType = 
  | 'JOB_STARTED'
  | 'JOB_PROGRESS'
  | 'JOB_COMPLETED'
  | 'JOB_FAILED'
  | 'JOB_CANCELLED'
  | 'BATCH_COMPLETED'
  | 'ERROR_OCCURRED';

export interface GenerationEvent {
  type: GenerationEventType;
  jobId: string;
  timestamp: Date;
  data?: any;
  message?: string;
}

export interface GenerationConstants {
  MAX_ORDER_COUNT: number;
  MAX_BATCH_SIZE: number;
  MIN_BATCH_DELAY: number;
  MAX_BATCH_DELAY: number;
  SUPPORTED_PATTERNS: GenerationPattern[];
  DEFAULT_CONFIG: GenerationConfig;
}

// =============================================================================
// Export all types for other streams
// =============================================================================

export * from './order.types';