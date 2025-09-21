/**
 * Generation History Component for N4 TOS Frontend
 * Displays historical generation jobs with filtering, pagination, and management capabilities
 * Note: Using basic HTML/CSS since Ant Design is not available in current setup
 */

import React, { useState, useCallback, useMemo } from 'react';
import { useGenerationHistory } from '../../hooks/useGenerationHistory';
import {
  GenerationHistoryFilter,
  GenerationJobStatus,
  GenerationScenarioType,
  GenerationHistoryEntry
} from '../../types/generation.types';
import {
  formatDuration,
  formatLargeNumber,
  formatPercentage,
  getStatusColor,
  calculateAggregatedStatistics
} from '../../utils/generationStatistics';

/**
 * Component props interface
 */
interface GenerationHistoryProps {
  className?: string;
  height?: number;
  showFilters?: boolean;
  showSelection?: boolean;
  showExport?: boolean;
  onJobSelect?: (job: GenerationHistoryEntry) => void;
  initialFilter?: Partial<GenerationHistoryFilter>;
}

/**
 * Main GenerationHistory component
 */
export const GenerationHistory: React.FC<GenerationHistoryProps> = ({
  className = '',
  height = 600,
  showFilters = true,
  showSelection = true,
  showExport = true,
  onJobSelect,
  initialFilter
}) => {
  // Hook for generation history data
  const {
    historyEntries,
    historyTotal,
    historyPage,
    historyPageSize,
    historyTotalPages,
    loading,
    error,
    selectedEntries,
    hasSelection,
    selectionCount,
    filter,
    filteredStatistics,
    updateFilter,
    toggleEntrySelection,
    selectAllEntries,
    clearSelection,
    deleteSelectedEntries,
    exportHistory,
    goToPage,
    changePageSize,
    clearError,
    refresh
  } = useGenerationHistory({
    initialPageSize: 20,
    autoRefresh: true,
    refreshInterval: 30000,
    enableAnalytics: true,
    defaultDateRange: initialFilter?.dateFrom && initialFilter?.dateTo ? {
      from: initialFilter.dateFrom,
      to: initialFilter.dateTo
    } : undefined
  });

  // Local state for filter form
  const [filterForm, setFilterForm] = useState<Partial<GenerationHistoryFilter>>({
    status: filter.status,
    scenarioType: filter.scenarioType,
    dateFrom: filter.dateFrom,
    dateTo: filter.dateTo,
    createdBy: filter.createdBy,
    hasErrors: filter.hasErrors
  });

  // Show delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  /**
   * Handle filter form submission
   */
  const handleFilterSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    updateFilter({ ...filterForm, page: 1 });
  }, [filterForm, updateFilter]);

  /**
   * Handle filter reset
   */
  const handleFilterReset = useCallback(() => {
    const resetFilter = {
      status: undefined,
      scenarioType: undefined,
      dateFrom: undefined,
      dateTo: undefined,
      createdBy: undefined,
      hasErrors: undefined
    };
    setFilterForm(resetFilter);
    updateFilter({ ...resetFilter, page: 1 });
  }, [updateFilter]);

  /**
   * Handle row click
   */
  const handleRowClick = useCallback((entry: GenerationHistoryEntry) => {
    if (onJobSelect) {
      onJobSelect(entry);
    }
  }, [onJobSelect]);

  /**
   * Handle export
   */
  const handleExport = useCallback(async (format: 'csv' | 'excel') => {
    try {
      await exportHistory(format);
    } catch (error) {
      console.error('Export failed:', error);
    }
  }, [exportHistory]);

  /**
   * Handle delete confirmation
   */
  const handleDeleteConfirm = useCallback(async () => {
    try {
      await deleteSelectedEntries();
      setShowDeleteConfirm(false);
    } catch (error) {
      console.error('Delete failed:', error);
    }
  }, [deleteSelectedEntries]);

  /**
   * Calculate aggregated stats for current view
   */
  const aggregatedStats = useMemo(() => {
    return calculateAggregatedStatistics(historyEntries);
  }, [historyEntries]);

  /**
   * Format status display
   */
  const formatStatus = (status: GenerationJobStatus): string => {
    return status.replace('_', ' ').toLowerCase().replace(/^./, str => str.toUpperCase());
  };

  /**
   * Get status badge style
   */
  const getStatusBadgeStyle = (status: GenerationJobStatus): React.CSSProperties => {
    return {
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: '4px',
      fontSize: '12px',
      fontWeight: 'bold',
      color: 'white',
      backgroundColor: getStatusColor(status),
      textTransform: 'uppercase'
    };
  };

  return (
    <div className={`generation-history ${className}`} style={{ height }}>
      {/* Header */}
      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: '0 0 8px 0' }}>Generation History</h2>
          <div style={{ fontSize: '14px', color: '#666' }}>
            {loading ? 'Loading...' : `${historyTotal} total jobs`}
            {hasSelection && ` (${selectionCount} selected)`}
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '8px' }}>
          {showExport && (
            <>
              <button
                onClick={() => handleExport('csv')}
                disabled={loading || historyEntries.length === 0}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  background: 'white',
                  cursor: historyEntries.length === 0 ? 'not-allowed' : 'pointer'
                }}
              >
                Export CSV
              </button>
              <button
                onClick={() => handleExport('excel')}
                disabled={loading || historyEntries.length === 0}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  background: 'white',
                  cursor: historyEntries.length === 0 ? 'not-allowed' : 'pointer'
                }}
              >
                Export Excel
              </button>
            </>
          )}
          
          <button
            onClick={refresh}
            disabled={loading}
            style={{
              padding: '8px 12px',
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

      {/* Summary Statistics */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '16px',
        padding: '16px',
        border: '1px solid #d9d9d9',
        borderRadius: '4px',
        background: '#fafafa'
      }}>
        <div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1890ff' }}>
            {aggregatedStats.totalJobs}
          </div>
          <div style={{ fontSize: '12px', color: '#666' }}>Total Jobs</div>
        </div>
        <div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#52c41a' }}>
            {formatLargeNumber(aggregatedStats.totalOrdersGenerated)}
          </div>
          <div style={{ fontSize: '12px', color: '#666' }}>Orders Generated</div>
        </div>
        <div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: getStatusColor(GenerationJobStatus.COMPLETED) }}>
            {formatPercentage(aggregatedStats.successRate)}
          </div>
          <div style={{ fontSize: '12px', color: '#666' }}>Success Rate</div>
        </div>
        <div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#fa8c16' }}>
            {formatDuration(aggregatedStats.averageJobDuration)}
          </div>
          <div style={{ fontSize: '12px', color: '#666' }}>Avg Duration</div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div style={{
          padding: '12px',
          margin: '0 0 16px 0',
          border: '1px solid #f5222d',
          borderRadius: '4px',
          background: '#fff2f0',
          color: '#f5222d',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>{error}</span>
          <button
            onClick={clearError}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#f5222d',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* Filter Form */}
      {showFilters && (
        <form
          onSubmit={handleFilterSubmit}
          style={{
            padding: '16px',
            border: '1px solid #d9d9d9',
            borderRadius: '4px',
            marginBottom: '16px',
            background: 'white'
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            {/* Status Filter */}
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: 'bold' }}>
                Status
              </label>
              <select
                multiple
                value={filterForm.status || []}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value as GenerationJobStatus);
                  setFilterForm(prev => ({ ...prev, status: values.length > 0 ? values : undefined }));
                }}
                style={{
                  width: '100%',
                  padding: '4px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  minHeight: '80px'
                }}
              >
                {Object.values(GenerationJobStatus).map(status => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>
            </div>

            {/* Scenario Type Filter */}
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: 'bold' }}>
                Scenario Type
              </label>
              <select
                multiple
                value={filterForm.scenarioType || []}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value as GenerationScenarioType);
                  setFilterForm(prev => ({ ...prev, scenarioType: values.length > 0 ? values : undefined }));
                }}
                style={{
                  width: '100%',
                  padding: '4px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  minHeight: '80px'
                }}
              >
                {Object.values(GenerationScenarioType).map(type => (
                  <option key={type} value={type}>
                    {type.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range */}
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: 'bold' }}>
                Date From
              </label>
              <input
                type="datetime-local"
                value={filterForm.dateFrom ? filterForm.dateFrom.toISOString().slice(0, 16) : ''}
                onChange={(e) => {
                  setFilterForm(prev => ({
                    ...prev,
                    dateFrom: e.target.value ? new Date(e.target.value) : undefined
                  }));
                }}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: 'bold' }}>
                Date To
              </label>
              <input
                type="datetime-local"
                value={filterForm.dateTo ? filterForm.dateTo.toISOString().slice(0, 16) : ''}
                onChange={(e) => {
                  setFilterForm(prev => ({
                    ...prev,
                    dateTo: e.target.value ? new Date(e.target.value) : undefined
                  }));
                }}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px'
                }}
              />
            </div>

            {/* Created By */}
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: 'bold' }}>
                Created By
              </label>
              <input
                type="text"
                value={filterForm.createdBy || ''}
                onChange={(e) => {
                  setFilterForm(prev => ({ ...prev, createdBy: e.target.value || undefined }));
                }}
                placeholder="Username"
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px'
                }}
              />
            </div>

            {/* Has Errors */}
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: 'bold' }}>
                Has Errors
              </label>
              <select
                value={filterForm.hasErrors === undefined ? '' : filterForm.hasErrors.toString()}
                onChange={(e) => {
                  const value = e.target.value;
                  setFilterForm(prev => ({
                    ...prev,
                    hasErrors: value === '' ? undefined : value === 'true'
                  }));
                }}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px'
                }}
              >
                <option value="">All</option>
                <option value="true">With Errors</option>
                <option value="false">Without Errors</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '8px 16px',
                border: '1px solid #1890ff',
                borderRadius: '4px',
                background: '#1890ff',
                color: 'white',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              Apply Filters
            </button>
            <button
              type="button"
              onClick={handleFilterReset}
              disabled={loading}
              style={{
                padding: '8px 16px',
                border: '1px solid #d9d9d9',
                borderRadius: '4px',
                background: 'white',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              Reset
            </button>
          </div>
        </form>
      )}

      {/* Selection Actions */}
      {showSelection && hasSelection && (
        <div style={{
          padding: '12px',
          margin: '0 0 16px 0',
          border: '1px solid #1890ff',
          borderRadius: '4px',
          background: '#e6f7ff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>{selectionCount} item(s) selected</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              style={{
                padding: '6px 12px',
                border: '1px solid #f5222d',
                borderRadius: '4px',
                background: '#f5222d',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              Delete Selected
            </button>
            <button
              onClick={clearSelection}
              style={{
                padding: '6px 12px',
                border: '1px solid #d9d9d9',
                borderRadius: '4px',
                background: 'white',
                cursor: 'pointer'
              }}
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div style={{
        border: '1px solid #d9d9d9',
        borderRadius: '4px',
        overflow: 'hidden',
        background: 'white'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#fafafa', borderBottom: '1px solid #d9d9d9' }}>
              {showSelection && (
                <th style={{ padding: '12px 8px', textAlign: 'center', width: '40px' }}>
                  <input
                    type="checkbox"
                    checked={historyEntries.length > 0 && selectedEntries.length === historyEntries.length}
                    onChange={(e) => {
                      if (e.target.checked) {
                        selectAllEntries();
                      } else {
                        clearSelection();
                      }
                    }}
                  />
                </th>
              )}
              <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 'bold', fontSize: '12px' }}>
                Job ID
              </th>
              <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 'bold', fontSize: '12px' }}>
                Scenario
              </th>
              <th style={{ padding: '12px 8px', textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>
                Status
              </th>
              <th style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 'bold', fontSize: '12px' }}>
                Orders
              </th>
              <th style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 'bold', fontSize: '12px' }}>
                Duration
              </th>
              <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 'bold', fontSize: '12px' }}>
                Started
              </th>
              <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 'bold', fontSize: '12px' }}>
                Created By
              </th>
              <th style={{ padding: '12px 8px', textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>
                Errors
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={showSelection ? 9 : 8}
                  style={{ padding: '40px', textAlign: 'center', color: '#666' }}
                >
                  Loading generation history...
                </td>
              </tr>
            ) : historyEntries.length === 0 ? (
              <tr>
                <td
                  colSpan={showSelection ? 9 : 8}
                  style={{ padding: '40px', textAlign: 'center', color: '#666' }}
                >
                  No generation history found
                </td>
              </tr>
            ) : (
              historyEntries.map((entry, index) => (
                <tr
                  key={entry.id}
                  onClick={() => handleRowClick(entry)}
                  style={{
                    borderBottom: index < historyEntries.length - 1 ? '1px solid #f0f0f0' : 'none',
                    cursor: onJobSelect ? 'pointer' : 'default',
                    ...(onJobSelect && {
                      ':hover': { background: '#f5f5f5' }
                    })
                  }}
                >
                  {showSelection && (
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={selectedEntries.includes(entry.id)}
                        onChange={(e) => {
                          e.stopPropagation();
                          toggleEntrySelection(entry.id);
                        }}
                      />
                    </td>
                  )}
                  <td style={{ padding: '12px 8px', fontSize: '12px', fontFamily: 'monospace' }}>
                    {entry.jobId.substring(0, 8)}...
                  </td>
                  <td style={{ padding: '12px 8px', fontSize: '13px' }}>
                    {entry.scenarioName}
                  </td>
                  <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                    <span style={getStatusBadgeStyle(entry.status)}>
                      {formatStatus(entry.status)}
                    </span>
                  </td>
                  <td style={{ padding: '12px 8px', textAlign: 'right', fontSize: '13px' }}>
                    {formatLargeNumber(entry.orderCount)}
                  </td>
                  <td style={{ padding: '12px 8px', textAlign: 'right', fontSize: '13px' }}>
                    {entry.duration ? formatDuration(entry.duration) : '-'}
                  </td>
                  <td style={{ padding: '12px 8px', fontSize: '12px', color: '#666' }}>
                    {entry.startTime.toLocaleString()}
                  </td>
                  <td style={{ padding: '12px 8px', fontSize: '13px' }}>
                    {entry.createdBy}
                  </td>
                  <td style={{ padding: '12px 8px', textAlign: 'center', fontSize: '13px' }}>
                    {entry.errors ? (
                      <span style={{ color: '#f5222d', fontWeight: 'bold' }}>
                        {entry.errors}
                      </span>
                    ) : (
                      <span style={{ color: '#52c41a' }}>0</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {historyTotalPages > 1 && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '16px',
          padding: '12px 0'
        }}>
          <div style={{ fontSize: '14px', color: '#666' }}>
            Showing {((historyPage - 1) * historyPageSize) + 1} to {Math.min(historyPage * historyPageSize, historyTotal)} of {historyTotal} entries
          </div>
          
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              onClick={() => goToPage(historyPage - 1)}
              disabled={historyPage <= 1 || loading}
              style={{
                padding: '6px 12px',
                border: '1px solid #d9d9d9',
                borderRadius: '4px',
                background: 'white',
                cursor: historyPage <= 1 || loading ? 'not-allowed' : 'pointer'
              }}
            >
              Previous
            </button>
            
            <span style={{ fontSize: '14px' }}>
              Page {historyPage} of {historyTotalPages}
            </span>
            
            <button
              onClick={() => goToPage(historyPage + 1)}
              disabled={historyPage >= historyTotalPages || loading}
              style={{
                padding: '6px 12px',
                border: '1px solid #d9d9d9',
                borderRadius: '4px',
                background: 'white',
                cursor: historyPage >= historyTotalPages || loading ? 'not-allowed' : 'pointer'
              }}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '24px',
            borderRadius: '8px',
            maxWidth: '400px',
            width: '90%'
          }}>
            <h3 style={{ margin: '0 0 16px 0' }}>Confirm Delete</h3>
            <p style={{ margin: '0 0 24px 0', color: '#666' }}>
              Are you sure you want to delete {selectionCount} selected job(s)? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #d9d9d9',
                  borderRadius: '4px',
                  background: 'white',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #f5222d',
                  borderRadius: '4px',
                  background: '#f5222d',
                  color: 'white',
                  cursor: 'pointer'
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GenerationHistory;