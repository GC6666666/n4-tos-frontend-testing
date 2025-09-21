/**
 * EditOrder Page Component for N4 TOS Frontend
 * Page for editing existing transport orders
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  PageHeader,
  Breadcrumb,
  message,
  Spin,
  Result,
  Button,
  Alert,
  Space,
  Tag
} from 'antd';
import {
  HomeOutlined,
  EditOutlined,
  ArrowLeftOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons';
import { OrderForm } from '../../components/orders/OrderForm';
import { TransportOrder, OrderFormData, OrderValidationErrors, OrderStatus } from '../../types/order.types';
import { orderService } from '../../services/orderService';

export const EditOrder: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [order, setOrder] = useState<TransportOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  const orderId = id ? parseInt(id, 10) : null;

  // Load order data on component mount
  useEffect(() => {
    const loadOrder = async () => {
      if (!orderId) {
        setError('Invalid order ID');
        setInitialLoading(false);
        return;
      }

      setInitialLoading(true);
      try {
        const orderData = await orderService.getOrder(orderId);
        setOrder(orderData);
        setError(null);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load order';
        setError(errorMessage);
        message.error(errorMessage);
      } finally {
        setInitialLoading(false);
      }
    };

    loadOrder();
  }, [orderId]);

  // Handle successful form submission
  const handleSubmit = async (orderData: OrderFormData) => {
    if (!orderId) {
      message.error('Invalid order ID');
      return;
    }

    setLoading(true);
    try {
      const result = await orderService.updateOrder(orderId, orderData);
      
      if (result.success && result.order) {
        setOrder(result.order);
        setSuccess(true);
        message.success('Transport order updated successfully!');
      } else {
        message.error(result.error || 'Failed to update order');
        if (result.validationErrors) {
          handleError(result.error || 'Validation failed', result.validationErrors);
        }
      }
    } catch (error) {
      console.error('Failed to update order:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to update order';
      message.error(errorMessage);
      handleError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle form submission errors
  const handleError = (error: string, validationErrors?: OrderValidationErrors) => {
    console.error('Update order error:', error, validationErrors);
    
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
    navigate(`/orders/${orderId}`);
  };

  // Handle navigation back to orders list
  const handleBackToList = () => {
    navigate('/orders');
  };

  // Handle viewing the order details
  const handleViewOrder = () => {
    navigate(`/orders/${orderId}`);
  };

  // Handle editing another order
  const handleEditAnother = () => {
    setSuccess(false);
    navigate('/orders');
  };

  // Get order status color
  const getStatusColor = (status: OrderStatus): string => {
    switch (status) {
      case OrderStatus.ENTERED:
        return 'blue';
      case OrderStatus.WORKING:
        return 'orange';
      case OrderStatus.COMPLETE:
        return 'green';
      case OrderStatus.CANCELLED:
        return 'red';
      case OrderStatus.SUSPENDED:
        return 'purple';
      case OrderStatus.FAILED:
        return 'red';
      default:
        return 'default';
    }
  };

  // Check if order can be edited
  const canEditOrder = (orderStatus: OrderStatus): boolean => {
    return orderStatus === OrderStatus.ENTERED || orderStatus === OrderStatus.SUSPENDED;
  };

  // Show error result if order loading failed
  if (!initialLoading && error) {
    return (
      <div style={{ padding: '24px' }}>
        <Breadcrumb style={{ marginBottom: '24px' }}>
          <Breadcrumb.Item href="/">
            <HomeOutlined />
          </Breadcrumb.Item>
          <Breadcrumb.Item href="/orders">Orders</Breadcrumb.Item>
          <Breadcrumb.Item>Edit Order</Breadcrumb.Item>
        </Breadcrumb>

        <Result
          status="error"
          title="Failed to Load Order"
          subTitle={error}
          icon={<ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />}
          extra={[
            <Button type="primary" key="back" onClick={handleBackToList}>
              Back to Orders List
            </Button>,
          ]}
        />
      </div>
    );
  }

  // Show success result after order update
  if (success) {
    return (
      <div style={{ padding: '24px' }}>
        <Breadcrumb style={{ marginBottom: '24px' }}>
          <Breadcrumb.Item href="/">
            <HomeOutlined />
          </Breadcrumb.Item>
          <Breadcrumb.Item href="/orders">Orders</Breadcrumb.Item>
          <Breadcrumb.Item>Edit Order</Breadcrumb.Item>
          <Breadcrumb.Item>Success</Breadcrumb.Item>
        </Breadcrumb>

        <Result
          status="success"
          title="Transport Order Updated Successfully!"
          subTitle={`Order #${orderId} has been updated with the new information.`}
          icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
          extra={[
            <Button type="primary" key="view" onClick={handleViewOrder}>
              View Order Details
            </Button>,
            <Button key="another" onClick={handleEditAnother}>
              Edit Another Order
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
        <Breadcrumb.Item href={`/orders/${orderId}`}>
          Order #{orderId}
        </Breadcrumb.Item>
        <Breadcrumb.Item>Edit</Breadcrumb.Item>
      </Breadcrumb>

      {/* Page Header */}
      <PageHeader
        onBack={() => navigate(`/orders/${orderId}`)}
        title={`Edit Transport Order #${orderId}`}
        subTitle={
          order ? (
            <Space>
              <span>Status:</span>
              <Tag color={getStatusColor(order.toStatus)}>
                {order.toStatus}
              </Tag>
              {order.toNbr && <span>• Order Number: {order.toNbr}</span>}
            </Space>
          ) : (
            'Loading order details...'
          )
        }
        extra={[
          <Button
            key="back"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(`/orders/${orderId}`)}
          >
            Back to Order
          </Button>
        ]}
        style={{ marginBottom: '24px', padding: 0 }}
      />

      {/* Order status warning */}
      {order && !canEditOrder(order.toStatus) && (
        <Alert
          type="warning"
          message="Order Cannot Be Edited"
          description={`Orders with status "${order.toStatus}" cannot be edited. Only orders with status "ENTERED" or "SUSPENDED" can be modified.`}
          showIcon
          style={{ marginBottom: '24px' }}
        />
      )}

      {/* Loading Spinner */}
      <Spin spinning={initialLoading || loading} tip={initialLoading ? "Loading order..." : "Updating order..."}>
        <div style={{ minHeight: '200px' }}>
          {/* Order Form */}
          {order && (
            <OrderForm
              initialOrder={order}
              loading={loading}
              onSubmit={handleSubmit}
              onError={handleError}
              onCancel={handleCancel}
              showCancel={true}
              submitText="Update Order"
              disabled={!canEditOrder(order.toStatus)}
            />
          )}
        </div>
      </Spin>
    </div>
  );
};

export default EditOrder;