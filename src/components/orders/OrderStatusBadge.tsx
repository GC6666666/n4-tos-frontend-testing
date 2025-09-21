/**
 * OrderStatusBadge Component
 * Displays order status with appropriate color coding and styling
 */

import React from 'react';
import { Badge, Tag } from 'antd';
import { 
  CheckCircleOutlined, 
  ClockCircleOutlined, 
  LoadingOutlined, 
  StopOutlined, 
  CloseCircleOutlined, 
  ExclamationCircleOutlined 
} from '@ant-design/icons';
import { OrderStatus } from '../../types/order.types';

interface OrderStatusBadgeProps {
  status: OrderStatus;
  size?: 'small' | 'default';
  showIcon?: boolean;
  showDot?: boolean;
}

const statusConfig = {
  [OrderStatus.ENTERED]: {
    color: 'blue',
    icon: <ClockCircleOutlined />,
    text: 'Entered',
    dotStatus: 'processing' as const,
  },
  [OrderStatus.WORKING]: {
    color: 'orange',
    icon: <LoadingOutlined spin />,
    text: 'Working',
    dotStatus: 'warning' as const,
  },
  [OrderStatus.COMPLETE]: {
    color: 'green',
    icon: <CheckCircleOutlined />,
    text: 'Complete',
    dotStatus: 'success' as const,
  },
  [OrderStatus.CANCELLED]: {
    color: 'default',
    icon: <StopOutlined />,
    text: 'Cancelled',
    dotStatus: 'default' as const,
  },
  [OrderStatus.SUSPENDED]: {
    color: 'yellow',
    icon: <ExclamationCircleOutlined />,
    text: 'Suspended',
    dotStatus: 'warning' as const,
  },
  [OrderStatus.FAILED]: {
    color: 'red',
    icon: <CloseCircleOutlined />,
    text: 'Failed',
    dotStatus: 'error' as const,
  },
};

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({
  status,
  size = 'default',
  showIcon = true,
  showDot = false,
}) => {
  const config = statusConfig[status];
  
  if (!config) {
    return (
      <Tag color="default" size={size}>
        Unknown
      </Tag>
    );
  }

  if (showDot) {
    return (
      <Badge 
        status={config.dotStatus} 
        text={config.text}
      />
    );
  }

  return (
    <Tag 
      color={config.color} 
      size={size}
      icon={showIcon ? config.icon : undefined}
    >
      {config.text}
    </Tag>
  );
};

export default OrderStatusBadge;