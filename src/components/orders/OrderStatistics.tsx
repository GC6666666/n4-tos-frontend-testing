/**
 * Order Statistics Dashboard component for N4 TOS Frontend
 * Main dashboard component that displays comprehensive order statistics and real-time data
 */

import React, { useState, useCallback } from 'react';
import { useRealTimeOrderStatistics } from '../../hooks/useOrderStatistics';
import { OrderCharts } from './OrderCharts';
import { 
  calculateCompletionRate, 
  calculateCancellationRate,
  getMostActiveEquipment,
  formatDuration
} from '../../utils/orderStatistics';
import { OrderStatus } from '../../types/order.types';

export interface OrderStatisticsProps {
  className?: string;
  refreshInterval?: number;
  showRealTime?: boolean;
  showCharts?: boolean;
  showProductivity?: boolean;
}

const OrderStatistics: React.FC<OrderStatisticsProps> = ({
  className,
  refreshInterval = 30000,
  showRealTime = true,
  showCharts = true,
  showProductivity = true
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'week' | 'month' | 'all'>('all');
  
  const {
    statistics,
    productivity,
    trends,
    realTimeData,
    loading,
    refreshing,
    error,
    refresh,
    setAutoRefresh,
    filterByPeriod,
    lastUpdated,
    refreshCount
  } = useRealTimeOrderStatistics(refreshInterval);

  const handlePeriodChange = useCallback((period: 'today' | 'week' | 'month') => {
    setSelectedPeriod(period);
    filterByPeriod(period);
  }, [filterByPeriod]);

  const handleRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  const toggleAutoRefresh = useCallback(() => {
    setAutoRefresh(!realTimeData);
  }, [setAutoRefresh, realTimeData]);

  if (loading && !statistics) {
    return (
      <div className={`order-statistics loading ${className || ''}`} style={loadingStyle}>
        <div style={spinnerStyle}></div>
        <p>Loading order statistics...</p>
      </div>
    );
  }

  if (error && !statistics) {
    return (
      <div className={`order-statistics error ${className || ''}`} style={errorStyle}>
        <h3>Error Loading Statistics</h3>
        <p>{error}</p>
        <button onClick={handleRefresh} style={buttonStyle}>
          Retry
        </button>
      </div>
    );
  }

  if (!statistics) {
    return (
      <div className={`order-statistics empty ${className || ''}`} style={emptyStyle}>
        <p>No statistics data available</p>
      </div>
    );
  }

  const completionRate = calculateCompletionRate(statistics);
  const cancellationRate = calculateCancellationRate(statistics);
  const mostActiveEquipment = getMostActiveEquipment(statistics);

  return (
    <div className={`order-statistics ${className || ''}`} style={containerStyle}>
      {/* Header with controls */}
      <div style={headerStyle}>
        <div>
          <h2 style={titleStyle}>Order Statistics Dashboard</h2>
          {lastUpdated && (
            <p style={subtitleStyle}>
              Last updated: {lastUpdated.toLocaleTimeString()} 
              {refreshing && <span style={{ color: '#faad14' }}> (Refreshing...)</span>}
            </p>
          )}
        </div>
        
        <div style={controlsStyle}>
          {/* Period filter */}
          <div style={filterGroupStyle}>
            <label style={labelStyle}>Period:</label>
            <select 
              value={selectedPeriod} 
              onChange={(e) => handlePeriodChange(e.target.value as any)}
              style={selectStyle}
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
          </div>
          
          {/* Refresh controls */}
          <button 
            onClick={handleRefresh} 
            disabled={refreshing}
            style={buttonStyle}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Key metrics summary */}
      <div style={metricsGridStyle}>
        <MetricCard
          title="Total Orders"
          value={statistics.totalOrders}
          icon="📊"
          color="#1890ff"
        />
        <MetricCard
          title="Active Orders"
          value={statistics.activeOrders}
          icon="⚡"
          color="#faad14"
        />
        <MetricCard
          title="Completed"
          value={statistics.completedOrders}
          subtitle={`${completionRate}% completion rate`}
          icon="✅"
          color="#52c41a"
        />
        <MetricCard
          title="Cancelled/Failed"
          value={statistics.cancelledOrders}
          subtitle={`${cancellationRate}% cancellation rate`}
          icon="❌"
          color="#f5222d"
        />
      </div>

      {/* Real-time data section */}
      {showRealTime && realTimeData && (
        <div style={realTimeStyle}>
          <h3 style={sectionTitleStyle}>Real-Time Activity</h3>
          <div style={realTimeGridStyle}>
            <RealTimeCard
              title="Recent Activity"
              value={realTimeData.recentActivity}
              subtitle="orders in last hour"
              icon="🕐"
            />
            <RealTimeCard
              title="Currently Working"
              value={realTimeData.currentlyWorking}
              subtitle="orders in progress"
              icon="🔧"
            />
            <RealTimeCard
              title="In Queue"
              value={realTimeData.inQueue}
              subtitle="orders waiting"
              icon="⏳"
            />
          </div>
        </div>
      )}

      {/* Status breakdown */}
      <div style={statusSectionStyle}>
        <h3 style={sectionTitleStyle}>Order Status Breakdown</h3>
        <div style={statusGridStyle}>
          {Object.entries(statistics.ordersByStatus).map(([status, count]) => (
            <StatusCard
              key={status}
              status={status as OrderStatus}
              count={count}
              total={statistics.totalOrders}
            />
          ))}
        </div>
      </div>

      {/* Equipment statistics */}
      {Object.keys(statistics.ordersByEquipment).length > 0 && (
        <div style={equipmentSectionStyle}>
          <h3 style={sectionTitleStyle}>Equipment Performance</h3>
          {mostActiveEquipment && (
            <p style={highlightStyle}>
              Most Active: <strong>{mostActiveEquipment.equipmentId}</strong> 
              ({mostActiveEquipment.count} orders)
            </p>
          )}
          <div style={equipmentGridStyle}>
            {Object.entries(statistics.ordersByEquipment)
              .sort(([,a], [,b]) => b - a)
              .slice(0, 6)
              .map(([equipment, count]) => (
                <div key={equipment} style={equipmentCardStyle}>
                  <div style={equipmentNameStyle}>{equipment}</div>
                  <div style={equipmentCountStyle}>{count} orders</div>
                  <div style={equipmentPercentStyle}>
                    {((count / statistics.totalOrders) * 100).toFixed(1)}%
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Productivity metrics */}
      {showProductivity && productivity && (
        <div style={productivitySectionStyle}>
          <h3 style={sectionTitleStyle}>Productivity Metrics</h3>
          <div style={productivityGridStyle}>
            <ProductivityCard
              title="Orders per Hour"
              value={productivity.ordersPerHour.toFixed(2)}
              icon="📈"
            />
            <ProductivityCard
              title="Avg Process Time"
              value={formatDuration(productivity.averageProcessingTime)}
              icon="⏱️"
            />
            <ProductivityCard
              title="Efficiency Rate"
              value={`${productivity.efficiency}%`}
              icon="🎯"
              color={productivity.efficiency >= 80 ? '#52c41a' : 
                    productivity.efficiency >= 60 ? '#faad14' : '#f5222d'}
            />
            <ProductivityCard
              title="Daily Throughput"
              value={productivity.throughput.toString()}
              subtitle="orders completed"
              icon="🚀"
            />
          </div>
        </div>
      )}

      {/* Charts section */}
      {showCharts && (
        <div style={chartsSectionStyle}>
          <h3 style={sectionTitleStyle}>Data Visualization</h3>
          <OrderCharts
            statistics={statistics}
            trends={trends}
            productivity={productivity}
          />
        </div>
      )}

      {/* Debug info in development */}
      {process.env.NODE_ENV === 'development' && (
        <div style={debugStyle}>
          <small>
            Debug: Refresh count: {refreshCount} | 
            Period: {selectedPeriod} | 
            Auto-refresh: {refreshInterval}ms
          </small>
        </div>
      )}
    </div>
  );
};

// Helper components
interface MetricCardProps {
  title: string;
  value: number;
  subtitle?: string;
  icon?: string;
  color?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, subtitle, icon, color = '#666' }) => (
  <div style={{ ...cardStyle, borderLeft: `4px solid ${color}` }}>
    <div style={cardHeaderStyle}>
      {icon && <span style={iconStyle}>{icon}</span>}
      <span style={cardTitleStyle}>{title}</span>
    </div>
    <div style={{ ...cardValueStyle, color }}>{value.toLocaleString()}</div>
    {subtitle && <div style={cardSubtitleStyle}>{subtitle}</div>}
  </div>
);

interface RealTimeCardProps {
  title: string;
  value: number;
  subtitle?: string;
  icon?: string;
}

const RealTimeCard: React.FC<RealTimeCardProps> = ({ title, value, subtitle, icon }) => (
  <div style={realTimeCardStyle}>
    <div style={cardHeaderStyle}>
      {icon && <span style={iconStyle}>{icon}</span>}
      <span style={cardTitleStyle}>{title}</span>
    </div>
    <div style={realTimeValueStyle}>{value}</div>
    {subtitle && <div style={cardSubtitleStyle}>{subtitle}</div>}
  </div>
);

interface StatusCardProps {
  status: OrderStatus;
  count: number;
  total: number;
}

const StatusCard: React.FC<StatusCardProps> = ({ status, count, total }) => {
  const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
  
  return (
    <div style={statusCardStyle}>
      <div style={statusNameStyle}>{status}</div>
      <div style={statusCountStyle}>{count}</div>
      <div style={statusPercentStyle}>{percentage}%</div>
    </div>
  );
};

interface ProductivityCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: string;
  color?: string;
}

const ProductivityCard: React.FC<ProductivityCardProps> = ({ title, value, subtitle, icon, color = '#1890ff' }) => (
  <div style={{ ...cardStyle, borderLeft: `4px solid ${color}` }}>
    <div style={cardHeaderStyle}>
      {icon && <span style={iconStyle}>{icon}</span>}
      <span style={cardTitleStyle}>{title}</span>
    </div>
    <div style={{ ...cardValueStyle, color }}>{value}</div>
    {subtitle && <div style={cardSubtitleStyle}>{subtitle}</div>}
  </div>
);

// Styles
const containerStyle: React.CSSProperties = {
  padding: '24px',
  backgroundColor: '#f0f2f5',
  minHeight: '100vh',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: '24px',
  flexWrap: 'wrap',
  gap: '16px'
};

const titleStyle: React.CSSProperties = {
  margin: '0 0 8px 0',
  fontSize: '28px',
  fontWeight: '600',
  color: '#262626'
};

const subtitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '14px',
  color: '#8c8c8c'
};

const controlsStyle: React.CSSProperties = {
  display: 'flex',
  gap: '16px',
  alignItems: 'center',
  flexWrap: 'wrap'
};

const filterGroupStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px'
};

