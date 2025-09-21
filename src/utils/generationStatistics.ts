/**
 * Generation Statistics Utilities for N4 TOS Frontend
 * Provides helper functions for calculating, formatting, and analyzing generation data
 */

import {
  GenerationHistoryEntry,
  GenerationAnalytics,
  GenerationJobStatus,
  GenerationScenarioType,
  TimeSeriesData,
  PerformanceMetrics,
  BatchStatistics,
  GenerationJob
} from '../types/generation.types';

/**
 * Aggregated statistics interface
 */
export interface AggregatedStatistics {
  totalJobs: number;
  totalOrdersGenerated: number;
  successfulJobs: number;
  failedJobs: number;
  successRate: number;
  averageJobDuration: number;
  averageOrdersPerJob: number;
  mostUsedScenarioType: GenerationScenarioType | null;
  peakGenerationDay: Date | null;
  totalTimeSpent: number; // in milliseconds
}

/**
 * Time period statistics
 */
export interface TimePeriodStats {
  period: string;
  jobCount: number;
  orderCount: number;
  successRate: number;
  averageDuration: number;
}

/**
 * Scenario performance data
 */
export interface ScenarioPerformance {
  scenarioType: GenerationScenarioType;
  totalJobs: number;
  totalOrders: number;
  successRate: number;
  averageDuration: number;
  averageOrdersPerSecond: number;
  efficiency: number; // orders per millisecond
}

/**
 * Calculate aggregated statistics from history entries
 */
export function calculateAggregatedStatistics(entries: GenerationHistoryEntry[]): AggregatedStatistics {
  if (entries.length === 0) {
    return {
      totalJobs: 0,
      totalOrdersGenerated: 0,
      successfulJobs: 0,
      failedJobs: 0,
      successRate: 0,
      averageJobDuration: 0,
      averageOrdersPerJob: 0,
      mostUsedScenarioType: null,
      peakGenerationDay: null,
      totalTimeSpent: 0,
    };
  }

  const totalJobs = entries.length;
  const totalOrdersGenerated = entries.reduce((sum, entry) => sum + entry.orderCount, 0);
  const successfulJobs = entries.filter(entry => entry.status === GenerationJobStatus.COMPLETED).length;
  const failedJobs = entries.filter(entry => entry.status === GenerationJobStatus.FAILED).length;
  const successRate = totalJobs > 0 ? (successfulJobs / totalJobs) * 100 : 0;
  
  const jobsWithDuration = entries.filter(entry => entry.duration && entry.duration > 0);
  const averageJobDuration = jobsWithDuration.length > 0 
    ? jobsWithDuration.reduce((sum, entry) => sum + (entry.duration || 0), 0) / jobsWithDuration.length
    : 0;
  
  const averageOrdersPerJob = totalJobs > 0 ? totalOrdersGenerated / totalJobs : 0;
  
  // Find most used scenario type
  const scenarioTypeCounts: Record<string, number> = {};
  entries.forEach(entry => {
    // Extract scenario type from scenario name (assuming format like "BULK_Scenario" or similar)
    const scenarioType = extractScenarioTypeFromName(entry.scenarioName);
    scenarioTypeCounts[scenarioType] = (scenarioTypeCounts[scenarioType] || 0) + 1;
  });
  
  const mostUsedScenarioType = Object.keys(scenarioTypeCounts).length > 0
    ? Object.entries(scenarioTypeCounts).sort(([,a], [,b]) => b - a)[0][0] as GenerationScenarioType
    : null;
  
  // Find peak generation day
  const dailyCounts: Record<string, number> = {};
  entries.forEach(entry => {
    const day = entry.startTime.toISOString().split('T')[0];
    dailyCounts[day] = (dailyCounts[day] || 0) + entry.orderCount;
  });
  
  const peakGenerationDay = Object.keys(dailyCounts).length > 0
    ? new Date(Object.entries(dailyCounts).sort(([,a], [,b]) => b - a)[0][0])
    : null;
  
  const totalTimeSpent = entries.reduce((sum, entry) => sum + (entry.duration || 0), 0);

  return {
    totalJobs,
    totalOrdersGenerated,
    successfulJobs,
    failedJobs,
    successRate,
    averageJobDuration,
    averageOrdersPerJob,
    mostUsedScenarioType,
    peakGenerationDay,
    totalTimeSpent,
  };
}

