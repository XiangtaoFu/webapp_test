import React from 'react';
import './DataCompletenessPanel.css';

// Using simple span elements with emoji/characters for icons not in fi
const AlertCircle = () => <span className="icon-alert-circle">⚠</span>;
const AlertTriangle = () => <span className="icon-alert-triangle">△</span>;
const CheckCircle = () => <span className="icon-check-circle">✓</span>;
const InfoIcon = () => <span className="icon-info">ℹ</span>;
const TrendingUp = () => <span className="icon-trending">📈</span>;

// Types for dataCompleteness from API
export interface CategoryCompleteness {
  totalFields: number;
  populatedFields: number;
  completenessPercent: number;
  status: 'complete' | 'partial' | 'incomplete';
}

export interface MissingField {
  fieldName: string;
  displayName: string;
  description: string;
  category: string;
  inputType: string;
  suggestedDefault: number;
}

export interface EstimatedField {
  fieldName: string;
  displayName: string;
  currentValue: number;
  source: string;
  confidence: string;
  overridePrompt: string;
}

export interface DataCompleteness {
  overallCompleteness: number;
  propertyInfo: CategoryCompleteness;
  financingInfo: CategoryCompleteness;
  incomeInfo: CategoryCompleteness;
  expenseInfo: CategoryCompleteness;
  marketData: CategoryCompleteness;
  criticalMissing: MissingField[];
  recommendedMissing: MissingField[];
  estimatedFields: EstimatedField[];
  summary: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface CashflowDefaults {
  suggestedOfferPrice: number;
  suggestedDownPaymentPercent: number;
  estimatedMonthlyRent: number;
  estimatedAnnualRent: number;
  estimatedPropertyTax: number;
  estimatedInsurance: number;
  estimatedHoa: number;
  vacancyRate: number;
  managementRate: number;
  repairsRate: number;
  currentMortgageRate: number;
  defaultLoanTermYears: number;
  defaultInterestOnlyYears: number;
  defaultHoldYears: number;
  defaultAppreciationRate: number;
  defaultRentGrowthRate: number;
  defaultExpenseGrowthRate: number;
}

interface DataCompletenessPanelProps {
  dataCompleteness: DataCompleteness | null;
  cashflowDefaults: CashflowDefaults | null;
  onFieldClick?: (fieldName: string, suggestedValue?: number) => void;
}

const DataCompletenessPanel: React.FC<DataCompletenessPanelProps> = ({
  dataCompleteness,
  cashflowDefaults,
  onFieldClick
}) => {
  if (!dataCompleteness) {
    return null;
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'complete': return '#28a745';
      case 'partial': return '#ffc107';
      case 'incomplete': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const getConfidenceIcon = (confidence: string) => {
    switch (confidence) {
      case 'high': return <CheckCircle />;
      case 'medium': return <AlertTriangle />;
      case 'low': return <AlertCircle />;
      default: return <InfoIcon />;
    }
  };

  const formatPercent = (value: number) => {
    return `${(value * 100).toFixed(0)}%`;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
  };

  const formatRate = (value: number) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const renderProgressBar = (percent: number, status: string) => (
    <div className="progress-bar-container">
      <div 
        className="progress-bar-fill" 
        style={{ 
          width: `${percent * 100}%`,
          backgroundColor: getStatusColor(status)
        }}
      />
      <span className="progress-text">{formatPercent(percent)}</span>
    </div>
  );

  const renderCategoryCard = (title: string, data: CategoryCompleteness) => (
    <div className={`category-card ${data.status}`}>
      <div className="category-header">
        <span className="category-title">{title}</span>
        <span className={`status-badge ${data.status}`}>{data.status}</span>
      </div>
      {renderProgressBar(data.completenessPercent, data.status)}
      <div className="category-detail">
        {data.populatedFields} / {data.totalFields} fields populated
      </div>
    </div>
  );

  return (
    <div className="data-completeness-panel">
      {/* Header with Overall Summary */}
      <div className="panel-header">
        <div className="header-left">
          <h3>
            {getConfidenceIcon(dataCompleteness.confidence)}
            Data Quality Dashboard
          </h3>
          <span className={`overall-confidence ${dataCompleteness.confidence}`}>
            {dataCompleteness.confidence.toUpperCase()} Confidence
          </span>
        </div>
        <div className="overall-completeness">
          <div className="overall-percent">{formatPercent(dataCompleteness.overallCompleteness)}</div>
          <div className="overall-label">Overall Complete</div>
        </div>
      </div>

      {/* Summary Message */}
      <div className="summary-message">
        <InfoIcon /> {dataCompleteness.summary}
      </div>

      {/* Category Breakdown */}
      <div className="categories-grid">
        {renderCategoryCard('Property Info', dataCompleteness.propertyInfo)}
        {renderCategoryCard('Financing', dataCompleteness.financingInfo)}
        {renderCategoryCard('Income', dataCompleteness.incomeInfo)}
        {renderCategoryCard('Expenses', dataCompleteness.expenseInfo)}
        {renderCategoryCard('Market Data', dataCompleteness.marketData)}
      </div>

      {/* Critical Missing Fields */}
      {dataCompleteness.criticalMissing.length > 0 && (
        <div className="missing-section critical">
          <h4><AlertCircle /> Critical Missing Fields</h4>
          <p className="section-description">These fields are required for accurate analysis</p>
          <div className="missing-fields-list">
            {dataCompleteness.criticalMissing.map((field, index) => (
              <div 
                key={index} 
                className="missing-field-item critical"
                onClick={() => onFieldClick?.(field.fieldName, field.suggestedDefault)}
              >
                <div className="field-info">
                  <span className="field-name">{field.displayName}</span>
                  <span className="field-category">{field.category}</span>
                </div>
                <div className="field-description">{field.description}</div>
                {field.suggestedDefault > 0 && (
                  <div className="suggested-value">
                    Suggested: {field.inputType === 'currency' 
                      ? formatCurrency(field.suggestedDefault) 
                      : field.suggestedDefault}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Missing Fields */}
      {dataCompleteness.recommendedMissing.length > 0 && (
        <div className="missing-section recommended">
          <h4><AlertTriangle /> Recommended Fields</h4>
          <p className="section-description">Providing these will improve accuracy</p>
          <div className="missing-fields-list">
            {dataCompleteness.recommendedMissing.map((field, index) => (
              <div 
                key={index} 
                className="missing-field-item recommended"
                onClick={() => onFieldClick?.(field.fieldName, field.suggestedDefault)}
              >
                <div className="field-info">
                  <span className="field-name">{field.displayName}</span>
                  <span className="field-category">{field.category}</span>
                </div>
                <div className="field-description">{field.description}</div>
                {field.suggestedDefault > 0 && (
                  <div className="suggested-value">
                    Default: {field.inputType === 'currency' 
                      ? formatCurrency(field.suggestedDefault) 
                      : field.suggestedDefault}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Estimated Fields */}
      {dataCompleteness.estimatedFields.length > 0 && (
        <div className="estimated-section">
          <h4><TrendingUp /> Estimated Values</h4>
          <p className="section-description">These values are estimates - consider overriding with actual data</p>
          <div className="estimated-fields-list">
            {dataCompleteness.estimatedFields.map((field, index) => (
              <div 
                key={index} 
                className="estimated-field-item"
                onClick={() => onFieldClick?.(field.fieldName)}
              >
                <div className="field-info">
                  <span className="field-name">{field.displayName}</span>
                  <span className={`confidence-badge ${field.confidence}`}>{field.confidence}</span>
                </div>
                <div className="field-value">
                  Current: {formatRate(field.currentValue)}
                </div>
                <div className="field-source">
                  Source: {field.source.replace('_', ' ')}
                </div>
                <div className="override-prompt">{field.overridePrompt}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cashflow Defaults Summary */}
      {cashflowDefaults && (
        <div className="cashflow-defaults-section">
          <h4><InfoIcon /> Pre-filled Defaults</h4>
          <div className="defaults-grid">
            <div className="default-item">
              <span className="default-label">Suggested Offer</span>
              <span className="default-value">{formatCurrency(cashflowDefaults.suggestedOfferPrice)}</span>
            </div>
            <div className="default-item">
              <span className="default-label">Down Payment</span>
              <span className="default-value">{formatPercent(cashflowDefaults.suggestedDownPaymentPercent)}</span>
            </div>
            <div className="default-item">
              <span className="default-label">Mortgage Rate</span>
              <span className="default-value">{formatRate(cashflowDefaults.currentMortgageRate)}</span>
            </div>
            <div className="default-item">
              <span className="default-label">Loan Term</span>
              <span className="default-value">{cashflowDefaults.defaultLoanTermYears} years</span>
            </div>
            <div className="default-item">
              <span className="default-label">Vacancy Rate</span>
              <span className="default-value">{formatPercent(cashflowDefaults.vacancyRate)}</span>
            </div>
            <div className="default-item">
              <span className="default-label">Management</span>
              <span className="default-value">{formatPercent(cashflowDefaults.managementRate)}</span>
            </div>
            <div className="default-item">
              <span className="default-label">Repairs Reserve</span>
              <span className="default-value">{formatPercent(cashflowDefaults.repairsRate)}</span>
            </div>
            <div className="default-item">
              <span className="default-label">Appreciation</span>
              <span className="default-value">{formatPercent(cashflowDefaults.defaultAppreciationRate)}</span>
            </div>
            <div className="default-item">
              <span className="default-label">Rent Growth</span>
              <span className="default-value">{formatPercent(cashflowDefaults.defaultRentGrowthRate)}</span>
            </div>
            <div className="default-item">
              <span className="default-label">Est. Insurance</span>
              <span className="default-value">{formatCurrency(cashflowDefaults.estimatedInsurance)}</span>
            </div>
            {cashflowDefaults.estimatedMonthlyRent > 0 && (
              <div className="default-item">
                <span className="default-label">Est. Monthly Rent</span>
                <span className="default-value">{formatCurrency(cashflowDefaults.estimatedMonthlyRent)}</span>
              </div>
            )}
            {cashflowDefaults.estimatedHoa > 0 && (
              <div className="default-item">
                <span className="default-label">Est. HOA</span>
                <span className="default-value">{formatCurrency(cashflowDefaults.estimatedHoa)}/mo</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DataCompletenessPanel;