const labelStyle: React.CSSProperties = {
  fontSize: '14px',
  fontWeight: '500',
  color: '#595959'
};

const selectStyle: React.CSSProperties = {
  padding: '4px 8px',
  border: '1px solid #d9d9d9',
  borderRadius: '4px',
  fontSize: '14px'
};

const buttonStyle: React.CSSProperties = {
  padding: '6px 16px',
  backgroundColor: '#1890ff',
  color: 'white',
  border: 'none',
  borderRadius: '4px',
  fontSize: '14px',
  cursor: 'pointer',
  fontWeight: '500'
};

const metricsGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
  gap: '16px',
  marginBottom: '32px'
};

const cardStyle: React.CSSProperties = {
  backgroundColor: 'white',
  padding: '20px',
  borderRadius: '8px',
  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  border: '1px solid #f0f0f0'
};

const cardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  marginBottom: '12px'
};

const iconStyle: React.CSSProperties = {
  marginRight: '8px',
  fontSize: '18px'
};

const cardTitleStyle: React.CSSProperties = {
  fontSize: '14px',
  fontWeight: '500',
  color: '#8c8c8c',
  textTransform: 'uppercase',
  letterSpacing: '0.5px'
};

const cardValueStyle: React.CSSProperties = {
  fontSize: '32px',
  fontWeight: '600',
  lineHeight: 1
};