/**
 * Calculate statistics by time period (daily, weekly, monthly)
 */
export function calculateTimePeriodStatistics(
  entries: GenerationHistoryEntry[],
  period: 'day' | 'week' | 'month'
): TimePeriodStats[] {
  const periodGroups: Record<string, GenerationHistoryEntry[]> = {};
  
  entries.forEach(entry => {
    const periodKey = formatPeriodKey(entry.startTime, period);
    if (!periodGroups[periodKey]) {
      periodGroups[periodKey] = [];
    }
    periodGroups[periodKey].push(entry);
  });
  
  return Object.entries(periodGroups)
    .map(([periodKey, periodEntries]) => {
      const jobCount = periodEntries.length;
      const orderCount = periodEntries.reduce((sum, entry) => sum + entry.orderCount, 0);
      const successfulJobs = periodEntries.filter(entry => entry.status === GenerationJobStatus.COMPLETED).length;
      const successRate = jobCount > 0 ? (successfulJobs / jobCount) * 100 : 0;
      const jobsWithDuration = periodEntries.filter(entry => entry.duration && entry.duration > 0);
      const averageDuration = jobsWithDuration.length > 0
        ? jobsWithDuration.reduce((sum, entry) => sum + (entry.duration || 0), 0) / jobsWithDuration.length
        : 0;
      
      return {
        period: periodKey,
        jobCount,
        orderCount,
        successRate,
        averageDuration,
      };
    })
    .sort((a, b) => a.period.localeCompare(b.period));
}

/**
 * Calculate scenario performance metrics
 */
export function calculateScenarioPerformance(entries: GenerationHistoryEntry[]): ScenarioPerformance[] {
  const scenarioGroups: Record<GenerationScenarioType, GenerationHistoryEntry[]> = {} as any;
  
  entries.forEach(entry => {
    const scenarioType = extractScenarioTypeFromName(entry.scenarioName);
    if (!scenarioGroups[scenarioType]) {
      scenarioGroups[scenarioType] = [];
    }
    scenarioGroups[scenarioType].push(entry);
  });
  
  return Object.entries(scenarioGroups).map(([scenarioType, scenarioEntries]) => {
    const totalJobs = scenarioEntries.length;
    const totalOrders = scenarioEntries.reduce((sum, entry) => sum + entry.orderCount, 0);
    const successfulJobs = scenarioEntries.filter(entry => entry.status === GenerationJobStatus.COMPLETED).length;
    const successRate = totalJobs > 0 ? (successfulJobs / totalJobs) * 100 : 0;
    
    const jobsWithDuration = scenarioEntries.filter(entry => entry.duration && entry.duration > 0);
    const averageDuration = jobsWithDuration.length > 0
      ? jobsWithDuration.reduce((sum, entry) => sum + (entry.duration || 0), 0) / jobsWithDuration.length
      : 0;
    
    const averageOrdersPerSecond = averageDuration > 0 ? (totalOrders / totalJobs) / (averageDuration / 1000) : 0;
    const efficiency = averageDuration > 0 ? (totalOrders / totalJobs) / averageDuration : 0;
    
    return {
      scenarioType: scenarioType as GenerationScenarioType,
      totalJobs,
      totalOrders,
      successRate,
      averageDuration,
      averageOrdersPerSecond,
      efficiency,
    };
  }).sort((a, b) => b.totalJobs - a.totalJobs);
}

/**
 * Convert time series data to chart-friendly format
 */
export function prepareTimeSeriesForChart(data: TimeSeriesData[]): Array<{
  x: string;
  y: number;
  timestamp: Date;
  label?: string;
}> {
  return data.map(point => ({
    x: formatDateForChart(point.timestamp),
    y: point.value,
    timestamp: point.timestamp,
    label: point.label,
  }));
}

