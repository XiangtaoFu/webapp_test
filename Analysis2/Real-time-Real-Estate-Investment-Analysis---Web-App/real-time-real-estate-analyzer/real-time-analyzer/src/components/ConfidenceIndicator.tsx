import React from 'react';
import { FiHelpCircle } from 'react-icons/fi';
import './ConfidenceIndicator.css';

/**
 * Confidence levels for data sources
 * - HIGH: Direct from API v3/detail - most reliable
 * - MEDIUM: Derived from similar homes (comps) - reference only
 * - LOW: Estimated/Industry standard - consider providing actual values
 * - USER: User provided value
 */
export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'user';

export interface FieldSource {
  fieldName: string;
  displayName: string;
  value: any;
  source: string;
  sourceDescription: string;
  confidence: ConfidenceLevel;
  confidenceLabel: string;
  confidenceIcon: string;
  tooltip: string;
  userOverridable: boolean;
}

export interface FieldSourceData {
  fieldSources: { [key: string]: FieldSource };
  highConfidenceCount: number;
  mediumConfidenceCount: number;
  lowConfidenceCount: number;
  legend: {
    [key: string]: {
      level: string;
      label: string;
      icon: string;
      description: string;
      cssClass: string;
    };
  };
}

interface ConfidenceIndicatorProps {
  confidence: ConfidenceLevel;
  tooltip?: string;
  showLabel?: boolean;
  size?: 'small' | 'medium' | 'large';
}

/**
 * Visual indicator showing the confidence level of a data field
 */
export function ConfidenceIndicator({ 
  confidence, 
  tooltip, 
  showLabel = false,
  size = 'small' 
}: ConfidenceIndicatorProps) {
  const getIcon = () => {
    switch (confidence) {
      case 'high':
        return <span className="confidence-icon confidence-high">✓</span>;
      case 'medium':
        return <span className="confidence-icon confidence-medium">≈</span>;
      case 'low':
        return <span className="confidence-icon confidence-low">~</span>;
      case 'user':
        return <span className="confidence-icon confidence-user">✎</span>;
      default:
        return <FiHelpCircle className="confidence-icon" />;
    }
  };

  const getLabel = () => {
    switch (confidence) {
      case 'high':
        return 'API Data';
      case 'medium':
        return 'From Comps';
      case 'low':
        return 'Estimated';
      case 'user':
        return 'Your Input';
      default:
        return '';
    }
  };

  return (
    <span 
      className={`confidence-indicator confidence-${confidence} confidence-size-${size}`}
      title={tooltip}
    >
      {getIcon()}
      {showLabel && <span className="confidence-label">{getLabel()}</span>}
    </span>
  );
}

interface ConfidenceBadgeProps {
  confidence: ConfidenceLevel;
  label?: string;
}

/**
 * Badge showing confidence level with background color
 */
export function ConfidenceBadge({ confidence, label }: ConfidenceBadgeProps) {
  const getDefaultLabel = () => {
    switch (confidence) {
      case 'high':
        return '✓ Direct API Data';
      case 'medium':
        return '≈ From Comps';
      case 'low':
        return '~ Estimated';
      case 'user':
        return '✎ Your Input';
      default:
        return '';
    }
  };

  return (
    <span className={`confidence-badge confidence-badge-${confidence}`}>
      {label || getDefaultLabel()}
    </span>
  );
}

interface ConfidenceLegendProps {
  showCounts?: boolean;
  highCount?: number;
  mediumCount?: number;
  lowCount?: number;
}

/**
 * Legend explaining the confidence levels
 */
