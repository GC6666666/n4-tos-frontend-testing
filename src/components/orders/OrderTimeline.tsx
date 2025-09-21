/**
 * OrderTimeline Component
 * Displays the status history of an order as a visual timeline
 */

import React, { useEffect, useState } from 'react';
import { Timeline, Card, Spin, Alert, Typography, Space, Tag } from 'antd';
import { 
  CheckCircleOutlined, 
  ClockCircleOutlined, 
  LoadingOutlined, 
  StopOutlined, 
  CloseCircleOutlined, 
  ExclamationCircleOutlined 
} from '@ant-design/icons';
import { OrderStatus, OrderTimeline as OrderTimelineType, OrderHistoryEntry } from '../../types/order.types';
import { orderService } from '../../services/orderService';
import OrderStatusBadge from './OrderStatusBadge';

const { Title, Text } = Typography;

interface OrderTimelineProps {
  orderId: number;
  currentStatus?: OrderStatus;
}

const statusIcons = {
  [OrderStatus.ENTERED]: <ClockCircleOutlined className="timeline-icon" />,
  [OrderStatus.WORKING]: <LoadingOutlined className="timeline-icon" />,
  [OrderStatus.COMPLETE]: <CheckCircleOutlined className="timeline-icon" />,
  [OrderStatus.CANCELLED]: <StopOutlined className="timeline-icon" />,
  [OrderStatus.SUSPENDED]: <ExclamationCircleOutlined className="timeline-icon" />,
  [OrderStatus.FAILED]: <CloseCircleOutlined className="timeline-icon" />,
};

const statusColors = {
  [OrderStatus.ENTERED]: 'blue',
  [OrderStatus.WORKING]: 'orange',
  [OrderStatus.COMPLETE]: 'green',
  [OrderStatus.CANCELLED]: 'gray',
  [OrderStatus.SUSPENDED]: 'yellow',
  [OrderStatus.FAILED]: 'red',
};

export const OrderTimeline: React.FC<OrderTimelineProps> = ({
  orderId,
  currentStatus,
}) => {
  const [timeline, setTimeline] = useState<OrderTimelineType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTimeline = async () => {
      try {
        setLoading(true);
        setError(null);
        const timelineData = await orderService.getOrderTimeline(orderId);
        setTimeline(timelineData);
      } catch (err) {
        console.error('Failed to fetch order timeline:', err);
        setError('Failed to load order timeline');
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchTimeline();
    }
  }, [orderId]);

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const createTimelineItems = (history: OrderHistoryEntry[]) => {
    // Sort history by timestamp (newest first for display)
    const sortedHistory = [...history].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return sortedHistory.map((entry, index) => {
      const isLatest = index === 0;
      const icon = statusIcons[entry.newStatus];
      const color = statusColors[entry.newStatus];

      return {
        dot: icon,
        color,
        children: (
          <div className="timeline-item">
            <div className="timeline-header">
              <Space>
                <OrderStatusBadge status={entry.newStatus} size="small" />
                {isLatest && <Tag color="gold" size="small">Current</Tag>}
              </Space>
              <Text type="secondary" className="timeline-time">
                {formatDate(entry.timestamp)}
              </Text>
            </div>
            
            {entry.previousStatus && (
              <div className="timeline-transition">
                <Text type="secondary">
                  Changed from <OrderStatusBadge status={entry.previousStatus} size="small" showIcon={false} />
                  {' '}to <OrderStatusBadge status={entry.newStatus} size="small" showIcon={false} />
                </Text>
              </div>
            )}
            
            {entry.notes && (
              <div className="timeline-notes">
                <Text>{entry.notes}</Text>
              </div>
            )}
            
            {entry.userId && (
              <div className="timeline-user">
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  Updated by: {entry.userId}
                </Text>
              </div>
            )}
          </div>
        ),
      };
    });
  };

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <Spin size="large" />
          <div style={{ marginTop: '12px' }}>
            <Text type="secondary">Loading timeline...</Text>
          </div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Alert
          type="error"
          message="Timeline Error"
          description={error}
          showIcon
        />
      </Card>
    );
  }

  if (!timeline || !timeline.history || timeline.history.length === 0) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <Text type="secondary">No timeline data available</Text>
          {currentStatus && (
            <div style={{ marginTop: '12px' }}>
              <Text>Current Status: </Text>
              <OrderStatusBadge status={currentStatus} />
            </div>
          )}
        </div>
      </Card>
    );
  }

  const timelineItems = createTimelineItems(timeline.history);

  return (
    <Card>
      <Title level={4} style={{ marginBottom: '16px' }}>
        Status Timeline
      </Title>
      
      <Timeline 
        items={timelineItems}
        mode="left"
        style={{ marginTop: '16px' }}
      />
      
      <style jsx>{`
        .timeline-item {
          padding-bottom: 8px;
        }
        
        .timeline-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 4px;
        }
        
        .timeline-time {
          font-size: 12px;
        }
        
        .timeline-transition {
          margin-bottom: 8px;
        }
        
        .timeline-notes {
          margin-bottom: 8px;
          padding: 8px;
          background-color: #f5f5f5;
          border-radius: 4px;
        }
        
        .timeline-user {
          margin-top: 4px;
        }
        
        .timeline-icon {
          font-size: 16px;
        }
      `}</style>
    </Card>
  );
};

export default OrderTimeline;