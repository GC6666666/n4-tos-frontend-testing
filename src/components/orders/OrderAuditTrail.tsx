/**
 * OrderAuditTrail Component
 * Displays a detailed audit trail of all changes to an order
 */

import React, { useEffect, useState } from 'react';
import { Table, Card, Typography, Space, Tag, Button, Tooltip, Alert, Spin } from 'antd';
import { ReloadOutlined, HistoryOutlined } from '@ant-design/icons';
import { ColumnsType } from 'antd/es/table';
import { OrderHistoryEntry, OrderTimeline as OrderTimelineType } from '../../types/order.types';
import { orderService } from '../../services/orderService';
import OrderStatusBadge from './OrderStatusBadge';

const { Title, Text } = Typography;

interface OrderAuditTrailProps {
  orderId: number;
  maxHeight?: number;
}

interface AuditEntry extends OrderHistoryEntry {
  key: string;
  duration?: string;
}

export const OrderAuditTrail: React.FC<OrderAuditTrailProps> = ({
  orderId,
  maxHeight = 400,
}) => {
  const [timeline, setTimeline] = useState<OrderTimelineType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAuditTrail = async () => {
    try {
      setLoading(true);
      setError(null);
      const timelineData = await orderService.getOrderTimeline(orderId);
      setTimeline(timelineData);
    } catch (err) {
      console.error('Failed to fetch audit trail:', err);
      setError('Failed to load audit trail');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderId) {
      fetchAuditTrail();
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

  const calculateDuration = (entries: OrderHistoryEntry[], currentIndex: number): string | undefined => {
    if (currentIndex >= entries.length - 1) return undefined;
    
    const currentEntry = entries[currentIndex];
    const nextEntry = entries[currentIndex + 1];
    
    const start = new Date(nextEntry.timestamp);
    const end = new Date(currentEntry.timestamp);
    const diffMs = end.getTime() - start.getTime();
    
    if (diffMs < 60000) { // Less than 1 minute
      return `${Math.floor(diffMs / 1000)}s`;
    } else if (diffMs < 3600000) { // Less than 1 hour
      return `${Math.floor(diffMs / 60000)}m`;
    } else if (diffMs < 86400000) { // Less than 1 day
      const hours = Math.floor(diffMs / 3600000);
      const minutes = Math.floor((diffMs % 3600000) / 60000);
      return `${hours}h ${minutes}m`;
    } else {
      const days = Math.floor(diffMs / 86400000);
      const hours = Math.floor((diffMs % 86400000) / 3600000);
      return `${days}d ${hours}h`;
    }
  };

  const prepareTableData = (history: OrderHistoryEntry[]): AuditEntry[] => {
    // Sort history by timestamp (newest first)
    const sortedHistory = [...history].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return sortedHistory.map((entry, index) => ({
      ...entry,
      key: `${entry.id}-${index}`,
      duration: calculateDuration(sortedHistory, index),
    }));
  };

  const columns: ColumnsType<AuditEntry> = [
    {
      title: 'Timestamp',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 180,
      render: (timestamp: Date) => (
        <Text code style={{ fontSize: '12px' }}>
          {formatDate(timestamp)}
        </Text>
      ),
      sorter: (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      defaultSortOrder: 'descend',
    },
    {
      title: 'Status Change',
      key: 'statusChange',
      width: 250,
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <div>
            <Space size={4}>
              {record.previousStatus && (
                <>
                  <OrderStatusBadge status={record.previousStatus} size="small" showIcon={false} />
                  <Text type="secondary">→</Text>
                </>
              )}
              <OrderStatusBadge status={record.newStatus} size="small" />
            </Space>
          </div>
          {record.duration && (
            <Text type="secondary" style={{ fontSize: '11px' }}>
              Duration: {record.duration}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Notes',
      dataIndex: 'notes',
      key: 'notes',
      ellipsis: {
        showTitle: false,
      },
      render: (notes: string) => (
        <Tooltip placement="topLeft" title={notes}>
          <Text style={{ maxWidth: '200px' }}>
            {notes || '-'}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: 'User',
      dataIndex: 'userId',
      key: 'userId',
      width: 120,
      render: (userId: string) => (
        userId ? (
          <Tag size="small" color="blue">
            {userId}
          </Tag>
        ) : (
          <Text type="secondary">System</Text>
        )
      ),
    },
  ];

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <Spin size="large" />
          <div style={{ marginTop: '12px' }}>
            <Text type="secondary">Loading audit trail...</Text>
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
          message="Audit Trail Error"
          description={error}
          showIcon
          action={
            <Button size="small" onClick={fetchAuditTrail}>
              Retry
            </Button>
          }
        />
      </Card>
    );
  }

  const tableData = timeline?.history ? prepareTableData(timeline.history) : [];

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <Title level={4} style={{ margin: 0 }}>
          <Space>
            <HistoryOutlined />
            Audit Trail
          </Space>
        </Title>
        <Button
          type="text"
          icon={<ReloadOutlined />}
          onClick={fetchAuditTrail}
          loading={loading}
          size="small"
        >
          Refresh
        </Button>
      </div>

      {tableData.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <Text type="secondary">No audit trail data available</Text>
        </div>
      ) : (
        <Table
          columns={columns}
          dataSource={tableData}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => 
              `${range[0]}-${range[1]} of ${total} entries`,
          }}
          scroll={{ y: maxHeight }}
          size="small"
          bordered
        />
      )}

      <div style={{ marginTop: '12px', fontSize: '12px', color: '#999' }}>
        <Space>
          <Text type="secondary">
            Last updated: {timeline?.history?.[0] ? formatDate(timeline.history[0].timestamp) : 'Never'}
          </Text>
          <Text type="secondary">•</Text>
          <Text type="secondary">
            Total entries: {tableData.length}
          </Text>
        </Space>
      </div>
    </Card>
  );
};

export default OrderAuditTrail;