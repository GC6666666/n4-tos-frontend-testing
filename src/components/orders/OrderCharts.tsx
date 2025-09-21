/**
 * Order Charts component for N4 TOS Frontend
 * Provides data visualization for order statistics with flexible chart implementations
 */

import React from 'react';
import { OrderStatistics } from '../../types/order.types';
import { 
  ChartDataPoint, 
  TrendDataPoint,
  ProductivityMetrics,
  prepareStatusChartData,
  prepareEquipmentChartData,
  getStatusColor
} from '../../utils/orderStatistics';

export interface OrderChartsProps {
  statistics: OrderStatistics;
  trends?: TrendDataPoint[];
  productivity?: ProductivityMetrics;
  className?: string;
}

/**
 * Simple pie chart implementation using CSS and HTML
 */
interface SimplePieChartProps {
  data: ChartDataPoint[];
  title: string;
  size?: number;
}

const SimplePieChart: React.FC<SimplePieChartProps> = ({ data, title, size = 200 }) => {
  let cumulativePercentage = 0;
  
  const segments = data.map((item, index) => {
    const startAngle = cumulativePercentage * 3.6; // Convert to degrees
    const endAngle = (cumulativePercentage + item.percentage) * 3.6;
    cumulativePercentage += item.percentage;
    
    const largeArcFlag = item.percentage > 50 ? 1 : 0;
    const x1 = Math.cos((startAngle - 90) * Math.PI / 180) * (size / 2);
    const y1 = Math.sin((startAngle - 90) * Math.PI / 180) * (size / 2);
    const x2 = Math.cos((endAngle - 90) * Math.PI / 180) * (size / 2);
    const y2 = Math.sin((endAngle - 90) * Math.PI / 180) * (size / 2);
    
    const pathData = [
      `M ${size / 2} ${size / 2}`,
      `L ${size / 2 + x1} ${size / 2 + y1}`,
      `A ${size / 2} ${size / 2} 0 ${largeArcFlag} 1 ${size / 2 + x2} ${size / 2 + y2}`,
      'Z'
    ].join(' ');
    
    return {
      pathData,
      color: getStatusColor(item.name as any) || `hsl(${index * 60}, 70%, 50%)`,
      ...item
    };
  });
  
  return (
    <div className="simple-pie-chart" style={{ textAlign: 'center' }}>
      <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600' }}>{title}</h3>
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <svg width={size} height={size} style={{ display: 'block' }}>
          {segments.map((segment, index) => (
            <path
              key={index}
              d={segment.pathData}
              fill={segment.color}
              stroke="#fff"
              strokeWidth="2"
              title={`${segment.name}: ${segment.value} (${segment.percentage}%)`}
            />
          ))}
        </svg>
        <div style={{ 
          position: 'absolute', 
          top: '50%', 
          left: '50%', 
          transform: 'translate(-50%, -50%)',
          fontSize: '14px',
          fontWeight: '600',
          color: '#666'
        }}>
          Total<br/>{data.reduce((sum, item) => sum + item.value, 0)}
        </div>
      </div>
      <div style={{ marginTop: '12px', fontSize: '12px' }}>
        {segments.map((segment, index) => (
          <div key={index} style={{ 
            display: 'inline-block', 
            margin: '4px 8px',
            fontSize: '11px'
          }}>
            <span style={{ 
              display: 'inline-block',
              width: '12px',
              height: '12px',
              backgroundColor: segment.color,
              marginRight: '4px',
              verticalAlign: 'middle',
              borderRadius: '2px'
            }}></span>
            <span style={{ verticalAlign: 'middle' }}>
              {segment.name} ({segment.percentage}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Simple bar chart implementation
 */
interface SimpleBarChartProps {
  data: ChartDataPoint[];
  title: string;
  height?: number;
}

const SimpleBarChart: React.FC<SimpleBarChartProps> = ({ data, title, height = 200 }) => {
  const maxValue = Math.max(...data.map(item => item.value));
  const barWidth = 40;
  const spacing = 20;
  const width = data.length * (barWidth + spacing) + spacing;
  
  return (
    <div className="simple-bar-chart" style={{ textAlign: 'center' }}>
      <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600' }}>{title}</h3>
      <svg width={width} height={height + 40} style={{ display: 'block', margin: '0 auto' }}>
        {data.map((item, index) => {
          const barHeight = (item.value / maxValue) * height;
          const x = spacing + index * (barWidth + spacing);
          const y = height - barHeight;
          
          return (
            <g key={index}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                fill={getStatusColor(item.name as any) || `hsl(${index * 60}, 70%, 50%)`}
                stroke="#fff"
                strokeWidth="1"
                title={`${item.name}: ${item.value}`}
              />
              <text
                x={x + barWidth / 2}
                y={height + 15}
                textAnchor="middle"
                fontSize="10"
                fill="#666"
              >
                {item.name}
              </text>
              <text
                x={x + barWidth / 2}
                y={y - 5}
                textAnchor="middle"
                fontSize="11"
                fill="#333"
                fontWeight="600"
              >
                {item.value}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/**
 * Simple line chart for trends
 */
interface SimpleLineChartProps {
  data: TrendDataPoint[];
  title: string;
  height?: number;
}

const SimpleLineChart: React.FC<SimpleLineChartProps> = ({ data, title, height = 200 }) => {
  if (!data || data.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <h3>{title}</h3>
        <p style={{ color: '#666' }}>No trend data available</p>
      </div>
    );
  }
  
  const maxValue = Math.max(...data.map(item => Math.max(item.completed, item.created, item.cancelled)));
  const width = 400;
  const padding = 40;
  const chartWidth = width - 2 * padding;
  const chartHeight = height - 2 * padding;
  
  const getX = (index: number) => padding + (index / (data.length - 1)) * chartWidth;
  const getY = (value: number) => padding + chartHeight - (value / maxValue) * chartHeight;
  
  const createPath = (values: number[]) => {
    return values.map((value, index) => 
      `${index === 0 ? 'M' : 'L'} ${getX(index)} ${getY(value)}`
    ).join(' ');
  };
  
  return (
    <div className="simple-line-chart" style={{ textAlign: 'center' }}>
      <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600' }}>{title}</h3>
      <svg width={width} height={height} style={{ display: 'block', margin: '0 auto' }}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map(ratio => (
          <line
            key={ratio}
            x1={padding}
            y1={padding + chartHeight * ratio}
            x2={width - padding}
            y2={padding + chartHeight * ratio}
            stroke="#f0f0f0"
            strokeWidth="1"
          />
        ))}
        
        {/* Completed orders line */}
        <path
          d={createPath(data.map(d => d.completed))}
          fill="none"
          stroke="#52c41a"
          strokeWidth="2"
        />
        
        {/* Created orders line */}
        <path
          d={createPath(data.map(d => d.created))}
          fill="none"
          stroke="#1890ff"
          strokeWidth="2"
        />
        
        {/* Cancelled orders line */}
        <path
          d={createPath(data.map(d => d.cancelled))}
          fill="none"
          stroke="#f5222d"
          strokeWidth="2"
        />
        
        {/* Data points */}
        {data.map((item, index) => (
          <g key={index}>
            <circle cx={getX(index)} cy={getY(item.completed)} r="3" fill="#52c41a" />
            <circle cx={getX(index)} cy={getY(item.created)} r="3" fill="#1890ff" />
            <circle cx={getX(index)} cy={getY(item.cancelled)} r="3" fill="#f5222d" />
            
            {/* Date labels */}
            <text
              x={getX(index)}
              y={height - 10}
              textAnchor="middle"
              fontSize="9"
              fill="#666"
            >
              {item.date.split('-')[2]}
            </text>
          </g>
        ))}
        
        {/* Y-axis labels */}
        {[0, 0.25, 0.5, 0.75, 1].map(ratio => (
          <text
            key={ratio}
            x={padding - 10}
            y={padding + chartHeight * ratio + 4}
            textAnchor="end"
            fontSize="10"
            fill="#666"
          >
            {Math.round(maxValue * (1 - ratio))}
          </text>
        ))}
      </svg>
      
      {/* Legend */}
      <div style={{ marginTop: '16px', fontSize: '12px' }}>
        <span style={{ color: '#52c41a', marginRight: '16px' }}>● Completed</span>
        <span style={{ color: '#1890ff', marginRight: '16px' }}>● Created</span>
        <span style={{ color: '#f5222d' }}>● Cancelled</span>
      </div>
    </div>
  );
};

/**
 * Main OrderCharts component
 */
export const OrderCharts: React.FC<OrderChartsProps> = ({ 
  statistics, 
  trends, 
  productivity,
  className 
}) => {
  const statusChartData = prepareStatusChartData(statistics);
  const equipmentChartData = prepareEquipmentChartData(statistics);
  
  const containerStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '24px',
    padding: '16px',
    backgroundColor: '#f5f5f5',
    borderRadius: '8px'
  };
  
  const chartContainerStyle: React.CSSProperties = {
    backgroundColor: '#fff',
    borderRadius: '8px',
    padding: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  };
  
  return (
    <div className={`order-charts ${className || ''}`} style={containerStyle}>
      {/* Status Distribution Chart */}
      <div style={chartContainerStyle}>
        <SimplePieChart 
          data={statusChartData}
          title="Orders by Status"
          size={200}
        />
      </div>
      
      {/* Equipment Distribution Chart */}
      {equipmentChartData.length > 0 && (
        <div style={chartContainerStyle}>
          <SimpleBarChart 
            data={equipmentChartData.slice(0, 10)} // Show top 10 equipment
            title="Orders by Equipment"
            height={200}
          />
        </div>
      )}
      
      {/* Trends Chart */}
      {trends && trends.length > 0 && (
        <div style={{ ...chartContainerStyle, gridColumn: 'span 2' }}>
          <SimpleLineChart 
            data={trends}
            title="Order Trends (Last 7 Days)"
            height={250}
          />
        </div>
      )}
      
      {/* Productivity Metrics */}
      {productivity && (
        <div style={chartContainerStyle}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600' }}>
            Productivity Metrics
          </h3>
          <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
            <div style={{ marginBottom: '8px' }}>
              <strong>Orders/Hour:</strong> {productivity.ordersPerHour.toFixed(2)}
            </div>
            <div style={{ marginBottom: '8px' }}>
              <strong>Avg Process Time:</strong> {productivity.averageProcessingTime.toFixed(1)} min
            </div>
            <div style={{ marginBottom: '8px' }}>
              <strong>Efficiency:</strong> {productivity.efficiency}%
            </div>
            <div>
              <strong>Daily Throughput:</strong> {productivity.throughput} orders
            </div>
          </div>
          
          {/* Efficiency bar */}
          <div style={{ marginTop: '16px' }}>
            <div style={{ fontSize: '12px', marginBottom: '4px', color: '#666' }}>
              Efficiency Rate
            </div>
            <div style={{ 
              width: '100%',
              height: '8px',
              backgroundColor: '#f0f0f0',
              borderRadius: '4px',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${productivity.efficiency}%`,
                height: '100%',
                backgroundColor: productivity.efficiency >= 80 ? '#52c41a' : 
                               productivity.efficiency >= 60 ? '#faad14' : '#f5222d',
                transition: 'width 0.3s ease'
              }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Individual chart components for flexible usage
 */
export { SimplePieChart, SimpleBarChart, SimpleLineChart };

export default OrderCharts;