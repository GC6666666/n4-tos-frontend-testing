/**
 * OrderForm Component for N4 TOS Frontend
 * Reusable form component for creating and editing transport orders
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  Card,
  Row,
  Col,
  Typography,
  Alert,
  Space,
  Tooltip,
  Spin
} from 'antd';
import {
  SaveOutlined,
  ClearOutlined,
  InfoCircleOutlined,
  LoadingOutlined
} from '@ant-design/icons';
import {
  TransportOrder,
  OrderFormData,
  OrderValidationErrors,
} from '../../types/order.types';
import {
  validateFieldRealTime,
  getAntdValidationRules,
  sanitizeOrderFormData,
  validateOrderForm,
  hasValidationErrors
} from './OrderValidation';
import { orderService } from '../../services/orderService';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

export interface OrderFormProps {
  /** Initial order data for editing (undefined for new orders) */
  initialOrder?: TransportOrder;
  /** Whether the form is in loading state */
  loading?: boolean;
  /** Callback when form is submitted successfully */
  onSubmit?: (orderData: OrderFormData) => void;
  /** Callback when form submission fails */
  onError?: (error: string, validationErrors?: OrderValidationErrors) => void;
  /** Callback when form is cancelled */
  onCancel?: () => void;
  /** Whether to show the cancel button */
  showCancel?: boolean;
  /** Custom submit button text */
  submitText?: string;
  /** Whether the form is disabled */
  disabled?: boolean;
}

