/**
 * Generation Analytics Component for N4 TOS Frontend
 * Displays comprehensive analytics, charts, and statistics for order generation
 * Note: Using basic HTML/CSS and simple chart implementations since Ant Design is not available
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useGenerationAnalytics } from '../../hooks/useGenerationHistory';
import {
  GenerationAnalytics as AnalyticsData,
  GenerationJobStatus,
  GenerationScenarioType,
  TimeSeriesData,
  PerformanceMetrics
} from '../../types/generation.types';
import {
  formatDuration,
  formatLargeNumber,
  formatPercentage,
  getStatusColor,
  getSuccessRateColor,
  calculatePerformanceScore,
  generateInsights,
  calculateEfficiencyRating
} from '../../utils/generationStatistics';

/**
 * Component props interface
 */
interface GenerationAnalyticsProps {
  className?: string;
  height?: number;
  dateFrom?: Date;
  dateTo?: Date;
  scenarioTypes?: GenerationScenarioType[];
  showInsights?: boolean;
  showCharts?: boolean;
  autoRefresh?: boolean;
}

/**
 * Simple chart component for visualization
 */
const SimpleChart: React.FC<{
  data: Array<{ label: string; value: number; color?: string }>;
  type: 'bar' | 'pie';
  title: string;
  height?: number;
}> = ({ data, type, title, height = 200 }) => {
  const maxValue = Math.max(...data.map(d => d.value));
  
  if (type === 'bar') {
    return (
      <div style={{ height, border: '1px solid #d9d9d9', borderRadius: '4px', padding: '16px' }}>
        <h4 style={{ margin: '0 0 16px 0', fontSize: '14px', fontWeight: 'bold' }}>{title}</h4>
        <div style={{ height: height - 50 }}>
          {data.map((item, index) => (
            <div key={index} style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
              <div style={{ width: '80px', fontSize: '12px', textAlign: 'right', marginRight: '8px' }}>
                {item.label}
              </div>
              <div style={{ flex: 1, position: 'relative', height: '20px', background: '#f0f0f0', borderRadius: '2px' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${maxValue > 0 ? (item.value / maxValue) * 100 : 0}%`,
                    background: item.color || '#1890ff',
                    borderRadius: '2px',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>
              <div style={{ width: '40px', fontSize: '12px', marginLeft: '8px' }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Simple pie chart representation
  const total = data.reduce((sum, item) => sum + item.value, 0);
  
  return (
    <div style={{ height, border: '1px solid #d9d9d9', borderRadius: '4px', padding: '16px' }}>
      <h4 style={{ margin: '0 0 16px 0', fontSize: '14px', fontWeight: 'bold' }}>{title}</h4>
      <div style={{ height: height - 50, display: 'flex', alignItems: 'center' }}>
        <div style={{ width: '120px', height: '120px', position: 'relative', margin: '0 auto' }}>
          {/* Simplified pie chart as a list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {data.map((item, index) => (
              <div key={index} style={{ display: 'flex', alignItems: 'center', fontSize: '12px' }}>
                <div
                  style={{
                    width: '12px',
                    height: '12px',
                    background: item.color || '#1890ff',
                    marginRight: '8px',
                    borderRadius: '2px'
                  }}
                />
                <span style={{ marginRight: '8px' }}>{item.label}</span>
                <span style={{ color: '#666' }}>
                  {item.value} ({total > 0 ? ((item.value / total) * 100).toFixed(1) : 0}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Time series chart component
 */
const TimeSeriesChart: React.FC<{
  data: TimeSeriesData[];
  title: string;
  height?: number;
}> = ({ data, title, height = 250 }) => {
  const maxValue = Math.max(...data.map(d => d.value));
  const minValue = Math.min(...data.map(d => d.value));
  const range = maxValue - minValue;
  
  return (
    <div style={{ height, border: '1px solid #d9d9d9', borderRadius: '4px', padding: '16px' }}>
      <h4 style={{ margin: '0 0 16px 0', fontSize: '14px', fontWeight: 'bold' }}>{title}</h4>
      <div style={{ height: height - 50, position: 'relative', background: '#fafafa', borderRadius: '4px', padding: '8px' }}>
        <svg width="100%" height="100%" style={{ overflow: 'visible' }}>
          {data.length > 1 && (
            <polyline
              fill="none"
              stroke="#1890ff"
              strokeWidth="2"
              points={data.map((point, index) => {
                const x = (index / (data.length - 1)) * 100;
                const y = range > 0 ? ((maxValue - point.value) / range) * 100 : 50;
                return `${x}%,${y}%`;
              }).join(' ')}
            />
          )}
          {data.map((point, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = range > 0 ? ((maxValue - point.value) / range) * 100 : 50;
            return (
              <circle
                key={index}
                cx={`${x}%`}
                cy={`${y}%`}
                r="3"
                fill="#1890ff"
                title={`${point.timestamp.toLocaleString()}: ${point.value}`}
              />
            );
          })}
        </svg>
        {data.length === 0 && (
          <div style={{ 
            position: 'absolute', 
            top: '50%', 
            left: '50%', 
            transform: 'translate(-50%, -50%)',
            color: '#666',
            fontSize: '14px'
          }}>
            No data available
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Main GenerationAnalytics component
 */
export const GenerationAnalytics: React.FC<GenerationAnalyticsProps> = ({
  className = '',
  height = 800,
  dateFrom,
  dateTo,
  scenarioTypes,
  showInsights = true,
  showCharts = true,
  autoRefresh = true
}) => {
  // Date range state
  const [dateRange, setDateRange] = useState({
    from: dateFrom || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Default: last 30 days
    to: dateTo || new Date()
  });

  // Analytics hook
  const {
    analytics,
    timeSeriesData,
    performanceMetrics,
    loading,
    error,
    refresh
  } = useGenerationAnalytics(dateRange.from, dateRange.to, scenarioTypes);

  // Auto refresh effect
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(refresh, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [autoRefresh, refresh]);

  /**
   * Calculate performance score
   */
  const performanceScore = useMemo(() => {
    return performanceMetrics ? calculatePerformanceScore(performanceMetrics) : 0;
  }, [performanceMetrics]);

  /**
   * Generate insights
   */
  const insights = useMemo(() => {
    return analytics ? generateInsights(analytics) : [];
  }, [analytics]);

  /**
   * Prepare chart data
   */
  const statusChartData = useMemo(() => {
    if (!analytics) return [];
    
    return Object.entries(analytics.jobsByStatus)
      .filter(([, value]) => value > 0)
      .map(([status, value]) => ({
        label: status.replace('_', ' '),
        value,
        color: getStatusColor(status as GenerationJobStatus)
      }));
  }, [analytics]);

  const scenarioChartData = useMemo(() => {
    if (!analytics) return [];
    
    return Object.entries(analytics.jobsByScenarioType)
      .filter(([, value]) => value > 0)
      .map(([type, value]) => ({
        label: type.replace('_', ' '),
        value,
        color: `hsl(${Math.random() * 360}, 70%, 50%)`
      }));
  }, [analytics]);

  /**
   * Handle date range change
   */
  const handleDateRangeChange = (field: 'from' | 'to', value: string) => {
    if (!value) return;
    
    setDateRange(prev => ({
      ...prev,
      [field]: new Date(value)
    }));
  };

  if (loading && !analytics) {
    return (
      <div className={`generation-analytics ${className}`} style={{ height }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '100%',
          fontSize: '16px',
          color: '#666'
        }}>
          Loading analytics...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`generation-analytics ${className}`} style={{ height }}>
        <div style={{ 
          padding: '24px',
          textAlign: 'center',
          color: '#f5222d',
          border: '1px solid #f5222d',
          borderRadius: '4px',
          background: '#fff2f0'
        }}>
          <h3 style={{ margin: '0 0 8px 0' }}>Error Loading Analytics</h3>
          <p style={{ margin: '0 0 16px 0' }}>{error}</p>
          <button
            onClick={refresh}
            style={{
              padding: '8px 16px',
              border: '1px solid #f5222d',
              borderRadius: '4px',
              background: '#f5222d',
              color: 'white',
              cursor: 'pointer'
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`generation-analytics ${className}`} style={{ height, overflow: 'auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: '0 0 8px 0' }}>Generation Analytics</h2>
          <div style={{ fontSize: '14px', color: '#666' }}>
            {dateRange.from.toLocaleDateString()} - {dateRange.to.toLocaleDateString()}
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            type="date"
            value={dateRange.from.toISOString().split('T')[0]}
            onChange={(e) => handleDateRangeChange('from', e.target.value)}
            style={{
              padding: '6px 8px',
              border: '1px solid #d9d9d9',
              borderRadius: '4px'
            }}
          />
          <span style={{ color: '#666' }}>to</span>
          <input
            type="date"
            value={dateRange.to.toISOString().split('T')[0]}
            onChange={(e) => handleDateRangeChange('to', e.target.value)}
            style={{
              padding: '6px 8px',
              border: '1px solid #d9d9d9',
              borderRadius: '4px'
            }}
          />
          <button
            onClick={refresh}
            disabled={loading}
            style={{
              padding: '6px 12px',
              border: '1px solid #1890ff',
              borderRadius: '4px',
              background: '#1890ff',
              color: 'white',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {analytics && (
        <>
          {/* Key Metrics Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            marginBottom: '24px'
          }}>
            {/* Total Jobs */}
            <div style={{
              padding: '20px',
              border: '1px solid #d9d9d9',
              borderRadius: '8px',
              background: 'white',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1890ff', marginBottom: '8px' }}>
                {formatLargeNumber(analytics.totalJobs)}
              </div>
              <div style={{ fontSize: '14px', color: '#666' }}>Total Jobs</div>
            </div>

            {/* Orders Generated */}
            <div style={{
              padding: '20px',
              border: '1px solid #d9d9d9',
              borderRadius: '8px',
              background: 'white',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#52c41a', marginBottom: '8px' }}>
                {formatLargeNumber(analytics.totalOrdersGenerated)}
              </div>
              <div style={{ fontSize: '14px', color: '#666' }}>Orders Generated</div>
            </div>

            {/* Success Rate */}
            <div style={{
              padding: '20px',
              border: '1px solid #d9d9d9',
              borderRadius: '8px',
              background: 'white',
              textAlign: 'center'
            }}>
              <div style={{ 
                fontSize: '32px', 
                fontWeight: 'bold', 
                color: getSuccessRateColor(analytics.successRate), 
                marginBottom: '8px' 
              }}>
                {formatPercentage(analytics.successRate)}
              </div>
              <div style={{ fontSize: '14px', color: '#666' }}>Success Rate</div>
            </div>

            {/* Average Duration */}
            <div style={{
              padding: '20px',
              border: '1px solid #d9d9d9',
              borderRadius: '8px',
              background: 'white',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#fa8c16', marginBottom: '8px' }}>
                {formatDuration(analytics.averageJobDuration)}
              </div>
              <div style={{ fontSize: '14px', color: '#666' }}>Avg Duration</div>
            </div>

            {/* Performance Score */}
            {performanceMetrics && (
              <div style={{
                padding: '20px',
                border: '1px solid #d9d9d9',
                borderRadius: '8px',
                background: 'white',
                textAlign: 'center'
              }}>
                <div style={{ 
                  fontSize: '32px', 
                  fontWeight: 'bold', 
                  color: performanceScore >= 80 ? '#52c41a' : performanceScore >= 60 ? '#faad14' : '#f5222d', 
                  marginBottom: '8px' 
                }}>
                  {Math.round(performanceScore)}
                </div>
                <div style={{ fontSize: '14px', color: '#666' }}>Performance Score</div>
              </div>
            )}

            {/* Efficiency Rating */}
            {performanceMetrics && (
              <div style={{
                padding: '20px',
                border: '1px solid #d9d9d9',
                borderRadius: '8px',
                background: 'white',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#722ed1', marginBottom: '8px' }}>
                  {calculateEfficiencyRating(analytics.totalOrdersGenerated, analytics.averageJobDuration)}
                </div>
                <div style={{ fontSize: '14px', color: '#666' }}>Efficiency Rating</div>
              </div>
            )}
          </div>

          {/* Performance Metrics Details */}
          {performanceMetrics && (
            <div style={{
              padding: '20px',
              border: '1px solid #d9d9d9',
              borderRadius: '8px',
              background: 'white',
              marginBottom: '24px'
            }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 'bold' }}>
                Performance Metrics
              </h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '16px'
              }}>
                <div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1890ff' }}>
                    {performanceMetrics.averageOrdersPerSecond.toFixed(2)}/s
                  </div>
                  <div style={{ fontSize: '12px', color: '#666' }}>Avg Orders/Second</div>
                </div>
                <div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#52c41a' }}>
                    {performanceMetrics.peakOrdersPerSecond.toFixed(2)}/s
                  </div>
                  <div style={{ fontSize: '12px', color: '#666' }}>Peak Orders/Second</div>
                </div>
                <div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#fa8c16' }}>
                    {formatDuration(performanceMetrics.averageBatchDuration)}
                  </div>
                  <div style={{ fontSize: '12px', color: '#666' }}>Avg Batch Duration</div>
                </div>
                <div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#f5222d' }}>
                    {formatPercentage(performanceMetrics.errorRate * 100)}
                  </div>
                  <div style={{ fontSize: '12px', color: '#666' }}>Error Rate</div>
                </div>
                <div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#722ed1' }}>
                    {formatPercentage(performanceMetrics.resourceUtilization * 100)}
                  </div>
                  <div style={{ fontSize: '12px', color: '#666' }}>Resource Utilization</div>
                </div>
              </div>
            </div>
          )}

          {/* Charts Grid */}
          {showCharts && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '16px',
              marginBottom: '24px'
            }}>
              {/* Jobs by Status */}
              {statusChartData.length > 0 && (
                <SimpleChart
                  data={statusChartData}
                  type="pie"
                  title="Jobs by Status"
                  height={250}
                />
              )}

              {/* Jobs by Scenario Type */}
              {scenarioChartData.length > 0 && (
                <SimpleChart
                  data={scenarioChartData}
                  type="bar"
                  title="Jobs by Scenario Type"
                  height={250}
                />
              )}

              {/* Orders Generated Over Time */}
              {timeSeriesData.length > 0 && (
                <div style={{ gridColumn: 'span 2' }}>
                  <TimeSeriesChart
                    data={timeSeriesData}
                    title="Orders Generated Over Time"
                    height={300}
                  />
                </div>
              )}
            </div>
          )}

          {/* Insights */}
          {showInsights && insights.length > 0 && (
            <div style={{
              padding: '20px',
              border: '1px solid #1890ff',
              borderRadius: '8px',
              background: '#e6f7ff',
              marginBottom: '24px'
            }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 'bold', color: '#1890ff' }}>
                Insights & Recommendations
              </h3>
              <ul style={{ margin: 0, paddingLeft: '20px' }}>
                {insights.map((insight, index) => (
                  <li key={index} style={{ marginBottom: '8px', color: '#096dd9' }}>
                    {insight}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* No Data Message */}
          {analytics.totalJobs === 0 && (
            <div style={{
              padding: '40px',
              textAlign: 'center',
              border: '1px solid #d9d9d9',
              borderRadius: '8px',
              background: '#fafafa',
              color: '#666'
            }}>
              <h3 style={{ margin: '0 0 8px 0' }}>No Data Available</h3>
              <p style={{ margin: '0' }}>
                No generation jobs found for the selected date range.
                Try adjusting the date range or create some generation jobs to see analytics.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default GenerationAnalytics;