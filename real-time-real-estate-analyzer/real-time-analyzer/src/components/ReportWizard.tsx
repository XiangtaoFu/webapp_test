/**
 * Report Wizard Component
 * 
 * Based on FRONTEND_HANDOFF.md Section 3: UI Fields to Collect/Toggle
 * 
 * Organizes report generation with three sections:
 * 1. System (read-only, from detail/investment-data)
 * 2. Market estimated (optional inputs)
 * 3. User input (editable, highest priority)
 */

import React, { useState, useEffect } from 'react';
import './ReportWizard.css';
import {
  PropertyDetail,
  MarketData,
  InvestmentReportRequest,
  InvestmentReportResponse,
  ComparableProperty,
  generateReport,
  downloadReportPDF,
  formatCurrency,
  formatPercent,
} from '../utils/realtyApi';

interface ReportWizardProps {
  propertyInfo: PropertyDetail;
  marketData?: MarketData;
  onClose: () => void;
  onReportGenerated?: (report: InvestmentReportResponse) => void;
}

interface UserInputState {
  // Purchase
  offerPrice: number;
  downPaymentPercent: number;
  
  // Income
  actualMonthlyRent: number;
  parkingIncome: number;
  storageIncome: number;
  otherIncome: number;
  
  // Expenses (annual)
  actualPropertyTax: number;
  actualInsurance: number;
  actualHOA: number;
  utilities: number;
  maintenance: number;
  
  // Financing
  mortgageRate: number;
  loanTermYears: number;
  interestOnlyYears: number;
  
  // Strategy
  holdYears: number;
  expectedAppreciation: number;
}

interface MarketToggleState {
  useMarketRent: boolean;
  useMarketRate: boolean;
  includeClosingCosts: boolean;
}