export function ConfidenceLegend({ 
  showCounts = false, 
  highCount = 0, 
  mediumCount = 0, 
  lowCount = 0 
}: ConfidenceLegendProps) {
  return (
    <div className="confidence-legend">
      <h4 className="legend-title">Data Confidence Legend</h4>
      <div className="legend-items">
        <div className="legend-item">
          <ConfidenceIndicator confidence="high" />
          <div className="legend-content">
            <span className="legend-label">High Confidence</span>
            <span className="legend-description">Direct from property listing API</span>
            {showCounts && <span className="legend-count">{highCount} fields</span>}
          </div>
        </div>
        <div className="legend-item">
          <ConfidenceIndicator confidence="medium" />
          <div className="legend-content">
            <span className="legend-label">Medium Confidence</span>
            <span className="legend-description">Derived from similar properties (comps)</span>
            {showCounts && <span className="legend-count">{mediumCount} fields</span>}
          </div>
        </div>
        <div className="legend-item">
          <ConfidenceIndicator confidence="low" />
          <div className="legend-content">
            <span className="legend-label">Low Confidence</span>
            <span className="legend-description">Estimated or industry standard</span>
            {showCounts && <span className="legend-count">{lowCount} fields</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

interface ConfidenceFieldProps {
  fieldName: string;
  displayName: string;
  value: React.ReactNode;
  confidence: ConfidenceLevel;
  tooltip?: string;
  onOverride?: () => void;
  isOverridable?: boolean;
}

/**
 * Form field wrapper with confidence indicator
 */
export function ConfidenceField({
  fieldName,
  displayName,
  value,
  confidence,
  tooltip,
  onOverride,
  isOverridable = true
}: ConfidenceFieldProps) {
  return (
    <div className={`confidence-field confidence-field-${confidence}`}>
      <div className="field-header">
        <label className="field-label">{displayName}</label>
        <ConfidenceIndicator confidence={confidence} tooltip={tooltip} showLabel />
      </div>
      <div className="field-value">
        {value}
      </div>
      {isOverridable && confidence !== 'high' && onOverride && (
        <button className="override-button" onClick={onOverride} title="Override this value">
          ✎ Override
        </button>
      )}
    </div>
  );
}

interface DataSourceSummaryProps {
  fieldSources?: FieldSourceData;
}

/**
 * Summary panel showing data source breakdown
 */
export function DataSourceSummary({ fieldSources }: DataSourceSummaryProps) {
  if (!fieldSources) return null;

  const total = fieldSources.highConfidenceCount + 
                fieldSources.mediumConfidenceCount + 
                fieldSources.lowConfidenceCount;

  const highPercent = total > 0 ? (fieldSources.highConfidenceCount / total) * 100 : 0;
  const mediumPercent = total > 0 ? (fieldSources.mediumConfidenceCount / total) * 100 : 0;
  const lowPercent = total > 0 ? (fieldSources.lowConfidenceCount / total) * 100 : 0;

  return (
    <div className="data-source-summary">
      <h4 className="summary-title">Data Source Summary</h4>
      
      <div className="confidence-bar">
        <div 
          className="confidence-bar-segment confidence-bar-high" 
          style={{ width: `${highPercent}%` }}
          title={`High confidence: ${fieldSources.highConfidenceCount} fields`}
        />
        <div 
          className="confidence-bar-segment confidence-bar-medium" 
          style={{ width: `${mediumPercent}%` }}
          title={`Medium confidence: ${fieldSources.mediumConfidenceCount} fields`}
        />
        <div 
          className="confidence-bar-segment confidence-bar-low" 
          style={{ width: `${lowPercent}%` }}
          title={`Low confidence: ${fieldSources.lowConfidenceCount} fields`}
        />
      </div>
      
      <div className="confidence-stats">
        <div className="stat-item stat-high">
          <span className="stat-value">{fieldSources.highConfidenceCount}</span>
          <span className="stat-label">API Data</span>
        </div>
        <div className="stat-item stat-medium">
          <span className="stat-value">{fieldSources.mediumConfidenceCount}</span>
          <span className="stat-label">From Comps</span>
        </div>
        <div className="stat-item stat-low">
          <span className="stat-value">{fieldSources.lowConfidenceCount}</span>
          <span className="stat-label">Estimated</span>
        </div>
      </div>

      <div className="confidence-note">
        <FiHelpCircle className="note-icon" />
        <span>
          {highPercent >= 70 
            ? 'Most data comes from verified sources. Analysis is reliable.'
            : highPercent >= 40
            ? 'Some data is estimated. Consider verifying key values.'
            : 'Much of the data is estimated. Provide actual values for accurate analysis.'}
        </span>
      </div>
    </div>
  );
}

/**
 * Helper function to get confidence level from field source
 */
export function getFieldConfidence(
  fieldSources: FieldSourceData | undefined, 
  fieldName: string
): ConfidenceLevel {
  if (!fieldSources?.fieldSources?.[fieldName]) {
    return 'low';
  }
  return fieldSources.fieldSources[fieldName].confidence;
}

/**
 * Helper function to get tooltip from field source
 */
export function getFieldTooltip(
  fieldSources: FieldSourceData | undefined,
  fieldName: string
): string {
  if (!fieldSources?.fieldSources?.[fieldName]) {
    return '';
  }
  return fieldSources.fieldSources[fieldName].tooltip;
}

export default ConfidenceIndicator;
