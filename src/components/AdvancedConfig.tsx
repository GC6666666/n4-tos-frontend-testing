import React from 'react';
import { Card, Typography, Button } from 'antd';
import { SettingOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;

const AdvancedConfig: React.FC = () => {
  return (
    <Card title="Advanced Test Configuration" style={{ textAlign: 'center', padding: 60 }}>
      <SettingOutlined style={{ fontSize: 48, color: '#722ed1' }} />
      <Title level={3} style={{ marginTop: 16 }}>Advanced Configuration</Title>
      <Paragraph>Complex parameter configuration, preview analysis and test optimization.</Paragraph>
      <Button type="primary" size="large">Configure Tests</Button>
    </Card>
  );
};

export default AdvancedConfig;