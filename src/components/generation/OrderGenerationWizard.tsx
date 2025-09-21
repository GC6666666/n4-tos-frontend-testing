/**
 * OrderGenerationWizard Component for N4 TOS Frontend
 * Multi-step wizard for order generation with scenario management and batch operations
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Steps,
  Card,
  Button,
  Row,
  Col,
  Typography,
  Alert,
  Space,
  Progress,
  Spin,
  Modal,
  message,
  Divider,
  Tag,
  Tooltip
} from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  FileTextOutlined,
  SettingOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';

import {
  GenerationWizardStep,
  GenerationWizardState,
  GenerationFormData,
  GenerationFormErrors,
  GenerationJob,
  GenerationJobStatus,
  GenerationScenario,
  GenerationConfig,
  GenerationRequest,
  GenerationResponse,
  OrderGenerationWizardProps,
  GenerationPhase
} from '../../types/generation.types';

import { GenerationScenarios } from './GenerationScenarios';
import { ScenarioConfig } from './ScenarioConfig';

const { Title, Text, Paragraph } = Typography;
const { Step } = Steps;

export const OrderGenerationWizard: React.FC<OrderGenerationWizardProps> = ({
  onComplete,
  onCancel,
  initialData,
  mode = 'create'
}) => {
  // =============================================================================
  // State Management
  // =============================================================================
  
  const [wizardState, setWizardState] = useState<GenerationWizardState>(() => ({
    currentStep: 0,
    steps: [
      { key: 'scenario', title: 'Choose Scenario', description: 'Select or create generation scenario', completed: false, disabled: false },
      { key: 'config', title: 'Configure Parameters', description: 'Set generation parameters', completed: false, disabled: true },
      { key: 'review', title: 'Review & Preview', description: 'Review settings and preview', completed: false, disabled: true },
      { key: 'generate', title: 'Generate Orders', description: 'Execute order generation', completed: false, disabled: true }
    ],
    canProceed: false,
    canGoBack: false
  }));

  const [formData, setFormData] = useState<GenerationFormData>(() => ({
    scenarioId: initialData?.scenarioId,
    customScenario: initialData?.customScenario,
    config: initialData?.config || {},
    templateId: initialData?.templateId,
    jobName: initialData?.jobName || `Order Generation ${new Date().toISOString().slice(0, 19)}`,
    dryRun: initialData?.dryRun ?? true
  }));

  const [formErrors, setFormErrors] = useState<GenerationFormErrors>({});
  const [loading, setLoading] = useState(false);
  const [scenarios, setScenarios] = useState<GenerationScenario[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<GenerationScenario | null>(null);
  const [currentJob, setCurrentJob] = useState<GenerationJob | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);

  // =============================================================================
  // Wizard Step Definitions
  // =============================================================================

  const stepComponents = useMemo(() => ({
    scenario: (
      <GenerationScenarios
        scenarios={scenarios}
        selectedScenario={selectedScenario}
        onScenarioSelect={handleScenarioSelect}
        onScenarioCreate={handleScenarioCreate}
        onScenarioEdit={handleScenarioEdit}
        onScenarioDelete={handleScenarioDelete}
        loading={loading}
      />
    ),
    config: selectedScenario && (
      <ScenarioConfig
        scenario={selectedScenario}
        config={formData.config}
        onConfigChange={handleConfigChange}
        errors={formErrors}
        disabled={loading}
      />
    ),
    review: (
      <ReviewStep
        scenario={selectedScenario}
        config={formData.config}
        jobName={formData.jobName || ''}
        dryRun={formData.dryRun}
        previewData={previewData}
        onPreview={handlePreview}
        onJobNameChange={handleJobNameChange}
        onDryRunChange={handleDryRunChange}
        loading={loading}
      />
    ),
    generate: (
      <GenerationStep
        job={currentJob}
        onStart={handleStartGeneration}
        onPause={handlePauseGeneration}
        onResume={handleResumeGeneration}
        onCancel={handleCancelGeneration}
        loading={loading}
      />
    )
  }), [scenarios, selectedScenario, formData, formErrors, loading, currentJob, previewData]);

  // =============================================================================
  // Effect Hooks
  // =============================================================================

  useEffect(() => {
    loadScenarios();
  }, []);

  useEffect(() => {
    updateWizardState();
  }, [wizardState.currentStep, selectedScenario, formData]);

  // =============================================================================
  // Handlers
  // =============================================================================

  const loadScenarios = useCallback(async () => {
    setLoading(true);
    try {
      // TODO: Replace with actual API call
      const mockScenarios: GenerationScenario[] = [
        {
          id: '1',
          name: 'Basic Order Generation',
          description: 'Generate a small number of basic transport orders for testing',
          type: 'BASIC' as any,
          pattern: 'SEQUENTIAL' as any,
          isBuiltIn: true,
          isActive: true,
          orderCount: 10,
          config: {
            orderCount: 10,
            statusDistribution: {
              ENTERED: 0.6,
              WORKING: 0.3,
              COMPLETE: 0.1,
              CANCELLED: 0,
              SUSPENDED: 0,
              FAILED: 0
            },
            equipmentDistribution: {
              equipmentIds: ['RMG-A01', 'RMG-A02'],
              distribution: 'EVEN'
            },
            locationDistribution: {
              yardIds: ['YARD-01'],
              blockIds: ['BLOCK-A'],
              bayRange: [1, 10],
              cellRange: [1, 6],
              tierRange: [1, 4],
              distribution: 'RANDOM'
            },
            priorityDistribution: {
              min: 1,
              max: 5,
              distribution: 'UNIFORM'
            }
          },
          created: new Date(),
          updated: new Date(),
          tags: ['basic', 'testing']
        },
        {
          id: '2',
          name: 'Bulk Generation',
          description: 'Generate large number of orders for stress testing',
          type: 'BULK' as any,
          pattern: 'RANDOM' as any,
          isBuiltIn: true,
          isActive: true,
          orderCount: 1000,
          config: {
            orderCount: 1000,
            batchSize: 50,
            statusDistribution: {
              ENTERED: 0.5,
              WORKING: 0.3,
              COMPLETE: 0.15,
              CANCELLED: 0.03,
              SUSPENDED: 0.02,
              FAILED: 0
            },
            equipmentDistribution: {
              equipmentIds: ['RMG-A01', 'RMG-A02', 'RMG-B01', 'RMG-B02'],
              distribution: 'WEIGHTED',
              weights: { 'RMG-A01': 0.4, 'RMG-A02': 0.3, 'RMG-B01': 0.2, 'RMG-B02': 0.1 }
            },
            locationDistribution: {
              yardIds: ['YARD-01', 'YARD-02'],
              blockIds: ['BLOCK-A', 'BLOCK-B', 'BLOCK-C'],
              bayRange: [1, 20],
              cellRange: [1, 6],
              tierRange: [1, 4],
              distribution: 'CLUSTERED'
            },
            priorityDistribution: {
              min: 1,
              max: 10,
              distribution: 'NORMAL'
            }
          },
          created: new Date(),
          updated: new Date(),
          tags: ['bulk', 'stress-test', 'performance']
        }
      ];
      setScenarios(mockScenarios);
    } catch (error) {
      message.error('Failed to load scenarios');
      console.error('Error loading scenarios:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleScenarioSelect = useCallback((scenario: GenerationScenario) => {
    setSelectedScenario(scenario);
    setFormData(prev => ({
      ...prev,
      scenarioId: scenario.id,
      config: { ...scenario.config }
    }));
    setFormErrors({});
  }, []);

  const handleScenarioCreate = useCallback(async (scenarioData: any) => {
    setLoading(true);
    try {
      // TODO: Replace with actual API call
      const newScenario: GenerationScenario = {
        id: `custom-${Date.now()}`,
        name: scenarioData.name,
        description: scenarioData.description,
        type: scenarioData.type,
        pattern: scenarioData.pattern,
        isBuiltIn: false,
        isActive: true,
        orderCount: scenarioData.config.orderCount,
        config: scenarioData.config,
        created: new Date(),
        updated: new Date(),
        tags: scenarioData.tags || []
      };
      
      setScenarios(prev => [...prev, newScenario]);
      setSelectedScenario(newScenario);
      setFormData(prev => ({
        ...prev,
        scenarioId: newScenario.id,
        config: { ...newScenario.config }
      }));
      message.success('Scenario created successfully');
    } catch (error) {
      message.error('Failed to create scenario');
      console.error('Error creating scenario:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleScenarioEdit = useCallback(async (scenarioId: string, updates: any) => {
    setLoading(true);
    try {
      // TODO: Replace with actual API call
      setScenarios(prev => prev.map(s => 
        s.id === scenarioId 
          ? { ...s, ...updates, updated: new Date() }
          : s
      ));
      
      if (selectedScenario?.id === scenarioId) {
        setSelectedScenario(prev => prev ? { ...prev, ...updates, updated: new Date() } : null);
      }
      
      message.success('Scenario updated successfully');
    } catch (error) {
      message.error('Failed to update scenario');
      console.error('Error updating scenario:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedScenario]);

  const handleScenarioDelete = useCallback(async (scenarioId: string) => {
    try {
      // TODO: Replace with actual API call
      setScenarios(prev => prev.filter(s => s.id !== scenarioId));
      
      if (selectedScenario?.id === scenarioId) {
        setSelectedScenario(null);
        setFormData(prev => ({ ...prev, scenarioId: undefined, config: {} }));
      }
      
      message.success('Scenario deleted successfully');
    } catch (error) {
      message.error('Failed to delete scenario');
      console.error('Error deleting scenario:', error);
    }
  }, [selectedScenario]);

  const handleConfigChange = useCallback((config: Partial<GenerationConfig>) => {
    setFormData(prev => ({
      ...prev,
      config: { ...prev.config, ...config }
    }));
    setFormErrors(prev => ({ ...prev, config: undefined }));
  }, []);

  const handleJobNameChange = useCallback((jobName: string) => {
    setFormData(prev => ({ ...prev, jobName }));
    setFormErrors(prev => ({ ...prev, jobName: undefined }));
  }, []);

  const handleDryRunChange = useCallback((dryRun: boolean) => {
    setFormData(prev => ({ ...prev, dryRun }));
  }, []);

  const handlePreview = useCallback(async () => {
    if (!selectedScenario) return;
    
    setLoading(true);
    try {
      // TODO: Replace with actual API call
      const mockPreviewData = {
        sampleOrders: [
          { toNbr: 'TO-2025-001', equipmentId: 'RMG-A01', yardId: 'YARD-01' },
          { toNbr: 'TO-2025-002', equipmentId: 'RMG-A02', yardId: 'YARD-01' },
          { toNbr: 'TO-2025-003', equipmentId: 'RMG-A01', yardId: 'YARD-02' }
        ],
        estimatedDuration: 30000,
        warnings: []
      };
      
      setPreviewData(mockPreviewData);
      message.success('Preview generated successfully');
    } catch (error) {
      message.error('Failed to generate preview');
      console.error('Error generating preview:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedScenario, formData.config]);

  const handleStartGeneration = useCallback(async () => {
    if (!selectedScenario) return;
    
    setLoading(true);
    try {
      // TODO: Replace with actual API call
      const mockJob: GenerationJob = {
        id: `job-${Date.now()}`,
        name: formData.jobName || 'Order Generation Job',
        scenarioId: selectedScenario.id,
        status: GenerationJobStatus.RUNNING,
        totalOrders: formData.config.orderCount || selectedScenario.orderCount,
        completedOrders: 0,
        failedOrders: 0,
        startTime: new Date(),
        progress: {
          phase: GenerationPhase.INITIALIZING,
          percentage: 0,
          currentBatch: 0,
          totalBatches: Math.ceil((formData.config.orderCount || selectedScenario.orderCount) / (formData.config.batchSize || 50)),
          ordersInCurrentBatch: 0,
          message: 'Initializing generation process...'
        }
      };
      
      setCurrentJob(mockJob);
      message.success('Generation started successfully');
      
      // Simulate progress updates
      simulateJobProgress(mockJob);
      
    } catch (error) {
      message.error('Failed to start generation');
      console.error('Error starting generation:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedScenario, formData]);

  const simulateJobProgress = useCallback((job: GenerationJob) => {
    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += Math.random() * 10;
      
      if (currentProgress >= 100) {
        currentProgress = 100;
        setCurrentJob(prev => prev ? {
          ...prev,
          status: GenerationJobStatus.COMPLETED,
          completedOrders: prev.totalOrders,
          endTime: new Date(),
          progress: {
            ...prev.progress,
            phase: GenerationPhase.FINALIZING,
            percentage: 100,
            message: 'Generation completed successfully'
          }
        } : null);
        clearInterval(interval);
        
        setTimeout(() => {
          onComplete?.(job);
        }, 1000);
      } else {
        setCurrentJob(prev => prev ? {
          ...prev,
          completedOrders: Math.floor((currentProgress / 100) * prev.totalOrders),
          progress: {
            ...prev.progress,
            phase: currentProgress < 90 ? GenerationPhase.GENERATING : GenerationPhase.PERSISTING,
            percentage: currentProgress,
            currentBatch: Math.floor((currentProgress / 100) * prev.progress.totalBatches),
            message: currentProgress < 90 ? 'Generating orders...' : 'Persisting orders to database...'
          }
        } : null);
      }
    }, 500);
  }, [onComplete]);

  const handlePauseGeneration = useCallback(async () => {
    if (!currentJob) return;
    
    try {
      // TODO: Replace with actual API call
      setCurrentJob(prev => prev ? { ...prev, status: GenerationJobStatus.PAUSED } : null);
      message.info('Generation paused');
    } catch (error) {
      message.error('Failed to pause generation');
      console.error('Error pausing generation:', error);
    }
  }, [currentJob]);

  const handleResumeGeneration = useCallback(async () => {
    if (!currentJob) return;
    
    try {
      // TODO: Replace with actual API call
      setCurrentJob(prev => prev ? { ...prev, status: GenerationJobStatus.RUNNING } : null);
      message.info('Generation resumed');
    } catch (error) {
      message.error('Failed to resume generation');
      console.error('Error resuming generation:', error);
    }
  }, [currentJob]);

  const handleCancelGeneration = useCallback(async () => {
    if (!currentJob) return;
    
    Modal.confirm({
      title: 'Cancel Generation',
      content: 'Are you sure you want to cancel the generation? This action cannot be undone.',
      okText: 'Cancel Generation',
      okType: 'danger',
      onOk: async () => {
        try {
          // TODO: Replace with actual API call
          setCurrentJob(prev => prev ? { 
            ...prev, 
            status: GenerationJobStatus.CANCELLED,
            endTime: new Date()
          } : null);
          message.warning('Generation cancelled');
        } catch (error) {
          message.error('Failed to cancel generation');
          console.error('Error cancelling generation:', error);
        }
      }
    });
  }, [currentJob]);

  const updateWizardState = useCallback(() => {
    setWizardState(prev => {
      const newSteps = [...prev.steps];
      
      // Update step completion and disabled state
      newSteps[0].completed = !!selectedScenario;
      newSteps[1].disabled = !selectedScenario;
      newSteps[1].completed = !!selectedScenario && !!formData.config.orderCount;
      newSteps[2].disabled = !newSteps[1].completed;
      newSteps[2].completed = !!previewData;
      newSteps[3].disabled = !newSteps[2].completed;
      newSteps[3].completed = currentJob?.status === GenerationJobStatus.COMPLETED;

      const canProceed = prev.currentStep < newSteps.length - 1 && 
                        !newSteps[prev.currentStep + 1].disabled;
      const canGoBack = prev.currentStep > 0;

      return {
        ...prev,
        steps: newSteps,
        canProceed,
        canGoBack
      };
    });
  }, [selectedScenario, formData.config, previewData, currentJob]);

  const handleNext = useCallback(() => {
    setWizardState(prev => ({
      ...prev,
      currentStep: Math.min(prev.currentStep + 1, prev.steps.length - 1)
    }));
  }, []);

  const handlePrevious = useCallback(() => {
    setWizardState(prev => ({
      ...prev,
      currentStep: Math.max(prev.currentStep - 1, 0)
    }));
  }, []);

  const handleStepClick = useCallback((step: number) => {
    if (!wizardState.steps[step].disabled) {
      setWizardState(prev => ({ ...prev, currentStep: step }));
    }
  }, [wizardState.steps]);

  // =============================================================================
  // Render
  // =============================================================================

  const currentStepKey = wizardState.steps[wizardState.currentStep]?.key;
  const currentStepComponent = stepComponents[currentStepKey as keyof typeof stepComponents];

  return (
    <div className="order-generation-wizard">
      <Card>
        <div style={{ marginBottom: 24 }}>
          <Title level={3}>
            <ThunderboltOutlined style={{ marginRight: 8 }} />
            Order Generation Wizard
          </Title>
          <Paragraph>
            Create multiple transport orders using predefined scenarios or custom configurations.
            This wizard will guide you through the process step by step.
          </Paragraph>
        </div>

        <Steps
          current={wizardState.currentStep}
          onChange={handleStepClick}
          style={{ marginBottom: 32 }}
        >
          {wizardState.steps.map((step, index) => (
            <Step
              key={step.key}
              title={step.title}
              description={step.description}
              disabled={step.disabled}
              status={
                step.completed ? 'finish' : 
                index === wizardState.currentStep ? 'process' : 
                step.disabled ? 'wait' : 'wait'
              }
              icon={
                step.completed ? <CheckCircleOutlined /> :
                index === wizardState.currentStep && loading ? <Spin size="small" /> :
                undefined
              }
            />
          ))}
        </Steps>

        <div style={{ minHeight: 400 }}>
          {currentStepComponent}
        </div>

        <Divider />

        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Button 
                onClick={handlePrevious}
                disabled={!wizardState.canGoBack || loading}
              >
                Previous
              </Button>
              <Button 
                type="primary"
                onClick={handleNext}
                disabled={!wizardState.canProceed || loading}
                loading={loading}
              >
                Next
              </Button>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button onClick={onCancel}>
                Cancel
              </Button>
              {currentJob?.status === GenerationJobStatus.COMPLETED && (
                <Button 
                  type="primary" 
                  icon={<CheckCircleOutlined />}
                  onClick={() => onComplete?.(currentJob)}
                >
                  Complete
                </Button>
              )}
            </Space>
          </Col>
        </Row>
      </Card>
    </div>
  );
};

// =============================================================================
// Sub-components
// =============================================================================

interface ReviewStepProps {
  scenario: GenerationScenario | null;
  config: Partial<GenerationConfig>;
  jobName: string;
  dryRun: boolean;
  previewData: any;
  onPreview: () => void;
  onJobNameChange: (name: string) => void;
  onDryRunChange: (dryRun: boolean) => void;
  loading: boolean;
}

const ReviewStep: React.FC<ReviewStepProps> = ({
  scenario,
  config,
  jobName,
  dryRun,
  previewData,
  onPreview,
  onJobNameChange,
  onDryRunChange,
  loading
}) => {
  if (!scenario) {
    return (
      <Alert
        type="warning"
        message="No scenario selected"
        description="Please go back and select a scenario first."
      />
    );
  }

  return (
    <div>
      <Title level={4}>Review Generation Settings</Title>
      
      <Row gutter={[16, 16]}>
        <Col span={12}>
          <Card title="Scenario Details" size="small">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Text strong>Name: </Text>
                <Text>{scenario.name}</Text>
              </div>
              <div>
                <Text strong>Type: </Text>
                <Tag color="blue">{scenario.type}</Tag>
              </div>
              <div>
                <Text strong>Pattern: </Text>
                <Tag color="green">{scenario.pattern}</Tag>
              </div>
              <div>
                <Text strong>Order Count: </Text>
                <Text>{config.orderCount || scenario.orderCount}</Text>
              </div>
              {config.batchSize && (
                <div>
                  <Text strong>Batch Size: </Text>
                  <Text>{config.batchSize}</Text>
                </div>
              )}
            </Space>
          </Card>
        </Col>
        
        <Col span={12}>
          <Card title="Job Configuration" size="small">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Text strong>Job Name: </Text>
                <Text>{jobName}</Text>
              </div>
              <div>
                <Text strong>Dry Run: </Text>
                <Tag color={dryRun ? 'orange' : 'red'}>
                  {dryRun ? 'Yes' : 'No'}
                </Tag>
              </div>
              <div>
                <Text strong>Equipment: </Text>
                <Text>{config.equipmentDistribution?.equipmentIds?.join(', ') || 'Default'}</Text>
              </div>
            </Space>
          </Card>
        </Col>
      </Row>

      <div style={{ marginTop: 24 }}>
        <Button 
          type="primary" 
          icon={<FileTextOutlined />}
          onClick={onPreview}
          loading={loading}
          style={{ marginBottom: 16 }}
        >
          Generate Preview
        </Button>

        {previewData && (
          <Card title="Preview Results" size="small">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Text strong>Sample Orders:</Text>
                <ul>
                  {previewData.sampleOrders.map((order: any, index: number) => (
                    <li key={index}>
                      {order.toNbr} - {order.equipmentId} - {order.yardId}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <Text strong>Estimated Duration: </Text>
                <Text>{Math.round(previewData.estimatedDuration / 1000)}s</Text>
              </div>
              {previewData.warnings.length > 0 && (
                <Alert
                  type="warning"
                  message="Warnings"
                  description={
                    <ul>
                      {previewData.warnings.map((warning: string, index: number) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  }
                />
              )}
            </Space>
          </Card>
        )}
      </div>
    </div>
  );
};

interface GenerationStepProps {
  job: GenerationJob | null;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  loading: boolean;
}

const GenerationStep: React.FC<GenerationStepProps> = ({
  job,
  onStart,
  onPause,
  onResume,
  onCancel,
  loading
}) => {
  if (!job) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Title level={4}>Ready to Generate Orders</Title>
        <Paragraph>
          All settings have been configured. Click the button below to start generating orders.
        </Paragraph>
        <Button 
          type="primary" 
          size="large"
          icon={<PlayCircleOutlined />}
          onClick={onStart}
          loading={loading}
        >
          Start Generation
        </Button>
      </div>
    );
  }

  const getStatusColor = (status: GenerationJobStatus) => {
    switch (status) {
      case GenerationJobStatus.RUNNING: return 'blue';
      case GenerationJobStatus.COMPLETED: return 'green';
      case GenerationJobStatus.FAILED: return 'red';
      case GenerationJobStatus.CANCELLED: return 'red';
      case GenerationJobStatus.PAUSED: return 'orange';
      default: return 'default';
    }
  };

  const getProgressStatus = (status: GenerationJobStatus) => {
    switch (status) {
      case GenerationJobStatus.COMPLETED: return 'success';
      case GenerationJobStatus.FAILED: return 'exception';
      default: return 'active';
    }
  };

  return (
    <div>
      <Title level={4}>Order Generation in Progress</Title>
      
      <Card>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Row justify="space-between" align="middle">
            <Col>
              <Title level={5}>{job.name}</Title>
            </Col>
            <Col>
              <Tag color={getStatusColor(job.status)}>{job.status}</Tag>
            </Col>
          </Row>

          <Progress
            percent={Math.round(job.progress.percentage)}
            status={getProgressStatus(job.status)}
            strokeColor={{
              '0%': '#108ee9',
              '100%': '#87d068',
            }}
          />

          <Row gutter={[16, 8]}>
            <Col span={8}>
              <Text strong>Progress: </Text>
              <Text>{Math.round(job.progress.percentage)}%</Text>
            </Col>
            <Col span={8}>
              <Text strong>Completed: </Text>
              <Text>{job.completedOrders} / {job.totalOrders}</Text>
            </Col>
            <Col span={8}>
              <Text strong>Failed: </Text>
              <Text>{job.failedOrders}</Text>
            </Col>
          </Row>

          <Row gutter={[16, 8]}>
            <Col span={12}>
              <Text strong>Current Phase: </Text>
              <Tag color="processing">{job.progress.phase}</Tag>
            </Col>
            <Col span={12}>
              <Text strong>Batch: </Text>
              <Text>{job.progress.currentBatch} / {job.progress.totalBatches}</Text>
            </Col>
          </Row>

          {job.progress.message && (
            <Alert
              type="info"
              message={job.progress.message}
              showIcon
            />
          )}

          <Row justify="center">
            <Space>
              {job.status === GenerationJobStatus.RUNNING && (
                <>
                  <Button 
                    icon={<PauseCircleOutlined />}
                    onClick={onPause}
                  >
                    Pause
                  </Button>
                  <Button 
                    danger
                    icon={<StopOutlined />}
                    onClick={onCancel}
                  >
                    Cancel
                  </Button>
                </>
              )}
              
              {job.status === GenerationJobStatus.PAUSED && (
                <>
                  <Button 
                    type="primary"
                    icon={<PlayCircleOutlined />}
                    onClick={onResume}
                  >
                    Resume
                  </Button>
                  <Button 
                    danger
                    icon={<StopOutlined />}
                    onClick={onCancel}
                  >
                    Cancel
                  </Button>
                </>
              )}

              {(job.status === GenerationJobStatus.COMPLETED || 
                job.status === GenerationJobStatus.FAILED ||
                job.status === GenerationJobStatus.CANCELLED) && (
                <Button 
                  icon={<ReloadOutlined />}
                  onClick={onStart}
                >
                  Start New Generation
                </Button>
              )}
            </Space>
          </Row>
        </Space>
      </Card>
    </div>
  );
};

export default OrderGenerationWizard;