const cardSubtitleStyle: React.CSSProperties = {
  fontSize: '12px',
  color: '#8c8c8c',
  marginTop: '4px'
};

const realTimeStyle: React.CSSProperties = {
  marginBottom: '32px'
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: '20px',
  fontWeight: '600',
  color: '#262626',
  marginBottom: '16px'
};

const realTimeGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
  gap: '12px'
};

const realTimeCardStyle: React.CSSProperties = {
  ...cardStyle,
  borderLeft: '4px solid #52c41a',
  padding: '16px'
};

const realTimeValueStyle: React.CSSProperties = {
  fontSize: '24px',
  fontWeight: '600',
  color: '#52c41a'
};

const statusSectionStyle: React.CSSProperties = {
  marginBottom: '32px'
};

const statusGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
  gap: '12px'
};

const statusCardStyle: React.CSSProperties = {
  backgroundColor: 'white',
  padding: '16px',
  borderRadius: '6px',
  textAlign: 'center',
  border: '1px solid #f0f0f0'
};

const statusNameStyle: React.CSSProperties = {
  fontSize: '12px',
  fontWeight: '500',
  color: '#8c8c8c',
  marginBottom: '8px',
  textTransform: 'uppercase'
};

const statusCountStyle: React.CSSProperties = {
  fontSize: '20px',
  fontWeight: '600',
  color: '#262626',
  marginBottom: '4px'
};