/**
 * Calculate performance trends over time
 */
export function calculatePerformanceTrends(
  entries: GenerationHistoryEntry[],
  windowSize: number = 10
): Array<{
  period: string;
  averageJobsPerDay: number;
  averageOrdersPerDay: number;
  averageSuccessRate: number;
  averageEfficiency: number;
}> {
  if (entries.length < windowSize) {
    return [];
  }
  
  const sortedEntries = [...entries].sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  const trends: Array<{
    period: string;
    averageJobsPerDay: number;
    averageOrdersPerDay: number;
    averageSuccessRate: number;
    averageEfficiency: number;
  }> = [];
  
  for (let i = windowSize; i <= sortedEntries.length; i++) {
    const window = sortedEntries.slice(i - windowSize, i);
    const startDate = window[0].startTime;
    const endDate = window[window.length - 1].startTime;
    const daysDiff = Math.max(1, (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    
    const totalJobs = window.length;
    const totalOrders = window.reduce((sum, entry) => sum + entry.orderCount, 0);
    const successfulJobs = window.filter(entry => entry.status === GenerationJobStatus.COMPLETED).length;
    const successRate = totalJobs > 0 ? (successfulJobs / totalJobs) * 100 : 0;
    
    const jobsWithDuration = window.filter(entry => entry.duration && entry.duration > 0);
    const averageEfficiency = jobsWithDuration.length > 0
      ? jobsWithDuration.reduce((sum, entry) => sum + ((entry.orderCount) / (entry.duration || 1)), 0) / jobsWithDuration.length
      : 0;
    
    trends.push({
      period: formatDateForChart(endDate),
      averageJobsPerDay: totalJobs / daysDiff,
      averageOrdersPerDay: totalOrders / daysDiff,
      averageSuccessRate: successRate,
      averageEfficiency,
    });
  }
  
  return trends;
}

/**
 * Format duration in human-readable format
 */
export function formatDuration(milliseconds: number): string {
  if (milliseconds < 1000) {
    return `${milliseconds}ms`;
  }
  
  const seconds = Math.floor(milliseconds / 1000);
  
  if (seconds < 60) {
    return `${seconds}s`;
  }
  
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  if (minutes < 60) {
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (hours < 24) {
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  }
  
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  
  return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
}

/**
 * Format number with appropriate suffix (K, M, B)
 */
export function formatLargeNumber(value: number): string {
  if (value < 1000) {
    return value.toString();
  }
  
  if (value < 1000000) {
    return `${(value / 1000).toFixed(1)}K`;
  }
  
  if (value < 1000000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  
  return `${(value / 1000000000).toFixed(1)}B`;
}

/**
 * Format percentage with specified decimal places
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * Calculate success rate color for UI
 */
export function getSuccessRateColor(successRate: number): string {
  if (successRate >= 95) return '#52c41a'; // green
  if (successRate >= 85) return '#faad14'; // yellow
  if (successRate >= 70) return '#fa8c16'; // orange
  return '#f5222d'; // red
}

/**
 * Calculate performance score (0-100) based on multiple metrics
 */
export function calculatePerformanceScore(metrics: PerformanceMetrics): number {
  const {
    averageOrdersPerSecond,
    peakOrdersPerSecond,
    averageBatchDuration,
    errorRate,
    resourceUtilization
  } = metrics;
  
  // Normalize each metric to 0-100 scale (this is simplified - real implementation would need benchmarks)
  const throughputScore = Math.min(100, (averageOrdersPerSecond / 10) * 100); // assuming 10 orders/sec is perfect
  const peakScore = Math.min(100, (peakOrdersPerSecond / 20) * 100); // assuming 20 orders/sec peak is perfect
  const durationScore = Math.max(0, 100 - (averageBatchDuration / 1000)); // lower duration is better
  const errorScore = Math.max(0, 100 - (errorRate * 100)); // lower error rate is better
  const utilizationScore = Math.min(100, resourceUtilization * 100); // higher utilization is better (but not > 100%)
  
  // Weighted average
  return (
    throughputScore * 0.3 +
    peakScore * 0.2 +
    durationScore * 0.2 +
    errorScore * 0.2 +
    utilizationScore * 0.1
  );
}

/**
 * Get status badge color for generation job status
 */
export function getStatusColor(status: GenerationJobStatus): string {
  switch (status) {
    case GenerationJobStatus.COMPLETED:
      return '#52c41a'; // green
    case GenerationJobStatus.RUNNING:
      return '#1890ff'; // blue
    case GenerationJobStatus.PENDING:
      return '#faad14'; // yellow
    case GenerationJobStatus.PAUSED:
      return '#fa8c16'; // orange
    case GenerationJobStatus.FAILED:
      return '#f5222d'; // red
    case GenerationJobStatus.CANCELLED:
      return '#8c8c8c'; // gray
    default:
      return '#d9d9d9'; // light gray
  }
}

/**
 * Extract scenario type from scenario name (helper function)
 */
function extractScenarioTypeFromName(scenarioName: string): GenerationScenarioType {
  const upperName = scenarioName.toUpperCase();
  
  if (upperName.includes('BULK')) return GenerationScenarioType.BULK;
  if (upperName.includes('STRESS')) return GenerationScenarioType.STRESS_TEST;
  if (upperName.includes('EQUIPMENT')) return GenerationScenarioType.EQUIPMENT_SPECIFIC;
  if (upperName.includes('TIME')) return GenerationScenarioType.TIME_BASED;
  if (upperName.includes('CUSTOM')) return GenerationScenarioType.CUSTOM;
  
  return GenerationScenarioType.BASIC;
}

/**
 * Format period key for grouping
 */
function formatPeriodKey(date: Date, period: 'day' | 'week' | 'month'): string {
  switch (period) {
    case 'day':
      return date.toISOString().split('T')[0];
    case 'week':
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      return weekStart.toISOString().split('T')[0];
    case 'month':
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    default:
      return date.toISOString().split('T')[0];
  }
}

/**
 * Format date for chart display
 */
function formatDateForChart(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

/**
 * Calculate efficiency rating based on orders per time
 */
export function calculateEfficiencyRating(
  totalOrders: number,
  totalDuration: number
): 'Excellent' | 'Good' | 'Average' | 'Poor' {
  const ordersPerSecond = totalDuration > 0 ? totalOrders / (totalDuration / 1000) : 0;
  
  if (ordersPerSecond >= 10) return 'Excellent';
  if (ordersPerSecond >= 5) return 'Good';
  if (ordersPerSecond >= 1) return 'Average';
  return 'Poor';
}

/**
 * Generate summary insights from analytics data
 */
export function generateInsights(analytics: GenerationAnalytics): string[] {
  const insights: string[] = [];
  
  // Success rate insights
  if (analytics.successRate >= 95) {
    insights.push('Excellent success rate - system is performing very well');
  } else if (analytics.successRate < 70) {
    insights.push('Low success rate detected - investigate common failure causes');
  }
  
  // Performance insights
  if (analytics.performanceMetrics.errorRate > 0.1) {
    insights.push('High error rate detected - review generation configurations');
  }
  
  // Usage insights
  const totalJobs = Object.values(analytics.jobsByStatus).reduce((sum, count) => sum + count, 0);
  if (totalJobs === 0) {
    insights.push('No generation jobs found - start creating orders to see analytics');
  } else if (totalJobs < 10) {
    insights.push('Limited data available - more generation jobs needed for better insights');
  }
  
  // Scenario insights
  const scenarioCounts = Object.values(analytics.jobsByScenarioType);
  const maxCount = Math.max(...scenarioCounts);
  const mostUsedScenario = Object.entries(analytics.jobsByScenarioType)
    .find(([, count]) => count === maxCount)?.[0];
  
  if (mostUsedScenario && maxCount > 0) {
    insights.push(`Most used scenario type: ${mostUsedScenario.replace('_', ' ')}`);
  }
  
  return insights;
}