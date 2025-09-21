/**
 * OrderGeneration Page for N4 TOS Frontend
 * Main page for order generation system with wizard interface
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Button,
  Space,
  Breadcrumb,
  Alert,
  Statistic,
  Tag,
  message,
  Modal,
  List,
  Avatar,
  Tooltip,
  Divider
} from 'antd';
import {
  ThunderboltOutlined,
  PlusOutlined,
  HistoryOutlined,
  BarChartOutlined,
  SettingOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  HomeOutlined,
  TeamOutlined
} from '@ant-design/icons';

import { OrderGenerationWizard } from '../../components/generation/OrderGenerationWizard';
import {
  GenerationJob,
  GenerationJobStatus,
  GenerationHistoryEntry,
  GenerationAnalytics,
  GenerationFormData
} from '../../types/generation.types';

const { Title, Text, Paragraph } = Typography;

export const OrderGeneration: React.FC = () => {
  // =============================================================================
  // State Management
  // =============================================================================
  
  const [showWizard, setShowWizard] = useState(false);
  const [currentJob, setCurrentJob] = useState<GenerationJob | null>(null);
  const [recentJobs, setRecentJobs] = useState<GenerationHistoryEntry[]>([]);
  const [analytics, setAnalytics] = useState<GenerationAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  // =============================================================================
  // Effect Hooks
  // =============================================================================

  useEffect(() => {
    loadDashboardData();
  }, []);

  // =============================================================================
  // Handlers
  // =============================================================================

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      // TODO: Replace with actual API calls
      
      // Mock recent jobs data
      const mockRecentJobs: GenerationHistoryEntry[] = [
        {
          id: '1',
          jobId: 'job-001',
          scenarioName: 'Basic Order Generation',
          status: GenerationJobStatus.COMPLETED,
          orderCount: 50,
          duration: 30000,
          startTime: new Date(Date.now() - 86400000), // 1 day ago
          endTime: new Date(Date.now() - 86370000),
          createdBy: 'admin',
          errors: 0
        },
        {
          id: '2',
          jobId: 'job-002',
          scenarioName: 'Bulk Generation Test',
          status: GenerationJobStatus.COMPLETED,
          orderCount: 1000,
          duration: 120000,
          startTime: new Date(Date.now() - 172800000), // 2 days ago
          endTime: new Date(Date.now() - 172680000),
          createdBy: 'admin',
          errors: 3
        },
        {
          id: '3',
          jobId: 'job-003',
          scenarioName: 'Equipment Specific Test',
          status: GenerationJobStatus.FAILED,
          orderCount: 100,
          startTime: new Date(Date.now() - 259200000), // 3 days ago
          createdBy: 'admin',
          errors: 15
        }
      ];

      // Mock analytics data
      const mockAnalytics: GenerationAnalytics = {
        totalJobs: 25,
        totalOrdersGenerated: 15750,
        averageJobDuration: 45000,
        successRate: 0.92,
        jobsByStatus: {
          [GenerationJobStatus.COMPLETED]: 23,
          [GenerationJobStatus.FAILED]: 2,
          [GenerationJobStatus.CANCELLED]: 0,
          [GenerationJobStatus.RUNNING]: 0,
          [GenerationJobStatus.PENDING]: 0,
          [GenerationJobStatus.PAUSED]: 0
        },
        jobsByScenarioType: {
          BASIC: 15,
          BULK: 6,
          STRESS_TEST: 3,
          EQUIPMENT_SPECIFIC: 1,
          TIME_BASED: 0,
          CUSTOM: 0
        },
        ordersGeneratedOverTime: [],
        performanceMetrics: {
          averageOrdersPerSecond: 12.5,
          peakOrdersPerSecond: 25.0,
          averageBatchDuration: 5000,
          errorRate: 0.002,
          resourceUtilization: 0.65
        }
      };

      setRecentJobs(mockRecentJobs);
      setAnalytics(mockAnalytics);
    } catch (error) {
      message.error('Failed to load dashboard data');
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleStartNewGeneration = useCallback(() => {
    setShowWizard(true);
  }, []);

  const handleWizardComplete = useCallback((job: GenerationJob) => {
    setCurrentJob(job);
    setShowWizard(false);
    message.success('Order generation completed successfully!');
    
    // Refresh dashboard data
    loadDashboardData();
  }, [loadDashboardData]);

  const handleWizardCancel = useCallback(() => {
    setShowWizard(false);
  }, []);

  const handleViewHistory = useCallback(() => {
    // TODO: Navigate to history page or show history modal
    message.info('Navigation to history page would be implemented here');
  }, []);

  const handleViewAnalytics = useCallback(() => {
    // TODO: Navigate to analytics page or show analytics modal
    message.info('Navigation to analytics page would be implemented here');
  }, []);

  // =============================================================================
  // Render Helpers
  // =============================================================================

  const getJobStatusIcon = (status: GenerationJobStatus) => {
    switch (status) {
      case GenerationJobStatus.COMPLETED: return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case GenerationJobStatus.FAILED: return <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />;
      case GenerationJobStatus.RUNNING: return <ClockCircleOutlined style={{ color: '#1890ff' }} />;
      case GenerationJobStatus.CANCELLED: return <ExclamationCircleOutlined style={{ color: '#faad14' }} />;
      default: return <ClockCircleOutlined />;
    }
  };

  const getJobStatusColor = (status: GenerationJobStatus) => {
    switch (status) {
      case GenerationJobStatus.COMPLETED: return 'success';
      case GenerationJobStatus.FAILED: return 'error';
      case GenerationJobStatus.RUNNING: return 'processing';
      case GenerationJobStatus.CANCELLED: return 'warning';
      default: return 'default';
    }
  };

  const formatDuration = (milliseconds?: number) => {
    if (!milliseconds) return 'N/A';
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  };

  // =============================================================================
  // Render
  // =============================================================================

  if (showWizard) {
    return (
      <div style={{ padding: 24 }}>
        <OrderGenerationWizard
          onComplete={handleWizardComplete}
          onCancel={handleWizardCancel}
          mode="create"
        />
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      {/* Breadcrumb */}
      <Breadcrumb style={{ marginBottom: 24 }}>
        <Breadcrumb.Item href="/">
          <HomeOutlined />
        </Breadcrumb.Item>
        <Breadcrumb.Item href="/orders">
          Orders
        </Breadcrumb.Item>
        <Breadcrumb.Item>
          Generation
        </Breadcrumb.Item>
      </Breadcrumb>

      {/* Page Header */}
      <Row gutter={[24, 24]}>
        <Col span={24}>
          <Card>
            <Row justify="space-between" align="middle">
              <Col>
                <Space direction="vertical" size="small">
                  <Title level={2} style={{ margin: 0 }}>
                    <ThunderboltOutlined style={{ marginRight: 8, color: '#1890ff' }} />
                    Order Generation
                  </Title>
                  <Paragraph style={{ margin: 0, color: '#666' }}>
                    Generate multiple transport orders using predefined scenarios or custom configurations.
                    Create realistic test data for development, testing, and performance analysis.
                  </Paragraph>
                </Space>
              </Col>
              <Col>
                <Space>
                  <Button 
                    icon={<HistoryOutlined />}
                    onClick={handleViewHistory}
                  >
                    View History
                  </Button>
                  <Button 
                    icon={<BarChartOutlined />}
                    onClick={handleViewAnalytics}
                  >
                    Analytics
                  </Button>
                  <Button 
                    type="primary" 
                    size="large"
                    icon={<PlusOutlined />}
                    onClick={handleStartNewGeneration}
                  >
                    Start New Generation
                  </Button>
                </Space>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      {/* Statistics Cards */}
      {analytics && (
        <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Total Jobs"
                value={analytics.totalJobs}
                prefix={<TeamOutlined />}
                valueStyle={{ color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Orders Generated"
                value={analytics.totalOrdersGenerated}
                prefix={<FileTextOutlined />}
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Success Rate"
                value={analytics.successRate * 100}
                precision={1}
                suffix="%"
                prefix={<CheckCircleOutlined />}
                valueStyle={{ color: analytics.successRate >= 0.9 ? '#52c41a' : '#faad14' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Avg Duration"
                value={formatDuration(analytics.averageJobDuration)}
                prefix={<ClockCircleOutlined />}
                valueStyle={{ color: '#722ed1' }}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* Content Cards */}
      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        {/* Quick Start Card */}
        <Col xs={24} lg={12}>
          <Card 
            title={
              <Space>
                <ThunderboltOutlined />
                Quick Start
              </Space>
            }
            extra={
              <Button 
                type="primary" 
                icon={<PlusOutlined />}
                onClick={handleStartNewGeneration}
              >
                Generate Orders
              </Button>
            }
          >
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <Title level={5}>Ready to generate orders?</Title>
                <Paragraph>
                  Use our step-by-step wizard to create multiple transport orders quickly and efficiently.
                  Choose from predefined scenarios or create custom configurations.
                </Paragraph>
              </div>
              
              <div>
                <Title level={5}>Available Features:</Title>
                <ul>
                  <li>Pre-defined generation scenarios</li>
                  <li>Custom parameter configuration</li>
                  <li>Batch processing with progress tracking</li>
                  <li>Preview and validation before generation</li>
                  <li>Real-time progress monitoring</li>
                </ul>
              </div>

              <Alert
                message="Pro Tip"
                description="Start with the 'Basic Order Generation' scenario if you're new to the system. It provides sensible defaults for testing."
                type="info"
                showIcon
              />
            </Space>
          </Card>
        </Col>

        {/* Recent Jobs Card */}
        <Col xs={24} lg={12}>
          <Card 
            title={
              <Space>
                <HistoryOutlined />
                Recent Generation Jobs
              </Space>
            }
            extra={
              <Button 
                type="link" 
                onClick={handleViewHistory}
              >
                View All
              </Button>
            }
          >
            <List
              dataSource={recentJobs}
              renderItem={(job) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={
                      <Avatar 
                        icon={getJobStatusIcon(job.status)}
                        style={{ 
                          backgroundColor: 
                            job.status === GenerationJobStatus.COMPLETED ? '#f6ffed' :
                            job.status === GenerationJobStatus.FAILED ? '#fff2f0' : '#f0f2ff'
                        }}
                      />
                    }
                    title={
                      <Space>
                        <Text strong>{job.scenarioName}</Text>
                        <Tag color={getJobStatusColor(job.status)} size="small">
                          {job.status}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size="small">
                        <div>
                          <Text type="secondary">
                            {job.orderCount.toLocaleString()} orders • {formatDuration(job.duration)}
                          </Text>
                          {job.errors > 0 && (
                            <Text type="danger" style={{ marginLeft: 8 }}>
                              • {job.errors} errors
                            </Text>
                          )}
                        </div>
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                          {job.startTime.toLocaleString()} by {job.createdBy}
                        </Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
              locale={{
                emptyText: 'No recent generation jobs found'
              }}
            />
          </Card>
        </Col>
      </Row>

      {/* Performance Metrics */}
      {analytics && (
        <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
          <Col span={24}>
            <Card 
              title={
                <Space>
                  <BarChartOutlined />
                  Performance Overview
                </Space>
              }
              extra={
                <Button 
                  type="link" 
                  onClick={handleViewAnalytics}
                >
                  View Detailed Analytics
                </Button>
              }
            >
              <Row gutter={[24, 16]}>
                <Col xs={24} sm={12} lg={6}>
                  <Statistic
                    title="Orders per Second"
                    value={analytics.performanceMetrics.averageOrdersPerSecond}
                    precision={1}
                    suffix="avg"
                  />
                  <Text type="secondary" style={{ fontSize: '12px' }}>
                    Peak: {analytics.performanceMetrics.peakOrdersPerSecond}/s
                  </Text>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Statistic
                    title="Batch Duration"
                    value={formatDuration(analytics.performanceMetrics.averageBatchDuration)}
                  />
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Statistic
                    title="Error Rate"
                    value={analytics.performanceMetrics.errorRate * 100}
                    precision={3}
                    suffix="%"
                    valueStyle={{ 
                      color: analytics.performanceMetrics.errorRate < 0.01 ? '#52c41a' : '#ff4d4f' 
                    }}
                  />
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Statistic
                    title="Resource Usage"
                    value={analytics.performanceMetrics.resourceUtilization * 100}
                    precision={0}
                    suffix="%"
                    valueStyle={{ 
                      color: analytics.performanceMetrics.resourceUtilization < 0.8 ? '#52c41a' : '#faad14' 
                    }}
                  />
                </Col>
              </Row>
            </Card>
          </Col>
        </Row>
      )}

      {/* Current Job Status */}
      {currentJob && (
        <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
          <Col span={24}>
            <Alert
              message={`Generation Job "${currentJob.name}" Completed`}
              description={
                <Space>
                  <Text>
                    Successfully generated {currentJob.completedOrders} orders
                  </Text>
                  {currentJob.failedOrders > 0 && (
                    <Text type="warning">
                      • {currentJob.failedOrders} failed
                    </Text>
                  )}
                  <Text type="secondary">
                    • Duration: {formatDuration(currentJob.endTime && currentJob.startTime ? 
                      currentJob.endTime.getTime() - currentJob.startTime.getTime() : 0)}
                  </Text>
                </Space>
              }
              type="success"
              showIcon
              closable
              onClose={() => setCurrentJob(null)}
            />
          </Col>
        </Row>
      )}
    </div>
  );
};

export default OrderGeneration;