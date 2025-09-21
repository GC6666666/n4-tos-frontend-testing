import React from 'react';
import { Card, Typography, Button } from 'antd';
import { BarChartOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;

const OrderManagement: React.FC = () => {
  return (
    <Card title="Order Management" style={{ textAlign: 'center', padding: 60 }}>
      <BarChartOutlined style={{ fontSize: 48, color: '#1890ff' }} />
      <Title level={3} style={{ marginTop: 16 }}>Order Management</Title>
      <Paragraph>Create, edit, and manage transport orders with real-time status tracking.</Paragraph>
      <Button type="primary" size="large">Manage Orders</Button>
    </Card>
  );
};

export default OrderManagement;