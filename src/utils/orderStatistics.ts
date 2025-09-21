/**
 * Order statistics utility functions for N4 TOS Frontend
 * These functions calculate various statistics from order data
 */

import { TransportOrder, OrderStatus, OrderStatistics } from '../types/order.types';

/**
 * Calculate comprehensive statistics from an array of transport orders
 */
export function calculateOrderStatistics(orders: TransportOrder[]): OrderStatistics {
  const totalOrders = orders.length;
  
  // Count orders by status
  const ordersByStatus = orders.reduce((acc, order) => {
    acc[order.toStatus] = (acc[order.toStatus] || 0) + 1;
    return acc;
  }, {} as Record<OrderStatus, number>);

  // Ensure all statuses are present with 0 count if not found
  const completeOrdersByStatus: Record<OrderStatus, number> = {
    [OrderStatus.ENTERED]: ordersByStatus[OrderStatus.ENTERED] || 0,
    [OrderStatus.WORKING]: ordersByStatus[OrderStatus.WORKING] || 0,
    [OrderStatus.COMPLETE]: ordersByStatus[OrderStatus.COMPLETE] || 0,
    [OrderStatus.CANCELLED]: ordersByStatus[OrderStatus.CANCELLED] || 0,
    [OrderStatus.SUSPENDED]: ordersByStatus[OrderStatus.SUSPENDED] || 0,
    [OrderStatus.FAILED]: ordersByStatus[OrderStatus.FAILED] || 0,
  };

  // Count orders by equipment
  const ordersByEquipment = orders.reduce((acc, order) => {
    if (order.equipmentId) {
      acc[order.equipmentId] = (acc[order.equipmentId] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  // Calculate derived metrics
  const activeOrders = completeOrdersByStatus[OrderStatus.ENTERED] + 
                      completeOrdersByStatus[OrderStatus.WORKING] + 
                      completeOrdersByStatus[OrderStatus.SUSPENDED];
  const completedOrders = completeOrdersByStatus[OrderStatus.COMPLETE];
  const cancelledOrders = completeOrdersByStatus[OrderStatus.CANCELLED] + 
                         completeOrdersByStatus[OrderStatus.FAILED];

  // Calculate average completion time for completed orders
  const completedOrdersWithTime = orders.filter(order => 
    order.toStatus === OrderStatus.COMPLETE && 
    order.actualTime !== undefined && 
    order.actualTime > 0
  );
  
  const averageCompletionTime = completedOrdersWithTime.length > 0
    ? completedOrdersWithTime.reduce((sum, order) => sum + (order.actualTime || 0), 0) / completedOrdersWithTime.length
    : 0;

  return {
    totalOrders,
    activeOrders,
    completedOrders,
    cancelledOrders,
    averageCompletionTime: Math.round(averageCompletionTime * 100) / 100, // Round to 2 decimal places
    ordersByStatus: completeOrdersByStatus,
    ordersByEquipment,
  };
}

/**
 * Calculate completion rate percentage
 */
export function calculateCompletionRate(statistics: OrderStatistics): number {
  if (statistics.totalOrders === 0) return 0;
  return Math.round((statistics.completedOrders / statistics.totalOrders) * 100);
}

/**
 * Calculate cancellation rate percentage
 */
export function calculateCancellationRate(statistics: OrderStatistics): number {
  if (statistics.totalOrders === 0) return 0;
  return Math.round((statistics.cancelledOrders / statistics.totalOrders) * 100);
}

/**
 * Get the most active equipment based on order count
 */
export function getMostActiveEquipment(statistics: OrderStatistics): { equipmentId: string; count: number } | null {
  const equipmentEntries = Object.entries(statistics.ordersByEquipment);
  if (equipmentEntries.length === 0) return null;
  
  const [equipmentId, count] = equipmentEntries.reduce((max, current) => 
    current[1] > max[1] ? current : max
  );
  
  return { equipmentId, count };
}

/**
 * Get orders by time period (today, this week, this month)
 */
export function getOrdersByTimePeriod(orders: TransportOrder[], period: 'today' | 'week' | 'month'): TransportOrder[] {
  const now = new Date();
  let startDate: Date;

  switch (period) {
    case 'today':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'week':
      const dayOfWeek = now.getDay();
      startDate = new Date(now.getTime() - (dayOfWeek * 24 * 60 * 60 * 1000));
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    default:
      return orders;
  }

  return orders.filter(order => {
    const orderDate = order.created ? new Date(order.created) : null;
    return orderDate && orderDate >= startDate;
  });
}

/**
 * Calculate productivity metrics
 */
export interface ProductivityMetrics {
  ordersPerHour: number;
  averageProcessingTime: number;
  efficiency: number; // percentage of on-time completions
  throughput: number; // orders completed per day
}

export function calculateProductivityMetrics(orders: TransportOrder[]): ProductivityMetrics {
  const completedOrders = orders.filter(order => order.toStatus === OrderStatus.COMPLETE);
  const totalHours = 24; // Assuming 24-hour operation
  
  // Calculate orders per hour (based on completed orders)
  const ordersPerHour = completedOrders.length / totalHours;
  
  // Calculate average processing time
  const ordersWithTimes = completedOrders.filter(order => 
    order.startedAt && order.completedAt
  );
  
  let averageProcessingTime = 0;
  if (ordersWithTimes.length > 0) {
    const totalProcessingTime = ordersWithTimes.reduce((sum, order) => {
      const startTime = new Date(order.startedAt!).getTime();
      const endTime = new Date(order.completedAt!).getTime();
      return sum + (endTime - startTime);
    }, 0);
    averageProcessingTime = totalProcessingTime / ordersWithTimes.length / (1000 * 60); // Convert to minutes
  }
  
  // Calculate efficiency (orders completed within estimated time)
  const onTimeOrders = completedOrders.filter(order => 
    order.actualTime && order.estimatedTime && order.actualTime <= order.estimatedTime
  );
  const efficiency = completedOrders.length > 0 ? (onTimeOrders.length / completedOrders.length) * 100 : 0;
  
  // Calculate throughput (orders per day)
  const throughput = completedOrders.length; // Assuming daily view
  
  return {
    ordersPerHour: Math.round(ordersPerHour * 100) / 100,
    averageProcessingTime: Math.round(averageProcessingTime * 100) / 100,
    efficiency: Math.round(efficiency),
    throughput,
  };
}

/**
 * Prepare chart data for status distribution
 */
export interface ChartDataPoint {
  name: string;
  value: number;
  percentage: number;
}

export function prepareStatusChartData(statistics: OrderStatistics): ChartDataPoint[] {
  return Object.entries(statistics.ordersByStatus).map(([status, count]) => ({
    name: status,
    value: count,
    percentage: statistics.totalOrders > 0 ? Math.round((count / statistics.totalOrders) * 100) : 0,
  }));
}

/**
 * Prepare chart data for equipment distribution
 */
export function prepareEquipmentChartData(statistics: OrderStatistics): ChartDataPoint[] {
  const totalEquipmentOrders = Object.values(statistics.ordersByEquipment).reduce((sum, count) => sum + count, 0);
  
  return Object.entries(statistics.ordersByEquipment).map(([equipment, count]) => ({
    name: equipment,
    value: count,
    percentage: totalEquipmentOrders > 0 ? Math.round((count / totalEquipmentOrders) * 100) : 0,
  }));
}

/**
 * Generate trend data for the last N days
 */
export interface TrendDataPoint {
  date: string;
  completed: number;
  created: number;
  cancelled: number;
}

export function generateTrendData(orders: TransportOrder[], days: number = 7): TrendDataPoint[] {
  const today = new Date();
  const trendData: TrendDataPoint[] = [];
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateString = date.toISOString().split('T')[0];
    
    const dayOrders = orders.filter(order => {
      const orderDate = order.created ? new Date(order.created).toISOString().split('T')[0] : null;
      return orderDate === dateString;
    });
    
    const completedCount = dayOrders.filter(order => order.toStatus === OrderStatus.COMPLETE).length;
    const cancelledCount = dayOrders.filter(order => 
      order.toStatus === OrderStatus.CANCELLED || order.toStatus === OrderStatus.FAILED
    ).length;
    
    trendData.push({
      date: dateString,
      completed: completedCount,
      created: dayOrders.length,
      cancelled: cancelledCount,
    });
  }
  
  return trendData;
}

/**
 * Get real-time statistics that update frequently
 */
export function getRealTimeStatistics(orders: TransportOrder[]) {
  const currentTime = new Date();
  const oneHourAgo = new Date(currentTime.getTime() - (60 * 60 * 1000));
  
  const recentOrders = orders.filter(order => {
    const orderTime = order.updated ? new Date(order.updated) : new Date(order.created || 0);
    return orderTime >= oneHourAgo;
  });
  
  const workingOrders = orders.filter(order => order.toStatus === OrderStatus.WORKING);
  const queuedOrders = orders.filter(order => order.toStatus === OrderStatus.ENTERED);
  
  return {
    recentActivity: recentOrders.length,
    currentlyWorking: workingOrders.length,
    inQueue: queuedOrders.length,
    lastUpdateTime: currentTime.toISOString(),
  };
}

/**
 * Format time duration for display
 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${Math.round(minutes)}m`;
  } else if (minutes < 1440) { // Less than 24 hours
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = Math.round(minutes % 60);
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  } else {
    const days = Math.floor(minutes / 1440);
    const remainingHours = Math.floor((minutes % 1440) / 60);
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
  }
}

/**
 * Get status color mapping for consistent UI
 */
export function getStatusColor(status: OrderStatus): string {
  const colorMap: Record<OrderStatus, string> = {
    [OrderStatus.ENTERED]: '#1890ff',    // Blue
    [OrderStatus.WORKING]: '#faad14',    // Orange  
    [OrderStatus.COMPLETE]: '#52c41a',   // Green
    [OrderStatus.CANCELLED]: '#f5222d',  // Red
    [OrderStatus.SUSPENDED]: '#fa8c16',  // Dark orange
    [OrderStatus.FAILED]: '#a8071a',     // Dark red
  };
  
  return colorMap[status] || '#d9d9d9';
}