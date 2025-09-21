/**
 * CreateOrder Page Component for N4 TOS Frontend
 * Page for creating new transport orders
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PageHeader,
  Breadcrumb,
  message,
  Spin,
  Result,
  Button,
  Space
} from 'antd';
import {
  HomeOutlined,
  PlusOutlined,
  ArrowLeftOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import { OrderForm } from '../../components/orders/OrderForm';
import { OrderFormData, OrderValidationErrors } from '../../types/order.types';
import { orderService } from '../../services/orderService';

export const CreateOrder: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);

  // Handle successful form submission
  const handleSubmit = async (orderData: OrderFormData) => {
    setLoading(true);
    try {
      const result = await orderService.createOrder(orderData);
      
      if (result.success && result.order) {
        setCreatedOrderId(result.order.toGkey);
        setSuccess(true);
        message.success('Transport order created successfully!');
      } else {
        message.error(result.error || 'Failed to create order');
        if (result.validationErrors) {
          handleError(result.error || 'Validation failed', result.validationErrors);
        }
      }
    } catch (error) {
      console.error('Failed to create order:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create order';
      message.error(errorMessage);
      handleError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle form submission errors
  const handleError = (error: string, validationErrors?: OrderValidationErrors) => {
    console.error('Create order error:', error, validationErrors);
    
    // Show validation errors
    if (validationErrors && Object.keys(validationErrors).length > 0) {
      const errorMessages = Object.entries(validationErrors)
        .map(([field, message]) => `${field}: ${message}`)
        .join('\n');
      
      message.error({
        content: `Validation errors:\n${errorMessages}`,
        duration: 5,
      });
    }
  };

  // Handle form cancellation
  const handleCancel = () => {
    navigate('/orders');
  };

  // Handle navigation back to orders list
  const handleBackToList = () => {
    navigate('/orders');
  };

  // Handle creating another order
  const handleCreateAnother = () => {
    setSuccess(false);
    setCreatedOrderId(null);
  };

  // Handle viewing the created order
  const handleViewOrder = () => {
    if (createdOrderId) {
      navigate(`/orders/${createdOrderId}`);
    }
  };

  // Show success result after order creation
  if (success) {
    return (
      <div style={{ padding: '24px' }}>
        <Breadcrumb style={{ marginBottom: '24px' }}>
          <Breadcrumb.Item href="/">
            <HomeOutlined />
          </Breadcrumb.Item>
          <Breadcrumb.Item href="/orders">Orders</Breadcrumb.Item>
          <Breadcrumb.Item>Create Order</Breadcrumb.Item>
          <Breadcrumb.Item>Success</Breadcrumb.Item>
        </Breadcrumb>

        <Result
          status="success"
          title="Transport Order Created Successfully!"
          subTitle={`Order ${createdOrderId ? `#${createdOrderId}` : ''} has been created and is ready for processing.`}
          icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
          extra={[
            <Button type="primary" key="view" onClick={handleViewOrder}>
              View Order Details
            </Button>,
            <Button key="another" onClick={handleCreateAnother}>
              Create Another Order
            </Button>,
            <Button key="list" onClick={handleBackToList}>
              Back to Orders List
            </Button>,
          ]}
        />
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      {/* Breadcrumb Navigation */}
      <Breadcrumb style={{ marginBottom: '24px' }}>
        <Breadcrumb.Item href="/">
          <HomeOutlined />
        </Breadcrumb.Item>
        <Breadcrumb.Item href="/orders">Orders</Breadcrumb.Item>
        <Breadcrumb.Item>Create Order</Breadcrumb.Item>
      </Breadcrumb>

      {/* Page Header */}
      <PageHeader
        onBack={() => navigate('/orders')}
        title="Create New Transport Order"
        subTitle="Fill in the order details below to create a new transport order"
        extra={[
          <Button
            key="back"
            icon={<ArrowLeftOutlined />}
            onClick={handleBackToList}
          >
            Back to Orders
          </Button>
        ]}
        style={{ marginBottom: '24px', padding: 0 }}
      />

      {/* Loading Spinner */}
      <Spin spinning={loading} tip="Creating order...">
        <div style={{ minHeight: '200px' }}>
          {/* Order Form */}
          <OrderForm
            loading={loading}
            onSubmit={handleSubmit}
            onError={handleError}
            onCancel={handleCancel}
            showCancel={true}
            submitText="Create Order"
          />
        </div>
      </Spin>
    </div>
  );
};

export default CreateOrder;