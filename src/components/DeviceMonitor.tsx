import React from 'react';
import { Card, Typography, Button } from 'antd';
import { MonitorOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;

const DeviceMonitor: React.FC = () => {
  return (
    <Card title="Equipment Monitoring" style={{ textAlign: 'center', padding: 60 }}>
      <MonitorOutlined style={{ fontSize: 48, color: '#1890ff' }} />
      <Title level={3} style={{ marginTop: 16 }}>Equipment Monitor</Title>
      <Paragraph>Real-time equipment monitoring dashboard with 500ms update frequency.</Paragraph>
      <Button type="primary" size="large">Start Monitoring</Button>
    </Card>
  );
};

export default DeviceMonitor;