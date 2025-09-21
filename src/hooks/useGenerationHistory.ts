/**
 * Custom hook for managing generation history data and operations
 * Provides state management and API integration for history tracking
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  GenerationHistoryEntry,
  GenerationHistoryFilter,
  GenerationAnalytics,
  GenerationJob,
  GenerationJobStatus,
  TimeSeriesData,
  PerformanceMetrics,
  BatchStatistics,
  GenerationScenarioType
} from '../types/generation.types';
import { generationHistoryService, ApiError } from '../services/generationHistoryService';

/**
 * Hook state interface
 */
interface UseGenerationHistoryState {
  // History data
  historyEntries: GenerationHistoryEntry[];
  historyTotal: number;
  historyPage: number;
  historyPageSize: number;
  historyTotalPages: number;
  
  // Analytics data
  analytics: GenerationAnalytics | null;
  timeSeriesData: TimeSeriesData[];
  performanceMetrics: PerformanceMetrics | null;
  
  // UI state
  loading: boolean;
  analyticsLoading: boolean;
  error: string | null;
  analyticsError: string | null;
  
  // Selected items
  selectedEntries: string[];
  selectedJob: GenerationJob | null;
  selectedJobBatches: BatchStatistics[];
}

/**
 * Hook options interface
 */
interface UseGenerationHistoryOptions {
  initialPageSize?: number;
  autoRefresh?: boolean;
  refreshInterval?: number; // milliseconds
  enableAnalytics?: boolean;
  defaultDateRange?: {
    from: Date;
    to: Date;
  };
}

/**
 * Main hook for generation history management
 */