const statusPercentStyle: React.CSSProperties = {
  fontSize: '12px',
  color: '#8c8c8c'
};

const equipmentSectionStyle: React.CSSProperties = {
  marginBottom: '32px'
};

const highlightStyle: React.CSSProperties = {
  fontSize: '14px',
  color: '#595959',
  marginBottom: '16px'
};

const equipmentGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
  gap: '12px'
};

const equipmentCardStyle: React.CSSProperties = {
  backgroundColor: 'white',
  padding: '16px',
  borderRadius: '6px',
  textAlign: 'center',
  border: '1px solid #f0f0f0'
};

const equipmentNameStyle: React.CSSProperties = {
  fontSize: '14px',
  fontWeight: '600',
  color: '#262626',
  marginBottom: '8px'
};

const equipmentCountStyle: React.CSSProperties = {
  fontSize: '16px',
  color: '#1890ff',
  marginBottom: '4px'
};

const equipmentPercentStyle: React.CSSProperties = {
  fontSize: '12px',
  color: '#8c8c8c'
};

const productivitySectionStyle: React.CSSProperties = {
  marginBottom: '32px'
};

const productivityGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
  gap: '16px'
};

const chartsSectionStyle: React.CSSProperties = {
  marginBottom: '32px'
};

const loadingStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '60px',
  color: '#8c8c8c'
};

const spinnerStyle: React.CSSProperties = {
  width: '40px',
  height: '40px',
  border: '3px solid #f0f0f0',
  borderTop: '3px solid #1890ff',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite',
  marginBottom: '16px'
};

const errorStyle: React.CSSProperties = {
  padding: '40px',
  textAlign: 'center',
  color: '#f5222d'
};

const emptyStyle: React.CSSProperties = {
  padding: '40px',
  textAlign: 'center',
  color: '#8c8c8c'
};

const debugStyle: React.CSSProperties = {
  marginTop: '24px',
  padding: '8px',
  backgroundColor: '#f6f6f6',
  borderRadius: '4px',
  fontSize: '11px',
  color: '#8c8c8c'
};

export default OrderStatistics;