import React, { useState, useEffect, useCallback } from 'react';
import { 
  Card, 
  Typography, 
  Button, 
  Table, 
  Badge, 
  Row, 
  Col, 
  Statistic, 
  Alert,
  Switch,
  Space,
  Tooltip,
  message 
} from 'antd';
import { 
  MonitorOutlined, 
  PlayCircleOutlined, 
  PauseCircleOutlined,
  ReloadOutlined,
  WarningOutlined 
} from '@ant-design/icons';
import { equipmentService, EquipmentStatus } from '../services/equipmentService';
import { healthService, HealthStatus } from '../services/healthService';

const { Title, Text } = Typography;

interface MonitoringStats {
  total: number;
  available: number;
  working: number;
  maintenance: number;
  error: number;
  offline: number;
}

const DeviceMonitorReal: React.FC = () => {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [equipment, setEquipment] = useState<EquipmentStatus[]>([]);
  const [stats, setStats] = useState<MonitoringStats>({
    total: 0,
    available: 0,
    working: 0,
    maintenance: 0,
    error: 0,
    offline: 0
  });
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
  const [lastUpdate, setLastUpdate] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Calculate statistics from equipment data
  const calculateStats = useCallback((equipmentList: EquipmentStatus[]): MonitoringStats => {
    const stats = {
      total: equipmentList.length,
      available: 0,
      working: 0,
      maintenance: 0,
      error: 0,
      offline: 0,
    };

    equipmentList.forEach(eq => {
      stats[eq.status.toLowerCase() as keyof Omit<MonitoringStats, 'total'>]++;
    });

    return stats;
  }, []);

  // Handle equipment updates from real-time monitoring
  const handleEquipmentUpdate = useCallback((equipmentList: EquipmentStatus[]) => {
    setEquipment(equipmentList);
    setStats(calculateStats(equipmentList));
    setLastUpdate(new Date().toLocaleTimeString());
    setError(null);
  }, [calculateStats]);

  // Handle health updates
  const handleHealthUpdate = useCallback((health: HealthStatus) => {
    setHealthStatus(health);
  }, []);

  // Start monitoring
  const startMonitoring = async () => {
    try {
      setLoading(true);
      setError(null);

      // Initial data fetch
      const response = await equipmentService.getAllEquipmentStatus();
      handleEquipmentUpdate(response.equipment);

      // Start real-time monitoring
      equipmentService.startRealTimeMonitoring();
      const unsubscribeEquipment = equipmentService.subscribe(handleEquipmentUpdate);

      // Start health monitoring
      healthService.startHealthMonitoring(10000); // 10 second intervals
      const unsubscribeHealth = healthService.subscribeToHealth(handleHealthUpdate);

      setIsMonitoring(true);
      message.success('Real-time monitoring started (500ms updates)');

      // Store unsubscribe functions for cleanup
      window.addEventListener('beforeunload', () => {
        unsubscribeEquipment();
        unsubscribeHealth();
        equipmentService.cleanup();
        healthService.cleanup();
      });

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to start monitoring';
      setError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Stop monitoring
  const stopMonitoring = () => {
    equipmentService.stopRealTimeMonitoring();
    healthService.stopHealthMonitoring();
    setIsMonitoring(false);
    message.info('Real-time monitoring stopped');
  };

  // Manual refresh
  const refreshData = async () => {
    try {
      setLoading(true);
      const response = await equipmentService.getAllEquipmentStatus();
      handleEquipmentUpdate(response.equipment);
      message.success('Data refreshed');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to refresh data';
      setError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      equipmentService.cleanup();
      healthService.cleanup();
    };
  }, []);

  // Status badge color mapping
  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'AVAILABLE': return 'success';
      case 'WORKING': return 'processing';
      case 'MAINTENANCE': return 'warning';
      case 'ERROR': return 'error';
      case 'OFFLINE': return 'default';
      default: return 'default';
    }
  };

  // Health status color
  const getHealthColor = (status: string): string => {
    switch (status) {
      case 'UP': return 'success';
      case 'DEGRADED': return 'warning';
      case 'DOWN': return 'error';
      default: return 'default';
    }
  };

  // Table columns
  const columns = [
    {
      title: 'Equipment ID',
      dataIndex: 'equipmentId',
      key: 'equipmentId',
      width: 120,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Badge 
          status={getStatusColor(status) as 'success' | 'processing' | 'warning' | 'error' | 'default'} 
          text={status} 
        />
      ),
    },
    {
      title: 'Position',
      key: 'position',
      width: 120,
      render: (record: EquipmentStatus) => (
        record.position ? `${record.position.x}, ${record.position.y}` : 'N/A'
      ),
    },
    {
      title: 'Load',
      key: 'load',
      width: 150,
      render: (record: EquipmentStatus) => (
        record.load?.containerId ? (
          <Text>{record.load.containerId}</Text>
        ) : (
          <Text type="secondary">Empty</Text>
        )
      ),
    },
    {
      title: 'Connectivity',
      key: 'connectivity',
      width: 100,
      render: (record: EquipmentStatus) => (
        <Badge 
          status={record.health.connectivity ? 'success' : 'error'} 
          text={record.health.connectivity ? 'Online' : 'Offline'} 
        />
      ),
    },
    {
      title: 'Work Order',
      key: 'workOrder',
      render: (record: EquipmentStatus) => (
        record.workOrder ? (
          <Tooltip title={`Step: ${record.workOrder.currentStep || 'N/A'}`}>
            <Text>#{record.workOrder.orderId}</Text>
          </Tooltip>
        ) : (
          <Text type="secondary">None</Text>
        )
      ),
    },
    {
      title: 'Last Update',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 150,
      render: (timestamp: string) => (
        <Text>{new Date(timestamp).toLocaleTimeString()}</Text>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      {/* Header */}
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={2}>
            <MonitorOutlined style={{ marginRight: 8 }} />
            Equipment Monitoring
          </Title>
        </Col>
        <Col>
          <Space>
            <Switch
              checked={isMonitoring}
              onChange={isMonitoring ? stopMonitoring : startMonitoring}
              checkedChildren="ON"
              unCheckedChildren="OFF"
              loading={loading}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={refreshData}
              loading={loading}
              disabled={isMonitoring}
            >
              Refresh
            </Button>
          </Space>
        </Col>
      </Row>

      {/* Error Alert */}
      {error && (
        <Alert
          message="Monitoring Error"
          description={error}
          type="error"
          showIcon
          closable
          onClose={() => setError(null)}
          style={{ marginBottom: 16 }}
        />
      )}

      {/* System Health Status */}
      {healthStatus && (
        <Card size="small" style={{ marginBottom: 16 }}>
          <Row align="middle">
            <Col flex="auto">
              <Text strong>System Health: </Text>
              <Badge 
                status={getHealthColor(healthStatus.status) as 'success' | 'processing' | 'warning' | 'error' | 'default'} 
                text={healthStatus.status} 
              />
              {healthStatus.status !== 'UP' && (
                <WarningOutlined style={{ color: '#ff4d4f', marginLeft: 8 }} />
              )}
            </Col>
            <Col>
              <Text type="secondary">
                Last checked: {new Date(healthStatus.timestamp).toLocaleTimeString()}
              </Text>
            </Col>
          </Row>
        </Card>
      )}

      {/* Statistics Cards */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={4}>
          <Card>
            <Statistic
              title="Total Equipment"
              value={stats.total}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="Available"
              value={stats.available}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="Working"
              value={stats.working}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="Maintenance"
              value={stats.maintenance}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="Error"
              value={stats.error}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="Offline"
              value={stats.offline}
              valueStyle={{ color: '#8c8c8c' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Monitoring Status */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              {isMonitoring ? (
                <Badge status="processing" text="Real-time monitoring active (500ms updates)" />
              ) : (
                <Badge status="default" text="Monitoring stopped" />
              )}
              {lastUpdate && (
                <Text type="secondary">Last update: {lastUpdate}</Text>
              )}
            </Space>
          </Col>
          <Col>
            <Text type="secondary">
              {isMonitoring ? (
                <><PlayCircleOutlined style={{ color: '#52c41a' }} /> Active</>
              ) : (
                <><PauseCircleOutlined style={{ color: '#8c8c8c' }} /> Stopped</>
              )}
            </Text>
          </Col>
        </Row>
      </Card>

      {/* Equipment Table */}
      <Card title="Equipment Status" size="small">
        <Table
          columns={columns}
          dataSource={equipment}
          rowKey="equipmentId"
          size="small"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `Total ${total} items`,
          }}
          loading={loading}
          scroll={{ x: 800 }}
        />
      </Card>

      {/* No Data State */}
      {!loading && equipment.length === 0 && (
        <Card style={{ textAlign: 'center', padding: 40 }}>
          <MonitorOutlined style={{ fontSize: 48, color: '#d9d9d9' }} />
          <Title level={4} style={{ color: '#8c8c8c', marginTop: 16 }}>
            No Equipment Data
          </Title>
          <Text type="secondary">
            {isMonitoring 
              ? 'Waiting for equipment data...' 
              : 'Start monitoring to view real-time equipment status'
            }
          </Text>
        </Card>
      )}
    </div>
  );
};

export default DeviceMonitorReal;