/**
 * OrderDetail Page
 * Comprehensive view of a single transport order with all details, timeline, and audit trail
 */

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Card, 
  Row, 
  Col, 
  Typography, 
  Space, 
  Button, 
  Descriptions, 
  Divider, 
  Spin, 
  Alert,
  Tabs,
  Tag,
  Breadcrumb,
  message,
  Modal,
} from 'antd';
import { 
  ArrowLeftOutlined, 
  EditOutlined, 
  DeleteOutlined, 
  StopOutlined,
  HomeOutlined,
  FileTextOutlined,
  HistoryOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { TransportOrder, OrderStatus } from '../../types/order.types';
import { orderService } from '../../services/orderService';
import OrderStatusBadge from '../../components/orders/OrderStatusBadge';
import OrderTimeline from '../../components/orders/OrderTimeline';
import OrderAuditTrail from '../../components/orders/OrderAuditTrail';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

export const OrderDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [order, setOrder] = useState<TransportOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const orderId = id ? parseInt(id, 10) : null;

  useEffect(() => {
    const fetchOrder = async () => {
      if (!orderId) {
        setError('Invalid order ID');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const orderData = await orderService.getOrder(orderId);
        setOrder(orderData);
      } catch (err) {
        console.error('Failed to fetch order:', err);
        setError('Failed to load order details');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  const handleBack = () => {
    navigate('/orders');
  };

  const handleEdit = () => {
    if (order) {
      navigate(`/orders/${order.toGkey}/edit`);
    }
  };

  const handleCancel = async () => {
    if (!order) return;

    Modal.confirm({
      title: 'Cancel Order',
      content: 'Are you sure you want to cancel this order? This action cannot be undone.',
      okText: 'Yes, Cancel Order',
      okType: 'danger',
      cancelText: 'No',
      onOk: async () => {
        try {
          setActionLoading('cancel');
          const response = await orderService.cancelOrder(order.toGkey, 'Cancelled by user');
          
          if (response.success) {
            message.success('Order cancelled successfully');
            setOrder(prev => prev ? { ...prev, toStatus: OrderStatus.CANCELLED } : null);
          } else {
            message.error(response.error || 'Failed to cancel order');
          }
        } catch (err) {
          console.error('Failed to cancel order:', err);
          message.error('Failed to cancel order');
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const handleDelete = async () => {
    if (!order) return;

    Modal.confirm({
      title: 'Delete Order',
      content: 'Are you sure you want to delete this order? This action cannot be undone.',
      okText: 'Yes, Delete',
      okType: 'danger',
      cancelText: 'No',
      onOk: async () => {
        try {
          setActionLoading('delete');
          const response = await orderService.deleteOrder(order.toGkey);
          
          if (response.success) {
            message.success('Order deleted successfully');
            navigate('/orders');
          } else {
            message.error(response.error || 'Failed to delete order');
          }
        } catch (err) {
          console.error('Failed to delete order:', err);
          message.error('Failed to delete order');
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const formatDate = (date?: Date) => {
    if (!date) return '-';
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculateDuration = (start?: Date, end?: Date) => {
    if (!start || !end) return '-';
    
    const diffMs = new Date(end).getTime() - new Date(start).getTime();
    const diffMinutes = Math.floor(diffMs / 60000);
    
    if (diffMinutes < 60) {
      return `${diffMinutes} minutes`;
    }
    
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return `${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
        <div style={{ marginTop: '16px' }}>
          <Text type="secondary">Loading order details...</Text>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div style={{ padding: '20px' }}>
        <Alert
          type="error"
          message="Order Not Found"
          description={error || 'The requested order could not be found.'}
          showIcon
          action={
            <Button onClick={handleBack}>
              Back to Orders
            </Button>
          }
        />
      </div>
    );
  }

  const canCancel = order.toStatus === OrderStatus.ENTERED || order.toStatus === OrderStatus.WORKING;
  const canEdit = order.toStatus !== OrderStatus.COMPLETE && order.toStatus !== OrderStatus.CANCELLED;
  const canDelete = order.toStatus === OrderStatus.ENTERED || order.toStatus === OrderStatus.CANCELLED;

  return (
    <div style={{ padding: '20px' }}>
      {/* Breadcrumb */}
      <Breadcrumb style={{ marginBottom: '16px' }}>
        <Breadcrumb.Item>
          <HomeOutlined />
        </Breadcrumb.Item>
        <Breadcrumb.Item>
          <a onClick={handleBack}>Orders</a>
        </Breadcrumb.Item>
        <Breadcrumb.Item>Order #{order.toNbr}</Breadcrumb.Item>
      </Breadcrumb>

      {/* Header */}
      <Row justify="space-between" align="middle" style={{ marginBottom: '24px' }}>
        <Col>
          <Space direction="vertical" size={4}>
            <Title level={2} style={{ margin: 0 }}>
              Order #{order.toNbr}
            </Title>
            <Space>
              <OrderStatusBadge status={order.toStatus} />
              <Text type="secondary">ID: {order.toGkey}</Text>
              <Text type="secondary">Version: {order.toVersion}</Text>
            </Space>
          </Space>
        </Col>
        <Col>
          <Space>
            <Button 
              icon={<ArrowLeftOutlined />} 
              onClick={handleBack}
            >
              Back
            </Button>
            {canEdit && (
              <Button 
                type="primary" 
                icon={<EditOutlined />} 
                onClick={handleEdit}
              >
                Edit
              </Button>
            )}
            {canCancel && (
              <Button 
                danger 
                icon={<StopOutlined />} 
                onClick={handleCancel}
                loading={actionLoading === 'cancel'}
              >
                Cancel
              </Button>
            )}
            {canDelete && (
              <Button 
                danger 
                type="primary" 
                icon={<DeleteOutlined />} 
                onClick={handleDelete}
                loading={actionLoading === 'delete'}
              >
                Delete
              </Button>
            )}
          </Space>
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        {/* Main Content */}
        <Col xs={24} lg={16}>
          <Tabs defaultActiveKey="details" type="card">
            <TabPane 
              tab={
                <span>
                  <FileTextOutlined />
                  Order Details
                </span>
              } 
              key="details"
            >
              <Card>
                <Descriptions 
                  title="Basic Information" 
                  bordered 
                  column={{ xs: 1, sm: 1, md: 2 }}
                  size="small"
                >
                  <Descriptions.Item label="Order Number" span={2}>
                    <Text strong>{order.toNbr}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Status">
                    <OrderStatusBadge status={order.toStatus} />
                  </Descriptions.Item>
                  <Descriptions.Item label="Priority">
                    {order.priority ? (
                      <Tag color={order.priority > 5 ? 'red' : order.priority > 3 ? 'orange' : 'green'}>
                        {order.priority}
                      </Tag>
                    ) : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Equipment">
                    {order.equipmentId ? (
                      <Tag color="blue">{order.equipmentId}</Tag>
                    ) : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Yard">
                    {order.yardId || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Block">
                    {order.blockId || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Bay">
                    {order.bayNumber || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Cell">
                    {order.cellNumber || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Tier">
                    {order.tierLevel || '-'}
                  </Descriptions.Item>
                </Descriptions>

                <Divider />

                <Descriptions 
                  title="Timing Information" 
                  bordered 
                  column={{ xs: 1, sm: 1, md: 2 }}
                  size="small"
                >
                  <Descriptions.Item label="Created">
                    {formatDate(order.created)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Last Updated">
                    {formatDate(order.updated)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Started">
                    {formatDate(order.startedAt)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Completed">
                    {formatDate(order.completedAt)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Estimated Time">
                    {order.estimatedTime ? `${order.estimatedTime} minutes` : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Actual Time">
                    {order.actualTime ? `${order.actualTime} minutes` : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Total Duration" span={2}>
                    {calculateDuration(order.startedAt, order.completedAt)}
                  </Descriptions.Item>
                </Descriptions>

                {order.workInstruction && (
                  <>
                    <Divider />
                    <Descriptions title="Work Instructions" bordered size="small">
                      <Descriptions.Item label="Instructions" span={3}>
                        <Text>{order.workInstruction}</Text>
                      </Descriptions.Item>
                    </Descriptions>
                  </>
                )}

                {order.notes && (
                  <>
                    <Divider />
                    <Descriptions title="Notes" bordered size="small">
                      <Descriptions.Item label="Notes" span={3}>
                        <Text>{order.notes}</Text>
                      </Descriptions.Item>
                    </Descriptions>
                  </>
                )}
              </Card>
            </TabPane>

            <TabPane 
              tab={
                <span>
                  <HistoryOutlined />
                  Audit Trail
                </span>
              } 
              key="audit"
            >
              <OrderAuditTrail orderId={order.toGkey} />
            </TabPane>
          </Tabs>
        </Col>

        {/* Sidebar */}
        <Col xs={24} lg={8}>
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {/* Quick Status */}
            <Card size="small" title="Quick Status">
              <Space direction="vertical" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text>Current Status:</Text>
                  <OrderStatusBadge status={order.toStatus} size="small" />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text>Version:</Text>
                  <Text>{order.toVersion}</Text>
                </div>
                {order.priority && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Text>Priority:</Text>
                    <Tag color={order.priority > 5 ? 'red' : order.priority > 3 ? 'orange' : 'green'}>
                      {order.priority}
                    </Tag>
                  </div>
                )}
              </Space>
            </Card>

            {/* Timeline */}
            <OrderTimeline orderId={order.toGkey} currentStatus={order.toStatus} />
          </Space>
        </Col>
      </Row>
    </div>
  );
};

export default OrderDetail;