import React from 'react';
import { Card, Row, Col, Typography, Space, Button } from 'antd';

const { Title, Paragraph } = Typography;

const Dashboard: React.FC = () => {
  return (
    <div>
      <Title level={2}>N4 TOS Frontend Interface</Title>
      <Paragraph>
        Welcome to the N4 Terminal Operating System Frontend Interface. 
        This advanced dashboard provides comprehensive order management, 
        real-time monitoring, and automated generation capabilities.
      </Paragraph>
      
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col span={8}>
          <Card 
            title="Order Management" 
            extra={<Button type="primary" size="small">View All</Button>}
            hoverable
          >
            <p>Create, edit, and manage transport orders with real-time status tracking.</p>
          </Card>
        </Col>
        <Col span={8}>
          <Card 
            title="Automated Generation" 
            extra={<Button type="primary" size="small">Start Wizard</Button>}
            hoverable
          >
            <p>Generate multiple orders using predefined scenarios and custom configurations.</p>
          </Card>
        </Col>
        <Col span={8}>
          <Card 
            title="Equipment Monitoring" 
            extra={<Button type="primary" size="small">Monitor</Button>}
            hoverable
          >
            <p>Real-time equipment status monitoring with 500ms update frequency.</p>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card title="Quick Statistics" size="small">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total Orders:</span>
                <strong>1,247</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Active Orders:</span>
                <strong style={{ color: '#52c41a' }}>89</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Equipment Online:</span>
                <strong style={{ color: '#1890ff' }}>12/15</strong>
              </div>
            </Space>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="System Status" size="small">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>API Connection:</span>
                <strong style={{ color: '#52c41a' }}>Connected</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Database:</span>
                <strong style={{ color: '#52c41a' }}>Online</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Last Update:</span>
                <strong>{new Date().toLocaleTimeString()}</strong>
              </div>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;