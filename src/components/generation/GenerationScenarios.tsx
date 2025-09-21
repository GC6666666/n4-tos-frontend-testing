/**
 * GenerationScenarios Component for N4 TOS Frontend
 * Manages scenario selection, creation, editing, and deletion for order generation
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  Card,
  List,
  Button,
  Typography,
  Space,
  Tag,
  Row,
  Col,
  Modal,
  Form,
  Input,
  Select,
  InputNumber,
  Switch,
  Divider,
  Alert,
  Tooltip,
  Popconfirm,
  Empty,
  Badge,
  Descriptions
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  CopyOutlined,
  StarOutlined,
  StarFilled,
  InfoCircleOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  ClockCircleOutlined,
  TeamOutlined,
  BulbOutlined
} from '@ant-design/icons';

import {
  GenerationScenario,
  GenerationScenarioType,
  GenerationPattern,
  GenerationScenariosProps,
  ScenarioFormData,
  ScenarioFormErrors,
  GenerationConfig
} from '../../types/generation.types';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

export const GenerationScenarios: React.FC<GenerationScenariosProps> = ({
  scenarios,
  selectedScenario,
  onScenarioSelect,
  onScenarioCreate,
  onScenarioEdit,
  onScenarioDelete,
  loading = false
}) => {
  // =============================================================================
  // State Management
  // =============================================================================
  
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [editingScenario, setEditingScenario] = useState<GenerationScenario | null>(null);
  const [form] = Form.useForm<ScenarioFormData>();
  const [formErrors, setFormErrors] = useState<ScenarioFormErrors>({});
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [filterType, setFilterType] = useState<GenerationScenarioType | 'ALL'>('ALL');
  const [searchText, setSearchText] = useState('');

  // =============================================================================
  // Computed Values
  // =============================================================================

  const filteredScenarios = useMemo(() => {
    return scenarios.filter(scenario => {
      const matchesType = filterType === 'ALL' || scenario.type === filterType;
      const matchesSearch = searchText === '' || 
        scenario.name.toLowerCase().includes(searchText.toLowerCase()) ||
        scenario.description.toLowerCase().includes(searchText.toLowerCase()) ||
        scenario.tags.some(tag => tag.toLowerCase().includes(searchText.toLowerCase()));
      
      return matchesType && matchesSearch && scenario.isActive;
    });
  }, [scenarios, filterType, searchText]);

  const builtInScenarios = useMemo(() => 
    filteredScenarios.filter(s => s.isBuiltIn), [filteredScenarios]);
  
  const customScenarios = useMemo(() => 
    filteredScenarios.filter(s => !s.isBuiltIn), [filteredScenarios]);

  // =============================================================================
  // Handlers
  // =============================================================================

  const handleCreateNew = useCallback(() => {
    setModalMode('create');
    setEditingScenario(null);
    setFormErrors({});
    form.resetFields();
    setIsModalVisible(true);
  }, [form]);

  const handleEdit = useCallback((scenario: GenerationScenario) => {
    setModalMode('edit');
    setEditingScenario(scenario);
    setFormErrors({});
    
    // Populate form with scenario data
    form.setFieldsValue({
      name: scenario.name,
      description: scenario.description,
      type: scenario.type,
      pattern: scenario.pattern,
      config: scenario.config,
      tags: scenario.tags
    });
    
    setIsModalVisible(true);
  }, [form]);

  const handleView = useCallback((scenario: GenerationScenario) => {
    setModalMode('view');
    setEditingScenario(scenario);
    setIsModalVisible(true);
  }, []);

  const handleDuplicate = useCallback((scenario: GenerationScenario) => {
    setModalMode('create');
    setEditingScenario(null);
    setFormErrors({});
    
    // Populate form with duplicated scenario data
    form.setFieldsValue({
      name: `${scenario.name} (Copy)`,
      description: scenario.description,
      type: scenario.type,
      pattern: scenario.pattern,
      config: scenario.config,
      tags: [...scenario.tags, 'copy']
    });
    
    setIsModalVisible(true);
  }, [form]);

  const handleDelete = useCallback((scenarioId: string) => {
    onScenarioDelete(scenarioId);
  }, [onScenarioDelete]);

  const handleFavoriteToggle = useCallback((scenarioId: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(scenarioId)) {
        newFavorites.delete(scenarioId);
      } else {
        newFavorites.add(scenarioId);
      }
      return newFavorites;
    });
  }, []);

  const handleModalOk = useCallback(async () => {
    try {
      const values = await form.validateFields();
      
      // Basic validation
      const errors: ScenarioFormErrors = {};
      
      if (!values.name?.trim()) {
        errors.name = 'Name is required';
      }
      
      if (!values.description?.trim()) {
        errors.description = 'Description is required';
      }
      
      if (!values.config?.orderCount || values.config.orderCount <= 0) {
        errors.orderCount = 'Order count must be greater than 0';
      }
      
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }
      
      // Create scenario data
      const scenarioData: ScenarioFormData = {
        name: values.name.trim(),
        description: values.description.trim(),
        type: values.type,
        pattern: values.pattern,
        config: {
          orderCount: values.config.orderCount,
          batchSize: values.config.batchSize || 50,
          statusDistribution: values.config.statusDistribution || {
            ENTERED: 0.6,
            WORKING: 0.3,
            COMPLETE: 0.1,
            CANCELLED: 0,
            SUSPENDED: 0,
            FAILED: 0
          },
          equipmentDistribution: values.config.equipmentDistribution || {
            equipmentIds: ['RMG-A01'],
            distribution: 'EVEN'
          },
          locationDistribution: values.config.locationDistribution || {
            yardIds: ['YARD-01'],
            blockIds: ['BLOCK-A'],
            bayRange: [1, 10],
            cellRange: [1, 6],
            tierRange: [1, 4],
            distribution: 'RANDOM'
          },
          priorityDistribution: values.config.priorityDistribution || {
            min: 1,
            max: 5,
            distribution: 'UNIFORM'
          }
        },
        tags: values.tags || []
      };
      
      if (modalMode === 'create') {
        await onScenarioCreate(scenarioData);
      } else if (modalMode === 'edit' && editingScenario) {
        await onScenarioEdit(editingScenario.id, scenarioData);
      }
      
      setIsModalVisible(false);
      setFormErrors({});
    } catch (error) {
      console.error('Form validation failed:', error);
    }
  }, [form, modalMode, editingScenario, onScenarioCreate, onScenarioEdit]);

  const handleModalCancel = useCallback(() => {
    setIsModalVisible(false);
    setFormErrors({});
  }, []);

  // =============================================================================
  // Render Helpers
  // =============================================================================

  const getScenarioTypeIcon = (type: GenerationScenarioType) => {
    switch (type) {
      case GenerationScenarioType.BASIC: return <BulbOutlined />;
      case GenerationScenarioType.BULK: return <ThunderboltOutlined />;
      case GenerationScenarioType.STRESS_TEST: return <TeamOutlined />;
      case GenerationScenarioType.EQUIPMENT_SPECIFIC: return <SettingOutlined />;
      case GenerationScenarioType.TIME_BASED: return <ClockCircleOutlined />;
      default: return <InfoCircleOutlined />;
    }
  };

  const getScenarioTypeColor = (type: GenerationScenarioType) => {
    switch (type) {
      case GenerationScenarioType.BASIC: return 'blue';
      case GenerationScenarioType.BULK: return 'red';
      case GenerationScenarioType.STRESS_TEST: return 'orange';
      case GenerationScenarioType.EQUIPMENT_SPECIFIC: return 'green';
      case GenerationScenarioType.TIME_BASED: return 'purple';
      default: return 'default';
    }
  };

  const renderScenarioCard = (scenario: GenerationScenario) => {
    const isSelected = selectedScenario?.id === scenario.id;
    const isFavorite = favorites.has(scenario.id);
    
    return (
      <Card
        key={scenario.id}
        size="small"
        style={{
          marginBottom: 16,
          border: isSelected ? '2px solid #1890ff' : '1px solid #d9d9d9',
          cursor: 'pointer'
        }}
        onClick={() => onScenarioSelect(scenario)}
        extra={
          <Space>
            <Tooltip title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}>
              <Button
                type="text"
                size="small"
                icon={isFavorite ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                onClick={(e) => {
                  e.stopPropagation();
                  handleFavoriteToggle(scenario.id);
                }}
              />
            </Tooltip>
            {modalMode !== 'view' && (
              <>
                <Tooltip title="View details">
                  <Button
                    type="text"
                    size="small"
                    icon={<InfoCircleOutlined />}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleView(scenario);
                    }}
                  />
                </Tooltip>
                <Tooltip title="Duplicate">
                  <Button
                    type="text"
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDuplicate(scenario);
                    }}
                  />
                </Tooltip>
                {!scenario.isBuiltIn && (
                  <>
                    <Tooltip title="Edit">
                      <Button
                        type="text"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(scenario);
                        }}
                      />
                    </Tooltip>
                    <Tooltip title="Delete">
                      <Popconfirm
                        title="Are you sure you want to delete this scenario?"
                        onConfirm={(e) => {
                          e?.stopPropagation();
                          handleDelete(scenario.id);
                        }}
                        onClick={(e) => e?.stopPropagation()}
                      >
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </Popconfirm>
                    </Tooltip>
                  </>
                )}
              </>
            )}
          </Space>
        }
      >
        <div>
          <Row align="middle" style={{ marginBottom: 8 }}>
            <Col flex="auto">
              <Space>
                <Title level={5} style={{ margin: 0 }}>
                  {scenario.name}
                </Title>
                {scenario.isBuiltIn && <Badge status="success" text="Built-in" />}
              </Space>
            </Col>
            <Col>
              <Tag color={getScenarioTypeColor(scenario.type)} icon={getScenarioTypeIcon(scenario.type)}>
                {scenario.type}
              </Tag>
            </Col>
          </Row>
          
          <Paragraph 
            style={{ margin: '8px 0', color: '#666' }}
            ellipsis={{ rows: 2, tooltip: scenario.description }}
          >
            {scenario.description}
          </Paragraph>
          
          <Row gutter={[8, 8]} style={{ marginBottom: 8 }}>
            <Col>
              <Text strong>Orders: </Text>
              <Text>{scenario.orderCount.toLocaleString()}</Text>
            </Col>
            <Col>
              <Text strong>Pattern: </Text>
              <Tag size="small">{scenario.pattern}</Tag>
            </Col>
          </Row>
          
          {scenario.tags.length > 0 && (
            <div>
              {scenario.tags.map(tag => (
                <Tag key={tag} size="small" style={{ marginBottom: 4 }}>
                  {tag}
                </Tag>
              ))}
            </div>
          )}
        </div>
      </Card>
    );
  };

  // =============================================================================
  // Render
  // =============================================================================

  return (
    <div className="generation-scenarios">
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
              <Col>
                <Title level={4} style={{ margin: 0 }}>
                  Generation Scenarios
                </Title>
                <Text type="secondary">
                  Choose a predefined scenario or create your own
                </Text>
              </Col>
              <Col>
                <Button 
                  type="primary" 
                  icon={<PlusOutlined />}
                  onClick={handleCreateNew}
                  loading={loading}
                >
                  Create Scenario
                </Button>
              </Col>
            </Row>

            <Row gutter={[16, 8]} style={{ marginBottom: 16 }}>
              <Col span={12}>
                <Input.Search
                  placeholder="Search scenarios..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  allowClear
                />
              </Col>
              <Col span={12}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="Filter by type"
                  value={filterType}
                  onChange={setFilterType}
                  allowClear
                >
                  <Option value="ALL">All Types</Option>
                  {Object.values(GenerationScenarioType).map(type => (
                    <Option key={type} value={type}>
                      {type}
                    </Option>
                  ))}
                </Select>
              </Col>
            </Row>

            {filteredScenarios.length === 0 ? (
              <Empty
                description="No scenarios found"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              >
                <Button type="primary" onClick={handleCreateNew}>
                  Create Your First Scenario
                </Button>
              </Empty>
            ) : (
              <Row gutter={[16, 16]}>
                {builtInScenarios.length > 0 && (
                  <Col span={24}>
                    <Title level={5}>Built-in Scenarios</Title>
                    {builtInScenarios.map(renderScenarioCard)}
                  </Col>
                )}
                
                {customScenarios.length > 0 && (
                  <Col span={24}>
                    <Title level={5}>Custom Scenarios</Title>
                    {customScenarios.map(renderScenarioCard)}
                  </Col>
                )}
              </Row>
            )}
          </Card>
        </Col>
      </Row>

      {/* Scenario Creation/Edit Modal */}
      <Modal
        title={
          modalMode === 'create' ? 'Create New Scenario' :
          modalMode === 'edit' ? 'Edit Scenario' :
          'Scenario Details'
        }
        open={isModalVisible}
        onOk={modalMode === 'view' ? handleModalCancel : handleModalOk}
        onCancel={handleModalCancel}
        width={800}
        okText={modalMode === 'view' ? 'Close' : modalMode === 'create' ? 'Create' : 'Update'}
        cancelText={modalMode === 'view' ? undefined : 'Cancel'}
        confirmLoading={loading}
        destroyOnClose
      >
        {modalMode === 'view' && editingScenario ? (
          <ScenarioDetails scenario={editingScenario} />
        ) : (
          <Form
            form={form}
            layout="vertical"
            initialValues={{
              type: GenerationScenarioType.BASIC,
              pattern: GenerationPattern.SEQUENTIAL,
              config: {
                orderCount: 10,
                batchSize: 50
              },
              tags: []
            }}
          >
            <Row gutter={[16, 8]}>
              <Col span={12}>
                <Form.Item
                  label="Name"
                  name="name"
                  validateStatus={formErrors.name ? 'error' : ''}
                  help={formErrors.name}
                  rules={[{ required: true, message: 'Please enter scenario name' }]}
                >
                  <Input placeholder="Enter scenario name" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Type"
                  name="type"
                  validateStatus={formErrors.type ? 'error' : ''}
                  help={formErrors.type}
                >
                  <Select placeholder="Select scenario type">
                    {Object.values(GenerationScenarioType).map(type => (
                      <Option key={type} value={type}>
                        <Space>
                          {getScenarioTypeIcon(type)}
                          {type}
                        </Space>
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Description"
              name="description"
              validateStatus={formErrors.description ? 'error' : ''}
              help={formErrors.description}
              rules={[{ required: true, message: 'Please enter description' }]}
            >
              <TextArea 
                rows={3} 
                placeholder="Describe what this scenario does"
              />
            </Form.Item>

            <Row gutter={[16, 8]}>
              <Col span={12}>
                <Form.Item
                  label="Pattern"
                  name="pattern"
                  validateStatus={formErrors.pattern ? 'error' : ''}
                  help={formErrors.pattern}
                >
                  <Select placeholder="Select generation pattern">
                    {Object.values(GenerationPattern).map(pattern => (
                      <Option key={pattern} value={pattern}>
                        {pattern}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Order Count"
                  name={['config', 'orderCount']}
                  validateStatus={formErrors.orderCount ? 'error' : ''}
                  help={formErrors.orderCount}
                  rules={[
                    { required: true, message: 'Please enter order count' },
                    { type: 'number', min: 1, message: 'Must be at least 1' }
                  ]}
                >
                  <InputNumber 
                    style={{ width: '100%' }}
                    min={1}
                    max={10000}
                    placeholder="Number of orders to generate"
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Batch Size"
              name={['config', 'batchSize']}
            >
              <InputNumber 
                style={{ width: '100%' }}
                min={1}
                max={1000}
                placeholder="Orders per batch (optional)"
              />
            </Form.Item>

            <Form.Item
              label="Tags"
              name="tags"
              validateStatus={formErrors.tags ? 'error' : ''}
              help={formErrors.tags}
            >
              <Select
                mode="tags"
                style={{ width: '100%' }}
                placeholder="Add tags (press Enter to add)"
                tokenSeparators={[',']}
              />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
};

// =============================================================================
// Sub-components
// =============================================================================

interface ScenarioDetailsProps {
  scenario: GenerationScenario;
}

const ScenarioDetails: React.FC<ScenarioDetailsProps> = ({ scenario }) => {
  return (
    <div>
      <Descriptions bordered column={2} size="small">
        <Descriptions.Item label="Name" span={2}>
          {scenario.name}
        </Descriptions.Item>
        <Descriptions.Item label="Type">
          <Tag color="blue">{scenario.type}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Pattern">
          <Tag color="green">{scenario.pattern}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Built-in">
          {scenario.isBuiltIn ? 'Yes' : 'No'}
        </Descriptions.Item>
        <Descriptions.Item label="Order Count">
          {scenario.orderCount.toLocaleString()}
        </Descriptions.Item>
        <Descriptions.Item label="Description" span={2}>
          {scenario.description}
        </Descriptions.Item>
        <Descriptions.Item label="Created">
          {scenario.created.toLocaleString()}
        </Descriptions.Item>
        <Descriptions.Item label="Updated">
          {scenario.updated.toLocaleString()}
        </Descriptions.Item>
      </Descriptions>

      {scenario.config && (
        <>
          <Divider />
          <Title level={5}>Configuration</Title>
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="Order Count">
              {scenario.config.orderCount?.toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="Batch Size">
              {scenario.config.batchSize || 'Not set'}
            </Descriptions.Item>
            <Descriptions.Item label="Equipment IDs" span={2}>
              {scenario.config.equipmentDistribution?.equipmentIds?.join(', ') || 'Not set'}
            </Descriptions.Item>
            <Descriptions.Item label="Yard IDs" span={2}>
              {scenario.config.locationDistribution?.yardIds?.join(', ') || 'Not set'}
            </Descriptions.Item>
          </Descriptions>
        </>
      )}

      {scenario.tags.length > 0 && (
        <>
          <Divider />
          <Title level={5}>Tags</Title>
          <div>
            {scenario.tags.map(tag => (
              <Tag key={tag} style={{ marginBottom: 4 }}>
                {tag}
              </Tag>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default GenerationScenarios;