export default function ReportWizard({
  propertyInfo,
  marketData,
  onClose,
  onReportGenerated,
}: ReportWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedReport, setGeneratedReport] = useState<InvestmentReportResponse | null>(null);
  
  // Market toggle state
  const [toggles, setToggles] = useState<MarketToggleState>({
    useMarketRent: true,
    useMarketRate: true,
    includeClosingCosts: false,
  });
  
  // User input state with defaults per handoff doc
  const [userInput, setUserInput] = useState<UserInputState>({
    offerPrice: propertyInfo.listPrice || 0,
    downPaymentPercent: 20,  // Display as percentage, convert to decimal on submit
    actualMonthlyRent: marketData?.estimatedMonthlyRent || 0,
    parkingIncome: 0,
    storageIncome: 0,
    otherIncome: 0,
    actualPropertyTax: propertyInfo.annualTax || 0,
    actualInsurance: 0,
    actualHOA: propertyInfo.hoaFee ? propertyInfo.hoaFee * 12 : 0,
    utilities: 0,
    maintenance: 0,
    mortgageRate: marketData?.currentMortgageRate ? marketData.currentMortgageRate * 100 : 6.5,
    loanTermYears: 30,
    interestOnlyYears: 0,
    holdYears: 10,
    expectedAppreciation: 4,  // Display as percentage
  });

  // Update defaults when props change
  useEffect(() => {
    setUserInput(prev => ({
      ...prev,
      offerPrice: propertyInfo.listPrice || prev.offerPrice,
      actualPropertyTax: propertyInfo.annualTax || prev.actualPropertyTax,
      actualHOA: propertyInfo.hoaFee ? propertyInfo.hoaFee * 12 : prev.actualHOA,
      actualMonthlyRent: marketData?.estimatedMonthlyRent || prev.actualMonthlyRent,
      mortgageRate: marketData?.currentMortgageRate 
        ? marketData.currentMortgageRate * 100 
        : prev.mortgageRate,
    }));
  }, [propertyInfo, marketData]);

  const handleInputChange = (field: keyof UserInputState, value: number) => {
    setUserInput(prev => ({ ...prev, [field]: value }));
  };

  const handleToggleChange = (field: keyof MarketToggleState) => {
    setToggles(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const validateInputs = (): string | null => {
    // Validation per handoff: Money >= 0; Percent: 0-100
    if (userInput.offerPrice < 0) return 'Offer price must be >= 0';
    if (userInput.downPaymentPercent < 0 || userInput.downPaymentPercent > 100) {
      return 'Down payment must be between 0-100%';
    }
    if (!toggles.useMarketRent && userInput.actualMonthlyRent <= 0) {
      return 'Monthly rent is required when not using market rent';
    }
    if (!toggles.useMarketRate && userInput.mortgageRate <= 0) {
      return 'Mortgage rate is required when not using market rate';
    }
    if (userInput.holdYears < 1) return 'Hold years must be at least 1';
    return null;
  };

  const handleGenerateReport = async () => {
    const validationError = validateInputs();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const request: InvestmentReportRequest = {
        apiData: {
          propertyId: propertyInfo.propertyId,
          address: propertyInfo.address,
          city: propertyInfo.city,
          state: propertyInfo.state,
          zip: propertyInfo.postalCode,
          listPrice: propertyInfo.listPrice,
          estimate: propertyInfo.estimate,
          beds: propertyInfo.beds,
          baths: propertyInfo.baths,
          sqft: propertyInfo.sqft,
          yearBuilt: propertyInfo.yearBuilt,
          propertyType: propertyInfo.propertyType,
          status: propertyInfo.status,
          daysOnMarket: propertyInfo.daysOnMarket,
          listingDate: propertyInfo.listingDate,
        },
        marketData: marketData ? {
          estimatedMonthlyRent: marketData.estimatedMonthlyRent,
          currentMortgageRate: marketData.currentMortgageRate,
          estimatedPropertyTax: userInput.actualPropertyTax,
          estimatedInsurance: userInput.actualInsurance,
          estimatedHOA: userInput.actualHOA / 12,  // Convert annual to monthly
          recommendedVacancyRate: 0.05,
          recommendedManagementRate: 0.08,
          recommendedRepairsRate: 0.05,
        } : undefined,
        userInput: {
          offerPrice: userInput.offerPrice,
          downPaymentPercent: userInput.downPaymentPercent / 100,  // Convert to decimal
          actualMonthlyRent: toggles.useMarketRent ? undefined : userInput.actualMonthlyRent,
          parkingIncome: userInput.parkingIncome,
          storageIncome: userInput.storageIncome,
          otherIncome: userInput.otherIncome,
          actualPropertyTax: userInput.actualPropertyTax,
          actualInsurance: userInput.actualInsurance,
          actualHOA: userInput.actualHOA,
          utilities: userInput.utilities,
          maintenance: userInput.maintenance,
          mortgageRate: toggles.useMarketRate ? undefined : userInput.mortgageRate / 100,
          loanTermYears: userInput.loanTermYears,
          interestOnlyYears: userInput.interestOnlyYears,
          holdYears: userInput.holdYears,
          expectedAppreciation: userInput.expectedAppreciation / 100,
        },
        useMarketRent: toggles.useMarketRent,
        useMarketRate: toggles.useMarketRate,
        includeClosingCosts: toggles.includeClosingCosts,
      };

      const report = await generateReport(request);
      setGeneratedReport(report);
      
      if (onReportGenerated) {
        onReportGenerated(report);
      }
      
      setCurrentStep(4);  // Go to results step
    } catch (err: any) {
      setError(err.message || 'Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!generatedReport) return;
    
    setIsGenerating(true);
    try {
      const request: InvestmentReportRequest = {
        apiData: {
          propertyId: propertyInfo.propertyId,
          address: propertyInfo.address,
          city: propertyInfo.city,
          state: propertyInfo.state,
          zip: propertyInfo.postalCode,
          listPrice: propertyInfo.listPrice,
        },
        userInput: {
          offerPrice: userInput.offerPrice,
          downPaymentPercent: userInput.downPaymentPercent / 100,
          loanTermYears: userInput.loanTermYears,
          holdYears: userInput.holdYears,
        },
        useMarketRent: toggles.useMarketRent,
        useMarketRate: toggles.useMarketRate,
      };
      
      await downloadReportPDF(request);
    } catch (err: any) {
      setError(err.message || 'Failed to download PDF');
    } finally {
      setIsGenerating(false);
    }
  };

  // Render step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return renderSystemInfoStep();
      case 2:
        return renderMarketDataStep();
      case 3:
        return renderUserInputStep();
      case 4:
        return renderResultsStep();
      default:
        return null;
    }
  };

  // Step 1: System (read-only) information
  const renderSystemInfoStep = () => (
    <div className="wizard-step">
      <h3>Property Information (Read-only)</h3>
      <p className="step-description">
        This information is retrieved from the property API and cannot be edited.
      </p>
      
      <div className="info-grid">
        <div className="info-section">
          <h4>Basic Info</h4>
          <div className="info-row">
            <span className="label">Property ID:</span>
            <span className="value">{propertyInfo.propertyId}</span>
          </div>
          <div className="info-row">
            <span className="label">Address:</span>
            <span className="value">{propertyInfo.address}</span>
          </div>
          <div className="info-row">
            <span className="label">City, State, ZIP:</span>
            <span className="value">{propertyInfo.city}, {propertyInfo.state} {propertyInfo.postalCode}</span>
          </div>
          <div className="info-row">
            <span className="label">Status:</span>
            <span className="value">{propertyInfo.status}</span>
          </div>
        </div>
        
        <div className="info-section">
          <h4>Pricing</h4>
          <div className="info-row">
            <span className="label">List Price:</span>
            <span className="value highlight">{formatCurrency(propertyInfo.listPrice)}</span>
          </div>
          <div className="info-row">
            <span className="label">Estimated Value (FMV):</span>
            <span className="value">{formatCurrency(propertyInfo.estimate)}</span>
          </div>
          <div className="info-row">
            <span className="label">Price/sqft:</span>
            <span className="value">{formatCurrency(propertyInfo.pricePerSqft)}/sqft</span>
          </div>
        </div>
        
        <div className="info-section">
          <h4>Property Details</h4>
          <div className="info-row">
            <span className="label">Beds / Baths:</span>
            <span className="value">{propertyInfo.beds} bd / {propertyInfo.baths} ba</span>
          </div>
          <div className="info-row">
            <span className="label">Square Feet:</span>
            <span className="value">{propertyInfo.sqft?.toLocaleString()} sqft</span>
          </div>
          <div className="info-row">
            <span className="label">Year Built:</span>
            <span className="value">{propertyInfo.yearBuilt || 'N/A'}</span>
          </div>
          <div className="info-row">
            <span className="label">Property Type:</span>
            <span className="value">{propertyInfo.propertyType}</span>
          </div>
          <div className="info-row">
            <span className="label">Days on Market:</span>
            <span className="value">{propertyInfo.daysOnMarket || 'N/A'}</span>
          </div>
        </div>
      </div>
      
      {/* Market Recommendations */}
      {marketData?.recommendations && (
        <div className="recommendations-section">
          <h4>Market Recommendations</h4>
          <div className="recommendations-grid">
            <div className="rec-item">
              <span className="rec-label">Comps Average:</span>
              <span className="rec-value">{formatCurrency(marketData.recommendations.compsAveragePrice)}</span>
            </div>
            <div className="rec-item">
              <span className="rec-label">Comps Median:</span>
              <span className="rec-value">{formatCurrency(marketData.recommendations.compsMedianPrice)}</span>
            </div>
            <div className="rec-item">
              <span className="rec-label">Comps Count:</span>
              <span className="rec-value">{marketData.recommendations.compsCount || 0}</span>
            </div>
            <div className="rec-item highlight-green">
              <span className="rec-label">Suggested Offer Range:</span>
              <span className="rec-value">
                {formatCurrency(marketData.recommendations.suggestedOfferLow)} - {formatCurrency(marketData.recommendations.suggestedOfferHigh)}
              </span>
            </div>
          </div>
        </div>
      )}
      
      {/* Similar Homes Table */}
      {marketData?.similarHomes && marketData.similarHomes.length > 0 && (
        <div className="comps-section">
          <h4>Similar Homes (Comps)</h4>
          <div className="comps-table-wrapper">
            <table className="comps-table">
              <thead>
                <tr>
                  <th>Address</th>
                  <th>Price</th>
                  <th>Beds</th>
                  <th>Baths</th>
                  <th>Sqft</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {marketData.similarHomes.slice(0, 5).map((comp: ComparableProperty, index: number) => (
                  <tr key={comp.propertyId || index}>
                    <td>{comp.address}</td>
                    <td>{formatCurrency(comp.price || comp.listPrice)}</td>
                    <td>{comp.beds}</td>
                    <td>{comp.baths}</td>
                    <td>{comp.sqft?.toLocaleString()}</td>
                    <td>{comp.status || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );

  // Step 2: Market Data (optional toggles)
  const renderMarketDataStep = () => (
    <div className="wizard-step">
      <h3>Market Estimates (Optional)</h3>
      <p className="step-description">
        Toggle to use market estimates or override with your own values.
      </p>
      
      <div className="toggle-section">
        <div className="toggle-row">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={toggles.useMarketRent}
              onChange={() => handleToggleChange('useMarketRent')}
            />
            <span>Use Market Rent Estimate</span>
          </label>
          <span className="toggle-value">
            {marketData?.estimatedMonthlyRent 
              ? `${formatCurrency(marketData.estimatedMonthlyRent)}/month`
              : 'Not available'}
          </span>
        </div>
        
        <div className="toggle-row">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={toggles.useMarketRate}
              onChange={() => handleToggleChange('useMarketRate')}
            />
            <span>Use Current Mortgage Rate</span>
          </label>
          <span className="toggle-value">
            {marketData?.currentMortgageRate 
              ? formatPercent(marketData.currentMortgageRate)
              : 'Not available'}
          </span>
        </div>
        
        <div className="toggle-row">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={toggles.includeClosingCosts}
              onChange={() => handleToggleChange('includeClosingCosts')}
            />
            <span>Include Closing Costs in Analysis</span>
          </label>
        </div>
      </div>
      
      <div className="market-defaults">
        <h4>Default Market Assumptions</h4>
        <div className="defaults-grid">
          <div className="default-item">
            <span>Vacancy Rate:</span>
            <span>5%</span>
          </div>
          <div className="default-item">
            <span>Management Rate:</span>
            <span>8%</span>
          </div>
          <div className="default-item">
            <span>Repairs Rate:</span>
            <span>5%</span>
          </div>
        </div>
      </div>
    </div>
  );

  // Step 3: User Input (editable)
  const renderUserInputStep = () => (
    <div className="wizard-step">
      <h3>Your Investment Parameters</h3>
      <p className="step-description">
        Enter your specific investment parameters. These values have the highest priority.
      </p>
      
      <div className="input-sections">
        {/* Purchase Section */}
        <div className="input-section">
          <h4>Purchase</h4>
          <div className="input-row">
            <label>Offer Price ($)</label>
            <input
              type="number"
              value={userInput.offerPrice}
              onChange={(e) => handleInputChange('offerPrice', parseFloat(e.target.value) || 0)}
              min="0"
            />
          </div>
          <div className="input-row">
            <label>Down Payment (%)</label>
            <input
              type="number"
              value={userInput.downPaymentPercent}
              onChange={(e) => handleInputChange('downPaymentPercent', parseFloat(e.target.value) || 0)}
              min="0"
              max="100"
              step="0.5"
            />
          </div>
        </div>
        
        {/* Income Section */}
        <div className="input-section">
          <h4>Income (Monthly)</h4>
          {!toggles.useMarketRent && (
            <div className="input-row required">
              <label>Actual Monthly Rent ($) *</label>
              <input
                type="number"
                value={userInput.actualMonthlyRent}
                onChange={(e) => handleInputChange('actualMonthlyRent', parseFloat(e.target.value) || 0)}
                min="0"
              />
            </div>
          )}
          <div className="input-row">
            <label>Parking Income ($)</label>
            <input
              type="number"
              value={userInput.parkingIncome}
              onChange={(e) => handleInputChange('parkingIncome', parseFloat(e.target.value) || 0)}
              min="0"
            />
          </div>
          <div className="input-row">
            <label>Storage Income ($)</label>
            <input
              type="number"
              value={userInput.storageIncome}
              onChange={(e) => handleInputChange('storageIncome', parseFloat(e.target.value) || 0)}
              min="0"
            />
          </div>
          <div className="input-row">
            <label>Other Income ($)</label>
            <input
              type="number"
              value={userInput.otherIncome}
              onChange={(e) => handleInputChange('otherIncome', parseFloat(e.target.value) || 0)}
              min="0"
            />
          </div>
        </div>
        
        {/* Expenses Section */}
        <div className="input-section">
          <h4>Expenses (Annual)</h4>
          <div className="input-row">
            <label>Property Tax ($)</label>
            <input
              type="number"
              value={userInput.actualPropertyTax}
              onChange={(e) => handleInputChange('actualPropertyTax', parseFloat(e.target.value) || 0)}
              min="0"
            />
          </div>
          <div className="input-row">
            <label>Insurance ($)</label>
            <input
              type="number"
              value={userInput.actualInsurance}
              onChange={(e) => handleInputChange('actualInsurance', parseFloat(e.target.value) || 0)}
              min="0"
            />
          </div>
          <div className="input-row">
            <label>HOA (Annual $)</label>
            <input
              type="number"
              value={userInput.actualHOA}
              onChange={(e) => handleInputChange('actualHOA', parseFloat(e.target.value) || 0)}
              min="0"
            />
          </div>
          <div className="input-row">
            <label>Utilities ($)</label>
            <input
              type="number"
              value={userInput.utilities}
              onChange={(e) => handleInputChange('utilities', parseFloat(e.target.value) || 0)}
              min="0"
            />
          </div>
          <div className="input-row">
            <label>Maintenance ($)</label>
            <input
              type="number"
              value={userInput.maintenance}
              onChange={(e) => handleInputChange('maintenance', parseFloat(e.target.value) || 0)}
              min="0"
            />
          </div>
        </div>
        
        {/* Financing Section */}
        <div className="input-section">
          <h4>Financing</h4>
          {!toggles.useMarketRate && (
            <div className="input-row required">
              <label>Mortgage Rate (%) *</label>
              <input
                type="number"
                value={userInput.mortgageRate}
                onChange={(e) => handleInputChange('mortgageRate', parseFloat(e.target.value) || 0)}
                min="0"
                max="20"
                step="0.125"
              />
            </div>
          )}
          <div className="input-row">
            <label>Loan Term (Years)</label>
            <input
              type="number"
              value={userInput.loanTermYears}
              onChange={(e) => handleInputChange('loanTermYears', parseInt(e.target.value) || 30)}
              min="1"
              max="40"
            />
          </div>
          <div className="input-row">
            <label>Interest-Only Years</label>
            <input
              type="number"
              value={userInput.interestOnlyYears}
              onChange={(e) => handleInputChange('interestOnlyYears', parseInt(e.target.value) || 0)}
              min="0"
              max={userInput.loanTermYears}
            />
          </div>
        </div>
        
        {/* Strategy Section */}
        <div className="input-section">
          <h4>Investment Strategy</h4>
          <div className="input-row">
            <label>Hold Period (Years)</label>
            <input
              type="number"
              value={userInput.holdYears}
              onChange={(e) => handleInputChange('holdYears', parseInt(e.target.value) || 10)}
              min="1"
              max="30"
            />
          </div>
          <div className="input-row">
            <label>Expected Appreciation (%)</label>
            <input
              type="number"
              value={userInput.expectedAppreciation}
              onChange={(e) => handleInputChange('expectedAppreciation', parseFloat(e.target.value) || 0)}
              min="0"
              max="20"
              step="0.5"
            />
          </div>
        </div>
      </div>
    </div>
  );

  // Step 4: Results
  const renderResultsStep = () => {
    if (!generatedReport) return null;
    
    const { analysis, propertyInfo: reportPropertyInfo, dataQuality, dataSources } = generatedReport;
    const yearOne = analysis.yearOne;
    
    return (
      <div className="wizard-step results-step">
        <h3>Investment Analysis Report</h3>
        <p className="generated-at">Generated: {new Date(generatedReport.generatedAt).toLocaleString()}</p>
        
        {/* Key Metrics - Extended */}
        <div className="key-metrics">
          <div className="metric-card positive">
            <span className="metric-label">Cash on Cash Return</span>
            <span className="metric-value">{formatPercent(yearOne.cashOnCashReturn)}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Cap Rate</span>
            <span className="metric-value">{formatPercent(yearOne.capRate)}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Monthly Cashflow</span>
            <span className="metric-value">{formatCurrency(yearOne.monthlyCashflow)}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Annual Cashflow</span>
            <span className="metric-value">{formatCurrency(yearOne.annualCashflow)}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Total ROI</span>
            <span className="metric-value">{formatPercent(yearOne.totalROI)}</span>
          </div>
          {analysis.irr !== undefined && (
            <div className="metric-card highlight">
              <span className="metric-label">IRR</span>
              <span className="metric-value">{formatPercent(analysis.irr)}</span>
            </div>
          )}
          <div className="metric-card">
            <span className="metric-label">DSCR</span>
            <span className="metric-value">{yearOne.dscr?.toFixed(2) || 'N/A'}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">NOI</span>
            <span className="metric-value">{formatCurrency(yearOne.netOperatingIncome)}</span>
          </div>
        </div>
        
        {/* Year One Analysis - Detailed */}
        <div className="analysis-section">
          <h4>Year One Analysis - Purchase & Financing</h4>
          <div className="analysis-grid">
            <div className="analysis-item">
              <span>Purchase Price:</span>
              <span>{formatCurrency(yearOne.purchasePrice)}</span>
            </div>
            <div className="analysis-item">
              <span>Down Payment:</span>
              <span>{formatCurrency(yearOne.downPayment)}</span>
            </div>
            <div className="analysis-item">
              <span>Loan Amount:</span>
              <span>{formatCurrency(yearOne.loanAmount)}</span>
            </div>
            <div className="analysis-item">
              <span>Cash to Close:</span>
              <span>{formatCurrency(yearOne.cashToClose)}</span>
            </div>
            <div className="analysis-item">
              <span>LTV (Loan to Value):</span>
              <span>{formatPercent(yearOne.loanToValue)}</span>
            </div>
            <div className="analysis-item">
              <span>Monthly Payment:</span>
              <span>{formatCurrency(yearOne.monthlyPayment)}</span>
            </div>
          </div>
        </div>

        {/* Income & Expenses Section */}
        <div className="analysis-section">
          <h4>Year One Analysis - Income & Expenses</h4>
          <div className="analysis-grid">
            <div className="analysis-item">
              <span>Gross Income:</span>
              <span>{formatCurrency(yearOne.grossIncome)}</span>
            </div>
            <div className="analysis-item">
              <span>Effective Gross Income:</span>
              <span>{formatCurrency(yearOne.effectiveGrossIncome)}</span>
            </div>
            <div className="analysis-item">
              <span>Operating Expenses:</span>
              <span>{formatCurrency(yearOne.operatingExpenses)}</span>
            </div>
            <div className="analysis-item">
              <span>NOI (Net Operating Income):</span>
              <span className="highlight-value">{formatCurrency(yearOne.netOperatingIncome)}</span>
            </div>
            <div className="analysis-item">
              <span>Annual Debt Service:</span>
              <span>{formatCurrency(yearOne.annualDebtService)}</span>
            </div>
            <div className="analysis-item">
              <span>Annual Cashflow:</span>
              <span className={yearOne.annualCashflow >= 0 ? 'positive-value' : 'negative-value'}>
                {formatCurrency(yearOne.annualCashflow)}
              </span>
            </div>
          </div>
        </div>

        {/* Performance Ratios Section */}
        <div className="analysis-section">
          <h4>Performance Ratios</h4>
          <div className="analysis-grid">
            <div className="analysis-item">
              <span>Cap Rate:</span>
              <span>{formatPercent(yearOne.capRate)}</span>
            </div>
            <div className="analysis-item">
              <span>Cash on Cash Return:</span>
              <span className="highlight-value">{formatPercent(yearOne.cashOnCashReturn)}</span>
            </div>
            <div className="analysis-item">
              <span>DSCR (Debt Service Coverage):</span>
              <span className={yearOne.dscr >= 1.25 ? 'positive-value' : 'warning-value'}>
                {yearOne.dscr?.toFixed(2) || 'N/A'}
              </span>
            </div>
            <div className="analysis-item">
              <span>GRM (Gross Rent Multiplier):</span>
              <span>{yearOne.grm?.toFixed(2) || 'N/A'}</span>
            </div>
            <div className="analysis-item">
              <span>Expense Ratio:</span>
              <span>{formatPercent(yearOne.expenseRatio)}</span>
            </div>
            <div className="analysis-item">
              <span>Equity Multiple:</span>
              <span>{yearOne.equityMultiple?.toFixed(2) || 'N/A'}x</span>
            </div>
            <div className="analysis-item">
              <span>Equity ROI:</span>
              <span>{formatPercent(yearOne.equityROI)}</span>
            </div>
            <div className="analysis-item">
              <span>Appreciation ROI:</span>
              <span>{formatPercent(yearOne.appreciationROI)}</span>
            </div>
          </div>
        </div>
        
        {/* Multi-Year Projection Table */}
        {analysis.projection && analysis.projection.length > 0 && (
          <div className="analysis-section projection-section">
            <h4>{analysis.projection.length}-Year Investment Projection</h4>
            <div className="projection-table-wrapper">
              <table className="projection-table">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Total Income</th>
                    <th>NOI</th>
                    <th>Cashflow</th>
                    <th>Property Value</th>
                    <th>Loan Balance</th>
                    <th>Equity</th>
                    <th>Cumulative CF</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.projection.map((row: any) => (
                    <tr key={row.year}>
                      <td>{row.year}</td>
                      <td>{formatCurrency(row.totalIncome)}</td>
                      <td>{formatCurrency(row.noi)}</td>
                      <td className={row.cashflow >= 0 ? 'positive-value' : 'negative-value'}>
                        {formatCurrency(row.cashflow)}
                      </td>
                      <td>{formatCurrency(row.propertyValue)}</td>
                      <td>{formatCurrency(row.loanBalance)}</td>
                      <td>{formatCurrency(row.equity)}</td>
                      <td className={row.cumulativeCashflow >= 0 ? 'positive-value' : 'negative-value'}>
                        {formatCurrency(row.cumulativeCashflow)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        
        {/* Exit Analysis */}
        <div className="analysis-section">
          <h4>Exit Analysis (Year {analysis.exit.exitYear})</h4>
          <div className="analysis-grid">
            <div className="analysis-item">
              <span>Property Value at Exit:</span>
              <span>{formatCurrency(analysis.exit.propertyValue)}</span>
            </div>
            <div className="analysis-item">
              <span>Remaining Loan Balance:</span>
              <span>{formatCurrency(analysis.exit.loanBalance)}</span>
            </div>
            <div className="analysis-item">
              <span>Equity at Exit:</span>
              <span className="highlight-value">{formatCurrency(analysis.exit.equity)}</span>
            </div>
            <div className="analysis-item">
              <span>Selling Costs (6%):</span>
              <span>{formatCurrency(analysis.exit.sellingCosts)}</span>
            </div>
            <div className="analysis-item">
              <span>Net Proceeds:</span>
              <span className="highlight-value">{formatCurrency(analysis.exit.netProceeds)}</span>
            </div>
            <div className="analysis-item">
              <span>Total Cash Invested:</span>
              <span>{formatCurrency(analysis.exit.totalCashInvested)}</span>
            </div>
            <div className="analysis-item">
              <span>Total Profit:</span>
              <span className={analysis.exit.totalProfit >= 0 ? 'positive-value' : 'negative-value'}>
                {formatCurrency(analysis.exit.totalProfit)}
              </span>
            </div>
            <div className="analysis-item">
              <span>Total ROI:</span>
              <span className="highlight-value">{formatPercent(analysis.exit.totalROI)}</span>
            </div>
          </div>
        </div>
        
        {/* IRR Highlight */}
        {analysis.irr !== undefined && (
          <div className="irr-section">
            <span className="irr-label">Internal Rate of Return (IRR):</span>
            <span className="irr-value">{formatPercent(analysis.irr)}</span>
            <p className="irr-description">
              IRR represents the annualized effective compounded return rate, 
              accounting for all cash flows including initial investment, annual cashflows, and exit proceeds.
            </p>
          </div>
        )}

        {/* Data Quality Section */}
        {dataQuality && (
          <div className="analysis-section data-quality-section">
            <h4>Data Quality Assessment</h4>
            <div className="data-quality-grid">
              <div className="quality-item">
                <span className="quality-label">Overall Score:</span>
                <span className={`quality-score ${dataQuality.overallScore >= 80 ? 'high' : dataQuality.overallScore >= 60 ? 'medium' : 'low'}`}>
                  {dataQuality.overallScore}%
                </span>
              </div>
              {dataQuality.dataAge && (
                <div className="quality-item">
                  <span>Data Age:</span>
                  <span>{dataQuality.dataAge}</span>
                </div>
              )}
              {dataQuality.sourceReliability && (
                <div className="quality-item">
                  <span>Source Reliability:</span>
                  <span>{dataQuality.sourceReliability}</span>
                </div>
              )}
              {dataQuality.missingCriticalFields && dataQuality.missingCriticalFields.length > 0 && (
                <div className="quality-item warning">
                  <span>Missing Fields:</span>
                  <span>{dataQuality.missingCriticalFields.join(', ')}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Data Sources Section */}
        {dataSources && (
          <div className="analysis-section data-sources-section">
            <h4>Data Sources</h4>
            <div className="sources-grid">
              {dataSources.propertyData && (
                <div className="source-item">
                  <span>Property Data:</span>
                  <span>{dataSources.propertyData}</span>
                </div>
              )}
              {dataSources.rentEstimate && (
                <div className="source-item">
                  <span>Rent Estimate:</span>
                  <span>{dataSources.rentEstimate}</span>
                </div>
              )}
              {dataSources.mortgageRate && (
                <div className="source-item">
                  <span>Mortgage Rate:</span>
                  <span>{dataSources.mortgageRate}</span>
                </div>
              )}
              {dataSources.taxData && (
                <div className="source-item">
                  <span>Tax Data:</span>
                  <span>{dataSources.taxData}</span>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Assumptions */}
        {analysis.assumptions && analysis.assumptions.length > 0 && (
          <div className="assumptions-section">
            <h4>Assumptions Used</h4>
            <ul>
              {analysis.assumptions.map((assumption, index) => (
                <li key={index}>{assumption}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Warnings */}
        {analysis.warnings && analysis.warnings.length > 0 && (
          <div className="warnings-section">
            <h4>⚠️ Warnings</h4>
            <ul>
              {analysis.warnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </div>
        )}
        
        {/* Download PDF Button */}
        <div className="pdf-download-section">
          <button
            className="btn-primary"
            onClick={handleDownloadPDF}
            disabled={isGenerating}
          >
            {isGenerating ? 'Generating PDF...' : 'Download PDF Report'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="report-wizard-overlay">
      <div className="report-wizard-container">
        {/* Header */}
        <div className="wizard-header">
          <h2>Investment Report Wizard</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>
        
        {/* Progress Steps */}
        <div className="wizard-progress">
          {[1, 2, 3, 4].map(step => (
            <div
              key={step}
              className={`progress-step ${currentStep === step ? 'active' : ''} ${currentStep > step ? 'completed' : ''}`}
              onClick={() => step < currentStep && setCurrentStep(step)}
            >
              <span className="step-number">{step}</span>
              <span className="step-label">
                {step === 1 && 'Property Info'}
                {step === 2 && 'Market Data'}
                {step === 3 && 'Your Inputs'}
                {step === 4 && 'Results'}
              </span>
            </div>
          ))}
        </div>
        
        {/* Error Display */}
        {error && (
          <div className="wizard-error">
            {error}
          </div>
        )}
        
        {/* Step Content */}
        <div className="wizard-content">
          {renderStepContent()}
        </div>
        
        {/* Navigation Buttons */}
        <div className="wizard-navigation">
          {currentStep > 1 && currentStep < 4 && (
            <button
              className="btn-secondary"
              onClick={() => setCurrentStep(currentStep - 1)}
            >
              Previous
            </button>
          )}
          
          {currentStep < 3 && (
            <button
              className="btn-primary"
              onClick={() => setCurrentStep(currentStep + 1)}
            >
              Next
            </button>
          )}
          
          {currentStep === 3 && (
            <button
              className="btn-primary"
              onClick={handleGenerateReport}
              disabled={isGenerating}
            >
              {isGenerating ? 'Generating...' : 'Generate Report'}
            </button>
          )}
          
          {currentStep === 4 && (
            <button
              className="btn-secondary"
              onClick={() => setCurrentStep(1)}
            >
              Start Over
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