export const OrderForm: React.FC<OrderFormProps> = ({
  initialOrder,
  loading = false,
  onSubmit,
  onError,
  onCancel,
  showCancel = true,
  submitText = 'Save Order',
  disabled = false
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<OrderValidationErrors>({});
  const [equipmentList, setEquipmentList] = useState<string[]>([]);
  const [yardsList, setYardsList] = useState<string[]>([]);
  const [blocksList, setBlocksList] = useState<string[]>([]);
  const [selectedYard, setSelectedYard] = useState<string>('');
  const [formData, setFormData] = useState<OrderFormData>({});
  const [dataLoading, setDataLoading] = useState(false);

  // Load dropdown data on component mount
  useEffect(() => {
    const loadDropdownData = async () => {
      setDataLoading(true);
      try {
        const [equipment, yards] = await Promise.all([
          orderService.getEquipmentList(),
          orderService.getYardsList()
        ]);
        setEquipmentList(equipment);
        setYardsList(yards);
      } catch (error) {
        console.error('Failed to load dropdown data:', error);
      } finally {
        setDataLoading(false);
      }
    };

    loadDropdownData();
  }, []);

  // Load blocks when yard changes
  useEffect(() => {
    const loadBlocks = async () => {
      if (selectedYard) {
        try {
          const blocks = await orderService.getBlocksForYard(selectedYard);
          setBlocksList(blocks);
        } catch (error) {
          console.error(`Failed to load blocks for yard ${selectedYard}:`, error);
          setBlocksList([]);
        }
      } else {
        setBlocksList([]);
      }
    };

    loadBlocks();
  }, [selectedYard]);

  // Initialize form with initial order data
  useEffect(() => {
    if (initialOrder) {
      const formValues: OrderFormData = {
        toNbr: initialOrder.toNbr,
        equipmentId: initialOrder.equipmentId,
        yardId: initialOrder.yardId,
        blockId: initialOrder.blockId,
        bayNumber: initialOrder.bayNumber,
        cellNumber: initialOrder.cellNumber,
        tierLevel: initialOrder.tierLevel,
        workInstruction: initialOrder.workInstruction,
        priority: initialOrder.priority,
        notes: initialOrder.notes
      };
      
      form.setFieldsValue(formValues);
      setFormData(formValues);
      
      if (initialOrder.yardId) {
        setSelectedYard(initialOrder.yardId);
      }
    }
  }, [initialOrder, form]);

  // Real-time field validation
  const handleFieldChange = useCallback((changedFields: any[], allFields: any[]) => {
    const newFormData: OrderFormData = {};
    allFields.forEach(field => {
      newFormData[field.name[0] as keyof OrderFormData] = field.value;
    });
    setFormData(newFormData);

    // Validate changed fields
    const newErrors: OrderValidationErrors = { ...validationErrors };
    changedFields.forEach(field => {
      const fieldName = field.name[0];
      const error = validateFieldRealTime(fieldName, field.value, newFormData);
      if (error) {
        newErrors[fieldName as keyof OrderValidationErrors] = error;
      } else {
        delete newErrors[fieldName as keyof OrderValidationErrors];
      }
    });
    
    setValidationErrors(newErrors);
  }, [validationErrors]);

  // Handle yard selection change
  const handleYardChange = (yardId: string) => {
    setSelectedYard(yardId);
    // Clear block selection when yard changes
    form.setFieldValue('blockId', undefined);
  };

  // Handle form submission
  const handleSubmit = async (values: OrderFormData) => {
    if (disabled || submitting) return;

    setSubmitting(true);
    try {
      // Sanitize and validate form data
      const sanitizedData = sanitizeOrderFormData(values);
      const errors = validateOrderForm(sanitizedData);
      
      if (hasValidationErrors(errors)) {
        setValidationErrors(errors);
        onError?.('Please fix the validation errors', errors);
        return;
      }

      // Clear any previous validation errors
      setValidationErrors({});
      
      // Call the submit callback
      onSubmit?.(sanitizedData);
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit form';
      console.error('Form submission error:', error);
      onError?.(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle form reset
  const handleReset = () => {
    form.resetFields();
    setValidationErrors({});
    setSelectedYard('');
    setFormData({});
    if (initialOrder?.yardId) {
      setSelectedYard(initialOrder.yardId);
    }
  };

  const isLoading = loading || submitting || dataLoading;

  return (
    <Card 
      title={
        <Space>
          <Title level={4} style={{ margin: 0 }}>
            {initialOrder ? 'Edit Transport Order' : 'Create New Transport Order'}
          </Title>
          {isLoading && <Spin indicator={<LoadingOutlined spin />} />}
        </Space>
      }
      style={{ maxWidth: '800px', margin: '0 auto' }}
    >
      {/* Validation errors summary */}
      {hasValidationErrors(validationErrors) && (
        <Alert
          type="error"
          message="Please fix the following errors:"
          description={
            <ul style={{ margin: 0, paddingLeft: '20px' }}>
              {Object.entries(validationErrors).map(([field, error]) => (
                <li key={field}>{error}</li>
              ))}
            </ul>
          }
          style={{ marginBottom: 16 }}
          showIcon
        />
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        onFieldsChange={handleFieldChange}
        disabled={disabled || isLoading}
        requiredMark="optional"
      >
        <Row gutter={16}>
          {/* Order Number */}
          <Col xs={24} md={12}>
            <Form.Item
              label={
                <Space>
                  Order Number
                  <Tooltip title="Unique identifier for the transport order">
                    <InfoCircleOutlined />
                  </Tooltip>
                </Space>
              }
              name="toNbr"
              rules={getAntdValidationRules('toNbr')}
              validateStatus={validationErrors.toNbr ? 'error' : ''}
              help={validationErrors.toNbr}
            >
              <Input
                placeholder="Enter order number (e.g., TO-2024-001)"
                maxLength={50}
                showCount
              />
            </Form.Item>
          </Col>

          {/* Equipment ID */}
          <Col xs={24} md={12}>
            <Form.Item
              label={
                <Space>
                  Equipment ID
                  <Tooltip title="Equipment assigned to handle this order">
                    <InfoCircleOutlined />
                  </Tooltip>
                </Space>
              }
              name="equipmentId"
              rules={getAntdValidationRules('equipmentId')}
              validateStatus={validationErrors.equipmentId ? 'error' : ''}
              help={validationErrors.equipmentId}
            >
              <Select
                placeholder="Select equipment"
                showSearch
                loading={dataLoading}
                filterOption={(input, option) =>
                  (option?.children as string)?.toLowerCase().includes(input.toLowerCase())
                }
              >
                {equipmentList.map(equipment => (
                  <Option key={equipment} value={equipment}>
                    {equipment}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          {/* Yard ID */}
          <Col xs={24} md={8}>
            <Form.Item
              label="Yard ID"
              name="yardId"
              rules={getAntdValidationRules('yardId')}
              validateStatus={validationErrors.yardId ? 'error' : ''}
              help={validationErrors.yardId}
            >
              <Select
                placeholder="Select yard"
                onChange={handleYardChange}
                loading={dataLoading}
              >
                {yardsList.map(yard => (
                  <Option key={yard} value={yard}>
                    {yard}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>

          {/* Block ID */}
          <Col xs={24} md={8}>
            <Form.Item
              label="Block ID"
              name="blockId"
              rules={getAntdValidationRules('blockId')}
              validateStatus={validationErrors.blockId ? 'error' : ''}
              help={validationErrors.blockId}
            >
              <Select
                placeholder="Select block"
                disabled={!selectedYard}
                loading={selectedYard && blocksList.length === 0}
              >
                {blocksList.map(block => (
                  <Option key={block} value={block}>
                    {block}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>

          {/* Priority */}
          <Col xs={24} md={8}>
            <Form.Item
              label={
                <Space>
                  Priority
                  <Tooltip title="Order priority (1-10, higher number = higher priority)">
                    <InfoCircleOutlined />
                  </Tooltip>
                </Space>
              }
              name="priority"
              rules={getAntdValidationRules('priority')}
              validateStatus={validationErrors.priority ? 'error' : ''}
              help={validationErrors.priority}
            >
              <InputNumber
                min={1}
                max={10}
                placeholder="Priority (1-10)"
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          {/* Bay Number */}
          <Col xs={24} md={8}>
            <Form.Item
              label="Bay Number"
              name="bayNumber"
              rules={getAntdValidationRules('bayNumber')}
              validateStatus={validationErrors.bayNumber ? 'error' : ''}
              help={validationErrors.bayNumber}
            >
              <InputNumber
                min={1}
                max={99}
                placeholder="Bay (1-99)"
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>

          {/* Cell Number */}
          <Col xs={24} md={8}>
            <Form.Item
              label="Cell Number"
              name="cellNumber"
              rules={getAntdValidationRules('cellNumber')}
              validateStatus={validationErrors.cellNumber ? 'error' : ''}
              help={validationErrors.cellNumber}
            >
              <InputNumber
                min={1}
                max={20}
                placeholder="Cell (1-20)"
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>

          {/* Tier Level */}
          <Col xs={24} md={8}>
            <Form.Item
              label="Tier Level"
              name="tierLevel"
              rules={getAntdValidationRules('tierLevel')}
              validateStatus={validationErrors.tierLevel ? 'error' : ''}
              help={validationErrors.tierLevel}
            >
              <InputNumber
                min={1}
                max={10}
                placeholder="Tier (1-10)"
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
        </Row>

        {/* Work Instruction */}
        <Form.Item
          label="Work Instruction"
          name="workInstruction"
          rules={getAntdValidationRules('workInstruction')}
          validateStatus={validationErrors.workInstruction ? 'error' : ''}
          help={validationErrors.workInstruction}
        >
          <TextArea
            placeholder="Enter detailed work instructions..."
            maxLength={500}
            showCount
            rows={3}
          />
        </Form.Item>

        {/* Notes */}
        <Form.Item
          label="Notes"
          name="notes"
          rules={getAntdValidationRules('notes')}
          validateStatus={validationErrors.notes ? 'error' : ''}
          help={validationErrors.notes}
        >
          <TextArea
            placeholder="Additional notes or comments..."
            maxLength={1000}
            showCount
            rows={3}
          />
        </Form.Item>

        {/* Form Actions */}
        <Form.Item style={{ marginBottom: 0 }}>
          <Space>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              disabled={disabled || isLoading}
              icon={<SaveOutlined />}
            >
              {submitText}
            </Button>
            
            <Button
              onClick={handleReset}
              disabled={disabled || isLoading}
              icon={<ClearOutlined />}
            >
              Reset
            </Button>
            
            {showCancel && (
              <Button
                onClick={onCancel}
                disabled={disabled || isLoading}
              >
                Cancel
              </Button>
            )}
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default OrderForm;