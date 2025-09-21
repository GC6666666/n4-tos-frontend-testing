/**
 * Custom hook for managing order statistics data
 * Provides real-time statistics with auto-refresh capabilities
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  OrderStatistics, 
  TransportOrder, 
  OrderSearchParams 
} from '../types/order.types';
import { orderService } from '../services/orderService';
import { 
  calculateOrderStatistics,
  calculateProductivityMetrics,
  getRealTimeStatistics,
  generateTrendData,
  getOrdersByTimePeriod,
  ProductivityMetrics,
  TrendDataPoint
} from '../utils/orderStatistics';

export interface UseOrderStatisticsOptions {
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
  includeProductivity?: boolean;
  includeTrends?: boolean;
  trendDays?: number;
}

export interface UseOrderStatisticsReturn {
  // Core data
  statistics: OrderStatistics | null;
  orders: TransportOrder[];
  productivity: ProductivityMetrics | null;
  trends: TrendDataPoint[];
  realTimeData: ReturnType<typeof getRealTimeStatistics> | null;
  
  // Loading states
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  
  // Actions
  refresh: () => Promise<void>;
  setAutoRefresh: (enabled: boolean) => void;
  filterByPeriod: (period: 'today' | 'week' | 'month') => void;
  
  // Metadata
  lastUpdated: Date | null;
  refreshCount: number;
}

const DEFAULT_OPTIONS: UseOrderStatisticsOptions = {
  autoRefresh: true,
  refreshInterval: 30000, // 30 seconds
  includeProductivity: true,
  includeTrends: true,
  trendDays: 7,
};

export function useOrderStatistics(
  searchParams?: OrderSearchParams,
  options: UseOrderStatisticsOptions = {}
): UseOrderStatisticsReturn {
  const mergedOptions = { ...DEFAULT_OPTIONS, ...options };
  
  // Core state
  const [statistics, setStatistics] = useState<OrderStatistics | null>(null);
  const [orders, setOrders] = useState<TransportOrder[]>([]);
  const [productivity, setProductivity] = useState<ProductivityMetrics | null>(null);
  const [trends, setTrends] = useState<TrendDataPoint[]>([]);
  const [realTimeData, setRealTimeData] = useState<ReturnType<typeof getRealTimeStatistics> | null>(null);
  
  // Loading states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Control states
  const [autoRefresh, setAutoRefreshState] = useState(mergedOptions.autoRefresh || false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  
  // Period filter
  const [currentPeriod, setCurrentPeriod] = useState<'today' | 'week' | 'month' | 'all'>('all');
  
  // Refs for cleanup
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  /**
   * Fetch orders and calculate statistics
   */
  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      // Cancel any ongoing request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      abortControllerRef.current = new AbortController();
      
      if (!isRefresh) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      
      setError(null);

      // Fetch orders with search parameters
      const ordersResponse = await orderService.getOrders({
        ...searchParams,
        pageSize: 1000, // Get all orders for statistics
      });

      const allOrders = ordersResponse.orders;
      
      // Apply period filter if needed
      const filteredOrders = currentPeriod === 'all' 
        ? allOrders 
        : getOrdersByTimePeriod(allOrders, currentPeriod);

      // Calculate core statistics
      const calculatedStats = calculateOrderStatistics(filteredOrders);
      
      // Calculate additional metrics if requested
      let productivityMetrics: ProductivityMetrics | null = null;
      if (mergedOptions.includeProductivity) {
        productivityMetrics = calculateProductivityMetrics(filteredOrders);
      }
      
      // Generate trend data if requested
      let trendData: TrendDataPoint[] = [];
      if (mergedOptions.includeTrends) {
        trendData = generateTrendData(allOrders, mergedOptions.trendDays);
      }
      
      // Get real-time data
      const realTime = getRealTimeStatistics(allOrders);

      // Update state
      setOrders(allOrders);
      setStatistics(calculatedStats);
      setProductivity(productivityMetrics);
      setTrends(trendData);
      setRealTimeData(realTime);
      setLastUpdated(new Date());
      setRefreshCount(prev => prev + 1);
      
    } catch (err) {
      // Don't set error if request was aborted
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Failed to fetch order statistics:', err);
        setError(err.message || 'Failed to fetch order statistics');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      abortControllerRef.current = null;
    }
  }, [searchParams, currentPeriod, mergedOptions.includeProductivity, mergedOptions.includeTrends, mergedOptions.trendDays]);

  /**
   * Manual refresh function
   */
  const refresh = useCallback(async () => {
    await fetchData(true);
  }, [fetchData]);

  /**
   * Set auto-refresh state and manage interval
   */
  const setAutoRefresh = useCallback((enabled: boolean) => {
    setAutoRefreshState(enabled);
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    if (enabled && mergedOptions.refreshInterval) {
      intervalRef.current = setInterval(() => {
        fetchData(true);
      }, mergedOptions.refreshInterval);
    }
  }, [fetchData, mergedOptions.refreshInterval]);

  /**
   * Filter by time period
   */
  const filterByPeriod = useCallback((period: 'today' | 'week' | 'month') => {
    setCurrentPeriod(period);
  }, []);

  // Initial data fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Set up auto-refresh
  useEffect(() => {
    if (autoRefresh && mergedOptions.refreshInterval) {
      intervalRef.current = setInterval(() => {
        fetchData(true);
      }, mergedOptions.refreshInterval);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [autoRefresh, fetchData, mergedOptions.refreshInterval]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Re-calculate statistics when period changes
  useEffect(() => {
    if (orders.length > 0) {
      const filteredOrders = currentPeriod === 'all' 
        ? orders 
        : getOrdersByTimePeriod(orders, currentPeriod);
      
      const calculatedStats = calculateOrderStatistics(filteredOrders);
      setStatistics(calculatedStats);
      
      if (mergedOptions.includeProductivity) {
        const productivityMetrics = calculateProductivityMetrics(filteredOrders);
        setProductivity(productivityMetrics);
      }
    }
  }, [currentPeriod, orders, mergedOptions.includeProductivity]);

  return {
    // Core data
    statistics,
    orders,
    productivity,
    trends,
    realTimeData,
    
    // Loading states
    loading,
    refreshing,
    error,
    
    // Actions
    refresh,
    setAutoRefresh,
    filterByPeriod,
    
    // Metadata
    lastUpdated,
    refreshCount,
  };
}

/**
 * Lightweight hook for basic statistics only
 */
export function useBasicOrderStatistics(searchParams?: OrderSearchParams) {
  return useOrderStatistics(searchParams, {
    autoRefresh: false,
    includeProductivity: false,
    includeTrends: false,
  });
}

/**
 * Hook for real-time dashboard with frequent updates
 */
export function useRealTimeOrderStatistics(refreshInterval = 10000) {
  return useOrderStatistics(undefined, {
    autoRefresh: true,
    refreshInterval,
    includeProductivity: true,
    includeTrends: true,
    trendDays: 7,
  });
}