export function useGenerationHistory(options: UseGenerationHistoryOptions = {}) {
  const {
    initialPageSize = 20,
    autoRefresh = false,
    refreshInterval = 30000,
    enableAnalytics = true,
    defaultDateRange
  } = options;

  // State management
  const [state, setState] = useState<UseGenerationHistoryState>({
    historyEntries: [],
    historyTotal: 0,
    historyPage: 1,
    historyPageSize: initialPageSize,
    historyTotalPages: 0,
    analytics: null,
    timeSeriesData: [],
    performanceMetrics: null,
    loading: false,
    analyticsLoading: false,
    error: null,
    analyticsError: null,
    selectedEntries: [],
    selectedJob: null,
    selectedJobBatches: [],
  });

  // Current filter state
  const [filter, setFilter] = useState<GenerationHistoryFilter>({
    page: 1,
    pageSize: initialPageSize,
    ...(defaultDateRange && {
      dateFrom: defaultDateRange.from,
      dateTo: defaultDateRange.to,
    }),
  });

  /**
   * Load generation history with current filter
   */
  const loadHistory = useCallback(async (newFilter?: Partial<GenerationHistoryFilter>) => {
    const currentFilter = newFilter ? { ...filter, ...newFilter } : filter;
    
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await generationHistoryService.getGenerationHistory(currentFilter);
      
      setState(prev => ({
        ...prev,
        historyEntries: response.entries,
        historyTotal: response.total,
        historyPage: response.page,
        historyPageSize: response.pageSize,
        historyTotalPages: response.totalPages,
        loading: false,
      }));
      
      // Update filter state if it changed
      if (newFilter) {
        setFilter(currentFilter);
      }
    } catch (error) {
      const errorMessage = error instanceof ApiError ? error.message : 'Failed to load generation history';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
      }));
    }
  }, [filter]);

  /**
   * Load analytics data
   */
  const loadAnalytics = useCallback(async (
    dateFrom?: Date,
    dateTo?: Date,
    scenarioTypes?: GenerationScenarioType[]
  ) => {
    if (!enableAnalytics) return;
    
    setState(prev => ({ ...prev, analyticsLoading: true, analyticsError: null }));
    
    try {
      const [analytics, timeSeries, performanceMetrics] = await Promise.all([
        generationHistoryService.getGenerationAnalytics(dateFrom, dateTo, scenarioTypes),
        dateFrom && dateTo ? generationHistoryService.getOrdersGeneratedTimeSeries(dateFrom, dateTo) : Promise.resolve([]),
        dateFrom && dateTo ? generationHistoryService.getPerformanceMetrics(dateFrom, dateTo) : Promise.resolve(null),
      ]);
      
      setState(prev => ({
        ...prev,
        analytics,
        timeSeriesData: timeSeries,
        performanceMetrics,
        analyticsLoading: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof ApiError ? error.message : 'Failed to load analytics';
      setState(prev => ({
        ...prev,
        analyticsLoading: false,
        analyticsError: errorMessage,
      }));
    }
  }, [enableAnalytics]);

  /**
   * Load detailed job information
   */
  const loadJobDetails = useCallback(async (jobId: string) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const [job, batches] = await Promise.all([
        generationHistoryService.getGenerationJobDetails(jobId),
        generationHistoryService.getBatchStatistics(jobId),
      ]);
      
      setState(prev => ({
        ...prev,
        selectedJob: job,
        selectedJobBatches: batches,
        loading: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof ApiError ? error.message : 'Failed to load job details';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
      }));
    }
  }, []);

  /**
   * Delete selected history entries
   */
  const deleteSelectedEntries = useCallback(async () => {
    if (state.selectedEntries.length === 0) return;
    
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const result = await generationHistoryService.deleteHistoryEntries(state.selectedEntries);
      
      if (result.success) {
        // Reload history to reflect changes
        await loadHistory();
        setState(prev => ({ ...prev, selectedEntries: [] }));
      } else {
        setState(prev => ({
          ...prev,
          loading: false,
          error: result.errors?.join('; ') || 'Failed to delete entries',
        }));
      }
    } catch (error) {
      const errorMessage = error instanceof ApiError ? error.message : 'Failed to delete entries';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
      }));
    }
  }, [state.selectedEntries, loadHistory]);

  /**
   * Export history data
   */
  const exportHistory = useCallback(async (format: 'csv' | 'excel' = 'csv') => {
    try {
      const blob = await generationHistoryService.exportHistory(filter, format);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `generation-history-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      return true;
    } catch (error) {
      const errorMessage = error instanceof ApiError ? error.message : 'Failed to export history';
      setState(prev => ({ ...prev, error: errorMessage }));
      return false;
    }
  }, [filter]);

  /**
   * Update filter and reload data
   */
  const updateFilter = useCallback((newFilter: Partial<GenerationHistoryFilter>) => {
    loadHistory(newFilter);
  }, [loadHistory]);

  /**
   * Select/deselect history entries
   */
  const toggleEntrySelection = useCallback((entryId: string) => {
    setState(prev => ({
      ...prev,
      selectedEntries: prev.selectedEntries.includes(entryId)
        ? prev.selectedEntries.filter(id => id !== entryId)
        : [...prev.selectedEntries, entryId],
    }));
  }, []);

  const selectAllEntries = useCallback(() => {
    setState(prev => ({
      ...prev,
      selectedEntries: prev.historyEntries.map(entry => entry.id),
    }));
  }, []);

  const clearSelection = useCallback(() => {
    setState(prev => ({ ...prev, selectedEntries: [] }));
  }, []);

  /**
   * Pagination helpers
   */
  const goToPage = useCallback((page: number) => {
    updateFilter({ page });
  }, [updateFilter]);

  const changePageSize = useCallback((pageSize: number) => {
    updateFilter({ pageSize, page: 1 });
  }, [updateFilter]);

  /**
   * Clear error states
   */
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const clearAnalyticsError = useCallback(() => {
    setState(prev => ({ ...prev, analyticsError: null }));
  }, []);

  /**
   * Refresh data manually
   */
  const refresh = useCallback(() => {
    loadHistory();
    if (enableAnalytics) {
      loadAnalytics(filter.dateFrom, filter.dateTo);
    }
  }, [loadHistory, loadAnalytics, enableAnalytics, filter.dateFrom, filter.dateTo]);

  // Auto-refresh effect
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(refresh, refreshInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refresh]);

  // Initial data load
  useEffect(() => {
    loadHistory();
    if (enableAnalytics) {
      loadAnalytics(defaultDateRange?.from, defaultDateRange?.to);
    }
  }, []); // Only run once on mount

  // Computed values
  const hasSelection = state.selectedEntries.length > 0;
  const isAllSelected = state.selectedEntries.length === state.historyEntries.length && state.historyEntries.length > 0;
  const selectionCount = state.selectedEntries.length;

  // Filter statistics
  const filteredStatistics = useMemo(() => {
    const entries = state.historyEntries;
    
    return {
      total: entries.length,
      completed: entries.filter(e => e.status === GenerationJobStatus.COMPLETED).length,
      failed: entries.filter(e => e.status === GenerationJobStatus.FAILED).length,
      withErrors: entries.filter(e => e.errors && e.errors > 0).length,
      totalOrders: entries.reduce((sum, e) => sum + e.orderCount, 0),
      averageDuration: entries.filter(e => e.duration).reduce((sum, e, _, arr) => sum + (e.duration || 0) / arr.length, 0),
    };
  }, [state.historyEntries]);

  return {
    // Data
    historyEntries: state.historyEntries,
    historyTotal: state.historyTotal,
    historyPage: state.historyPage,
    historyPageSize: state.historyPageSize,
    historyTotalPages: state.historyTotalPages,
    analytics: state.analytics,
    timeSeriesData: state.timeSeriesData,
    performanceMetrics: state.performanceMetrics,
    selectedJob: state.selectedJob,
    selectedJobBatches: state.selectedJobBatches,
    
    // UI State
    loading: state.loading,
    analyticsLoading: state.analyticsLoading,
    error: state.error,
    analyticsError: state.analyticsError,
    
    // Selection
    selectedEntries: state.selectedEntries,
    hasSelection,
    isAllSelected,
    selectionCount,
    
    // Filter
    filter,
    filteredStatistics,
    
    // Actions
    loadHistory,
    loadAnalytics,
    loadJobDetails,
    updateFilter,
    deleteSelectedEntries,
    exportHistory,
    toggleEntrySelection,
    selectAllEntries,
    clearSelection,
    goToPage,
    changePageSize,
    clearError,
    clearAnalyticsError,
    refresh,
  };
}

/**
 * Simplified hook for analytics only
 */
export function useGenerationAnalytics(
  dateFrom?: Date,
  dateTo?: Date,
  scenarioTypes?: GenerationScenarioType[]
) {
  const [analytics, setAnalytics] = useState<GenerationAnalytics | null>(null);
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [analyticsData, timeSeries, performance] = await Promise.all([
        generationHistoryService.getGenerationAnalytics(dateFrom, dateTo, scenarioTypes),
        dateFrom && dateTo ? generationHistoryService.getOrdersGeneratedTimeSeries(dateFrom, dateTo) : Promise.resolve([]),
        dateFrom && dateTo ? generationHistoryService.getPerformanceMetrics(dateFrom, dateTo) : Promise.resolve(null),
      ]);
      
      setAnalytics(analyticsData);
      setTimeSeriesData(timeSeries);
      setPerformanceMetrics(performance);
    } catch (err) {
      const errorMessage = err instanceof ApiError ? err.message : 'Failed to load analytics';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, scenarioTypes]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return {
    analytics,
    timeSeriesData,
    performanceMetrics,
    loading,
    error,
    refresh: loadAnalytics,
  };
}