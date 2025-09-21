import React from 'react';
import { Card, Typography, Button } from 'antd';
import { SettingOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;

const DeviceManagement: React.FC = () => {
  return (
    <Card title="Device Management" style={{ textAlign: 'center', padding: 60 }}>
      <SettingOutlined style={{ fontSize: 48, color: '#52c41a' }} />
      <Title level={3} style={{ marginTop: 16 }}>Device Management</Title>
      <Paragraph>Register, configure and manage test equipment lifecycle.</Paragraph>
      <Button type="primary" size="large">Manage Devices</Button>
    </Card>
  );
};

export default DeviceManagement;