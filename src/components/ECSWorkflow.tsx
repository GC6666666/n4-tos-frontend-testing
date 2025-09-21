import React from 'react';
import { Card, Typography, Button } from 'antd';
import { UnorderedListOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;

const ECSWorkflow: React.FC = () => {
  return (
    <Card title="ECS Workflow Control" style={{ textAlign: 'center', padding: 60 }}>
      <UnorderedListOutlined style={{ fontSize: 48, color: '#faad14' }} />
      <Title level={3} style={{ marginTop: 16 }}>ECS Workflow</Title>
      <Paragraph>Execute and monitor N4 Part 12 complete business process workflow.</Paragraph>
      <Button type="primary" size="large">Start Workflow</Button>
    </Card>
  );
};

export default ECSWorkflow;