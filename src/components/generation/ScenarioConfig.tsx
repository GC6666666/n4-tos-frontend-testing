/**
 * ScenarioConfig Component for N4 TOS Frontend
 * Advanced configuration interface for generation scenarios
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Switch,
  Slider,
  Row,
  Col,
  Typography,
  Space,
  Divider,
  Alert,
  Collapse,
  Tooltip,
  Button,
  Tag,
  Progress,
  DatePicker,
  TimePicker
} from 'antd';
import {
  SettingOutlined,
  InfoCircleOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  BarChartOutlined,
  ReloadOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';

import {
  GenerationScenario,
  GenerationConfig,
  ScenarioConfigProps,
  StatusDistribution,
  EquipmentDistribution,
  LocationDistribution,
  PriorityDistribution,
  TimeRangeConfig,
  ValidationConfig
} from '../../types/generation.types';
import { OrderStatus } from '../../types/order.types';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { Panel } = Collapse;
const { RangePicker } = DatePicker;

export const ScenarioConfig: React.FC<ScenarioConfigProps> = ({
  scenario,
  config,
  onConfigChange,
  errors = {},
  disabled = false
}) => {
  // =============================================================================
  // State Management
  // =============================================================================
  
  const [form] = Form.useForm();
  const [activeTabKey, setActiveTabKey] = useState<string>('basic');
  const [validationResults, setValidationResults] = useState<any>(null);
  const [previewMode, setPreviewMode] = useState(false);

  // =============================================================================
  // Form Configuration
  // =============================================================================

  const formConfig = useMemo(() => ({
    basic: {
      key: 'basic',
      label: 'Basic Settings',
      icon: <SettingOutlined />,
      description: 'Configure basic generation parameters'
    },
    status: {
      key: 'status',
      label: 'Status Distribution',
      icon: <BarChartOutlined />,
      description: 'Define how orders are distributed across different statuses'
    },
    equipment: {
      key: 'equipment',
      label: 'Equipment Settings',
      icon: <TeamOutlined />,
      description: 'Configure equipment assignment and distribution'
    },
    location: {
      key: 'location',
      label: 'Location Settings',
      icon: <EnvironmentOutlined />,
      description: 'Set up yard, block, and position parameters'
    },
    timing: {
      key: 'timing',
      label: 'Timing & Batching',
      icon: <ClockCircleOutlined />,
      description: 'Configure timing parameters and batch processing'
    },
    validation: {
      key: 'validation',
      label: 'Validation Rules',
      icon: <CheckCircleOutlined />,
      description: 'Set up validation and error handling rules'
    }
  }), []);

  // =============================================================================
  // Effects
  // =============================================================================

  useEffect(() => {
    // Initialize form with current config
    form.setFieldsValue(config);
  }, [config, form]);

  // =============================================================================
  // Handlers
  // =============================================================================

  const handleFormChange = useCallback((changedFields: any, allValues: any) => {
    // Merge changes with existing config
    const updatedConfig = { ...config, ...allValues };
    onConfigChange(updatedConfig);
  }, [config, onConfigChange]);

  const handleValidateConfig = useCallback(async () => {
    try {
      const values = await form.validateFields();
      
      // Perform custom validation
      const results = {
        isValid: true,
        warnings: [] as string[],
        errors: [] as string[]
      };

      // Validate status distribution sums to 1
      const statusDist = values.statusDistribution;
      if (statusDist) {
        const total = Object.values(statusDist).reduce((sum: number, val: any) => sum + (val || 0), 0);
        if (Math.abs(total - 1) > 0.01) {
          results.warnings.push(`Status distribution totals ${(total * 100).toFixed(1)}% instead of 100%`);
        }
      }

      // Validate equipment settings
      if (values.equipmentDistribution?.equipmentIds?.length === 0) {
        results.errors.push('At least one equipment ID is required');
        results.isValid = false;
      }

      // Validate location ranges
      const locDist = values.locationDistribution;
      if (locDist?.bayRange && locDist.bayRange[0] > locDist.bayRange[1]) {
        results.errors.push('Bay range: minimum cannot be greater than maximum');
        results.isValid = false;
      }

      setValidationResults(results);
    } catch (error) {
      console.error('Validation failed:', error);
    }
  }, [form]);

  const handleResetToDefaults = useCallback(() => {
    const defaultConfig: Partial<GenerationConfig> = {
      orderCount: 10,
      batchSize: 50,
      statusDistribution: {
        [OrderStatus.ENTERED]: 0.6,
        [OrderStatus.WORKING]: 0.3,
        [OrderStatus.COMPLETE]: 0.1,
        [OrderStatus.CANCELLED]: 0,
        [OrderStatus.SUSPENDED]: 0,
        [OrderStatus.FAILED]: 0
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
      },
      validation: {
        enforceUniqueOrderNumbers: true,
        validateLocationAvailability: false,
        validateEquipmentCapacity: false,
        skipInvalidOrders: true
      }
    };

    form.setFieldsValue(defaultConfig);
    onConfigChange(defaultConfig);
  }, [form, onConfigChange]);

  // =============================================================================
  // Render Helpers
  // =============================================================================

  const renderBasicSettings = () => (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Card size="small" title="Generation Parameters">
        <Row gutter={[16, 16]}>
          <Col span={12}>
            <Form.Item
              label="Order Count"
              name="orderCount"
              validateStatus={errors.orderCount ? 'error' : ''}
              help={errors.orderCount}
              rules={[
                { required: true, message: 'Order count is required' },
                { type: 'number', min: 1, max: 100000, message: 'Must be between 1 and 100,000' }
              ]}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={1}
                max={100000}
                placeholder="Number of orders to generate"
                disabled={disabled}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="Batch Size"
              name="batchSize"
              tooltip="Number of orders to process in each batch. Smaller batches provide better progress tracking."
            >
              <InputNumber
                style={{ width: '100%' }}
                min={1}
                max={1000}
                placeholder="Orders per batch"
                disabled={disabled}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={[16, 16]}>
          <Col span={12}>
            <Form.Item
              label="Delay Between Batches (ms)"
              name="delayBetweenBatches"
              tooltip="Milliseconds to wait between processing batches. Helps prevent system overload."
            >
              <InputNumber
                style={{ width: '100%' }}
                min={0}
                max={10000}
                placeholder="Delay in milliseconds"
                disabled={disabled}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="Custom Prefix"
              name="customPrefix"
              tooltip="Optional prefix for generated order numbers"
            >
              <Input
                placeholder="e.g., TO-TEST-"
                disabled={disabled}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label="Generate Duplicates"
          name="generateDuplicates"
          valuePropName="checked"
          tooltip="Allow duplicate order numbers to be generated"
        >
          <Switch disabled={disabled} />
        </Form.Item>
      </Card>
    </Space>
  );

  const renderStatusDistribution = () => (
    <Card size="small" title="Order Status Distribution">
      <Alert
        message="Distribution percentages should total 100%"
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />
      
      <Row gutter={[16, 8]}>
        {Object.values(OrderStatus).map(status => (
          <Col span={12} key={status}>
            <Form.Item
              label={
                <Space>
                  <Text>{status}</Text>
                  <Tag color={getStatusColor(status)} size="small">
                    {((config.statusDistribution?.[status] || 0) * 100).toFixed(1)}%
                  </Tag>
                </Space>
              }
              name={['statusDistribution', status]}
            >
              <Slider
                min={0}
                max={1}
                step={0.01}
                tooltip={{ formatter: (value) => `${((value || 0) * 100).toFixed(1)}%` }}
                disabled={disabled}
              />
            </Form.Item>
          </Col>
        ))}
      </Row>

      {validationResults?.warnings.some((w: string) => w.includes('Status distribution')) && (
        <Alert
          message="Warning"
          description={validationResults.warnings.find((w: string) => w.includes('Status distribution'))}
          type="warning"
          showIcon
          style={{ marginTop: 16 }}
        />
      )}
    </Card>
  );

  const renderEquipmentSettings = () => (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Card size="small" title="Equipment Configuration">
        <Form.Item
          label="Equipment IDs"
          name={['equipmentDistribution', 'equipmentIds']}
          validateStatus={errors.equipmentIds ? 'error' : ''}
          help={errors.equipmentIds}
          rules={[{ required: true, message: 'At least one equipment ID is required' }]}
        >
          <Select
            mode="tags"
            style={{ width: '100%' }}
            placeholder="Enter equipment IDs (e.g., RMG-A01)"
            tokenSeparators={[',']}
            disabled={disabled}
          >
            <Option value="RMG-A01">RMG-A01</Option>
            <Option value="RMG-A02">RMG-A02</Option>
            <Option value="RMG-B01">RMG-B01</Option>
            <Option value="RMG-B02">RMG-B02</Option>
          </Select>
        </Form.Item>

        <Form.Item
          label="Distribution Strategy"
          name={['equipmentDistribution', 'distribution']}
          tooltip="How orders are distributed among equipment"
        >
          <Select placeholder="Select distribution strategy" disabled={disabled}>
            <Option value="EVEN">Even - Equal distribution</Option>
            <Option value="WEIGHTED">Weighted - Custom weights</Option>
            <Option value="RANDOM">Random - Random assignment</Option>
          </Select>
        </Form.Item>

        {config.equipmentDistribution?.distribution === 'WEIGHTED' && (
          <Form.Item
            label="Equipment Weights"
            tooltip="Specify weights for each equipment (higher = more orders)"
          >
            <div>
              {config.equipmentDistribution.equipmentIds?.map(equipId => (
                <Row key={equipId} gutter={[8, 8]} align="middle">
                  <Col span={8}>
                    <Text>{equipId}</Text>
                  </Col>
                  <Col span={16}>
                    <Form.Item
                      name={['equipmentDistribution', 'weights', equipId]}
                      style={{ margin: 0 }}
                    >
                      <Slider
                        min={0}
                        max={1}
                        step={0.1}
                        tooltip={{ formatter: (value) => `${((value || 0) * 100).toFixed(0)}%` }}
                        disabled={disabled}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              ))}
            </div>
          </Form.Item>
        )}
      </Card>
    </Space>
  );

  const renderLocationSettings = () => (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Card size="small" title="Location Configuration">
        <Row gutter={[16, 16]}>
          <Col span={12}>
            <Form.Item
              label="Yard IDs"
              name={['locationDistribution', 'yardIds']}
              rules={[{ required: true, message: 'At least one yard ID is required' }]}
            >
              <Select
                mode="tags"
                style={{ width: '100%' }}
                placeholder="Enter yard IDs"
                tokenSeparators={[',']}
                disabled={disabled}
              >
                <Option value="YARD-01">YARD-01</Option>
                <Option value="YARD-02">YARD-02</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="Block IDs"
              name={['locationDistribution', 'blockIds']}
              rules={[{ required: true, message: 'At least one block ID is required' }]}
            >
              <Select
                mode="tags"
                style={{ width: '100%' }}
                placeholder="Enter block IDs"
                tokenSeparators={[',']}
                disabled={disabled}
              >
                <Option value="BLOCK-A">BLOCK-A</Option>
                <Option value="BLOCK-B">BLOCK-B</Option>
                <Option value="BLOCK-C">BLOCK-C</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={[16, 16]}>
          <Col span={8}>
            <Form.Item
              label="Bay Range"
              name={['locationDistribution', 'bayRange']}
              rules={[{ required: true, message: 'Bay range is required' }]}
            >
              <Slider
                range
                min={1}
                max={50}
                tooltip={{ formatter: (value) => `Bay ${value}` }}
                disabled={disabled}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              label="Cell Range"
              name={['locationDistribution', 'cellRange']}
              rules={[{ required: true, message: 'Cell range is required' }]}
            >
              <Slider
                range
                min={1}
                max={10}
                tooltip={{ formatter: (value) => `Cell ${value}` }}
                disabled={disabled}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              label="Tier Range"
              name={['locationDistribution', 'tierRange']}
              rules={[{ required: true, message: 'Tier range is required' }]}
            >
              <Slider
                range
                min={1}
                max={8}
                tooltip={{ formatter: (value) => `Tier ${value}` }}
                disabled={disabled}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label="Location Distribution Strategy"
          name={['locationDistribution', 'distribution']}
        >
          <Select placeholder="Select location distribution" disabled={disabled}>
            <Option value="EVEN">Even - Uniform distribution</Option>
            <Option value="CLUSTERED">Clustered - Group nearby positions</Option>
            <Option value="RANDOM">Random - Random positions</Option>
          </Select>
        </Form.Item>
      </Card>

      <Card size="small" title="Priority Distribution">
        <Row gutter={[16, 16]}>
          <Col span={8}>
            <Form.Item
              label="Min Priority"
              name={['priorityDistribution', 'min']}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={1}
                max={10}
                disabled={disabled}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              label="Max Priority"
              name={['priorityDistribution', 'max']}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={1}
                max={10}
                disabled={disabled}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              label="Distribution Type"
              name={['priorityDistribution', 'distribution']}
            >
              <Select placeholder="Select distribution" disabled={disabled}>
                <Option value="UNIFORM">Uniform</Option>
                <Option value="NORMAL">Normal</Option>
                <Option value="WEIGHTED">Weighted</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>
      </Card>
    </Space>
  );

  const renderTimingSettings = () => (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Card size="small" title="Time Range Configuration">
        <Form.Item
          label="Enable Time Range"
          name={['timeRange', 'enabled']}
          valuePropName="checked"
        >
          <Switch disabled={disabled} />
        </Form.Item>

        {config.timeRange && (
          <>
            <Form.Item
              label="Time Range"
              name={['timeRange', 'range']}
            >
              <RangePicker
                showTime
                style={{ width: '100%' }}
                disabled={disabled}
              />
            </Form.Item>

            <Form.Item
              label="Time Pattern"
              name={['timeRange', 'pattern']}
            >
              <Select placeholder="Select time pattern" disabled={disabled}>
                <Option value="UNIFORM">Uniform - Even distribution</Option>
                <Option value="PEAK_HOURS">Peak Hours - Business hours focus</Option>
                <Option value="CUSTOM">Custom - Custom hourly weights</Option>
              </Select>
            </Form.Item>
          </>
        )}
      </Card>
    </Space>
  );

  const renderValidationSettings = () => (
    <Card size="small" title="Validation Rules">
      <Space direction="vertical" style={{ width: '100%' }}>
        <Form.Item
          label="Enforce Unique Order Numbers"
          name={['validation', 'enforceUniqueOrderNumbers']}
          valuePropName="checked"
          tooltip="Ensure all generated order numbers are unique"
        >
          <Switch disabled={disabled} />
        </Form.Item>

        <Form.Item
          label="Validate Location Availability"
          name={['validation', 'validateLocationAvailability']}
          valuePropName="checked"
          tooltip="Check if generated locations are available before assignment"
        >
          <Switch disabled={disabled} />
        </Form.Item>

        <Form.Item
          label="Validate Equipment Capacity"
          name={['validation', 'validateEquipmentCapacity']}
          valuePropName="checked"
          tooltip="Ensure equipment has capacity for assigned orders"
        >
          <Switch disabled={disabled} />
        </Form.Item>

        <Form.Item
          label="Skip Invalid Orders"
          name={['validation', 'skipInvalidOrders']}
          valuePropName="checked"
          tooltip="Skip orders that fail validation instead of stopping generation"
        >
          <Switch disabled={disabled} />
        </Form.Item>
      </Space>
    </Card>
  );

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.ENTERED: return 'blue';
      case OrderStatus.WORKING: return 'orange';
      case OrderStatus.COMPLETE: return 'green';
      case OrderStatus.CANCELLED: return 'red';
      case OrderStatus.SUSPENDED: return 'purple';
      case OrderStatus.FAILED: return 'red';
      default: return 'default';
    }
  };

  // =============================================================================
  // Render
  // =============================================================================

  const panels = [
    { ...formConfig.basic, content: renderBasicSettings() },
    { ...formConfig.status, content: renderStatusDistribution() },
    { ...formConfig.equipment, content: renderEquipmentSettings() },
    { ...formConfig.location, content: renderLocationSettings() },
    { ...formConfig.timing, content: renderTimingSettings() },
    { ...formConfig.validation, content: renderValidationSettings() }
  ];

  return (
    <div className="scenario-config">
      <Form
        form={form}
        layout="vertical"
        onValuesChange={handleFormChange}
        disabled={disabled}
      >
        <Row gutter={[16, 16]}>
          <Col span={24}>
            <Card>
              <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                  <Title level={4} style={{ margin: 0 }}>
                    Configure: {scenario.name}
                  </Title>
                  <Text type="secondary">
                    Customize generation parameters for this scenario
                  </Text>
                </Col>
                <Col>
                  <Space>
                    <Button 
                      icon={<CheckCircleOutlined />}
                      onClick={handleValidateConfig}
                      loading={disabled}
                    >
                      Validate
                    </Button>
                    <Button 
                      icon={<ReloadOutlined />}
                      onClick={handleResetToDefaults}
                      disabled={disabled}
                    >
                      Reset to Defaults
                    </Button>
                  </Space>
                </Col>
              </Row>

              {validationResults && (
                <Alert
                  message={validationResults.isValid ? 'Configuration Valid' : 'Configuration Issues Found'}
                  description={
                    <div>
                      {validationResults.errors.length > 0 && (
                        <div>
                          <Text strong>Errors:</Text>
                          <ul>
                            {validationResults.errors.map((error: string, index: number) => (
                              <li key={index}>{error}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {validationResults.warnings.length > 0 && (
                        <div>
                          <Text strong>Warnings:</Text>
                          <ul>
                            {validationResults.warnings.map((warning: string, index: number) => (
                              <li key={index}>{warning}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  }
                  type={validationResults.isValid ? 'success' : 'error'}
                  showIcon
                  style={{ marginBottom: 16 }}
                />
              )}

              <Collapse 
                defaultActiveKey={['basic']}
                ghost
              >
                {panels.map(panel => (
                  <Panel
                    key={panel.key}
                    header={
                      <Space>
                        {panel.icon}
                        <span>{panel.label}</span>
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                          {panel.description}
                        </Text>
                      </Space>
                    }
                  >
                    {panel.content}
                  </Panel>
                ))}
              </Collapse>
            </Card>
          </Col>
        </Row>
      </Form>
    </div>
  );
};

export default ScenarioConfig;