import React from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Typography, Space, Button } from 'antd';
import {
  DashboardOutlined,
  UnorderedListOutlined,
  PlusOutlined,
  BarChartOutlined,
  SettingOutlined,
  MonitorOutlined
} from '@ant-design/icons';

// Import page components
import Dashboard from './components/Dashboard';
import DeviceMonitorSimple from './components/DeviceMonitorSimple';
import DeviceManagement from './components/DeviceManagement';
import OrderManagement from './components/OrderManagement';
import OrderGeneration from './pages/orders/OrderGeneration';
import ECSWorkflow from './components/ECSWorkflow';
import AdvancedConfig from './components/AdvancedConfig';

const { Header, Content, Sider } = Layout;
const { Title } = Typography;

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const menuItems = [
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: 'Main Dashboard',
    },
    {
      key: '/device-monitor',
      icon: <MonitorOutlined />,
      label: 'Device Monitor',
    },
    {
      key: '/device-management',
      icon: <SettingOutlined />,
      label: 'Device Management',
    },
    {
      key: '/order-management',
      icon: <BarChartOutlined />,
      label: 'Order Management',
    },
    {
      key: '/order-generation',
      icon: <PlusOutlined />,
      label: 'Order Generation',
    },
    {
      key: '/ecs-workflow',
      icon: <UnorderedListOutlined />,
      label: 'ECS Workflow',
    },
    {
      key: '/advanced-config',
      icon: <SettingOutlined />,
      label: 'Advanced Config',
    },
  ];


  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ 
        background: '#001529', 
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center'
      }}>
        <Title level={3} style={{ 
          color: 'white', 
          margin: 0,
          marginRight: 'auto'
        }}>
          N4 TOS Frontend
        </Title>
        <Space>
          <Button type="primary" ghost icon={<SettingOutlined />}>
            Settings
          </Button>
        </Space>
      </Header>
      
      <Layout>
        <Sider width={250} theme="light">
          <Menu
            mode="inline"
            selectedKeys={[currentPath]}
            onClick={({ key }) => navigate(key)}
            items={menuItems}
            style={{ height: '100%', borderRight: 0 }}
          />
        </Sider>
        
        <Layout style={{ padding: '24px' }}>
          <Content style={{ 
            background: '#fff', 
            padding: 24, 
            margin: 0, 
            minHeight: 280 
          }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/device-monitor" element={<DeviceMonitorSimple />} />
              <Route path="/device-management" element={<DeviceManagement />} />
              <Route path="/order-management" element={<OrderManagement />} />
              <Route path="/order-generation" element={<OrderGeneration />} />
              <Route path="/ecs-workflow" element={<ECSWorkflow />} />
              <Route path="/advanced-config" element={<AdvancedConfig />} />
            </Routes>
          </Content>
        </Layout>
      </Layout>
    </Layout>
  );
}

export default App
