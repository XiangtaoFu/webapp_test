import React, { useState } from 'react';
import { FiDownload, FiHome } from 'react-icons/fi';
import PropertySearch from './PropertySearch';
import { 
  ConfidenceIndicator, 
  ConfidenceLegend, 
  DataSourceSummary, 
  ConfidenceBadge,
  FieldSourceData, 
  getFieldConfidence,
  getFieldTooltip
} from './ConfidenceIndicator';
import DataCompletenessPanel, { DataCompleteness, CashflowDefaults } from './DataCompletenessPanel';

interface PropertyFormProps {
  strategy: 'rental' | 'brrrr' | 'flip' | 'wholesale';
  onClose: () => void;
}

interface PropertyData {
  // Basic Information
  zpid?: string;
  
  // 1. Property Info
  address: string;
  city: string;
  state: string;
  zipCode: string;
  fairMarketValue: number | '';
  vacancyRate: number | '';
  advertisingCostPerVacancy: number | '';
  numberOfUnits: number | '';
  annualAppreciationRate: number | '';
  
  // 2. Purchase Info
  offerPrice: number | '';
  repairs: number | '';
  repairsContingency: number | '';
  lendersFee: number | '';
  brokerFee: number | '';
  environmentals: number | '';
  inspectionsOrEngineerReport: number | '';
  appraisals: number | '';
  misc: number | ''; // Site Visit, Title Ins, Corp, Assign Fee
  transferTax: number | '';
  legal: number | '';
  realPurchasePrice: number | ''; // PPP (calculated)
  
  // 3. Financing (Monthly)
  firstMtgPrincipleBorrowed: number | '';
  firstMtgAmortizationPeriod: number | '';
  firstMtgCMHCFeePercent: number | '';
  firstMtgTotalPrinciple: number | '';
  firstMtgTotalMonthlyPayment: number | '';
  interestOnlyPrincipleAmount: number | '';
  interestOnlyInterestRate: number | '';
  interestOnlyTotalPaymentRate: number | '';
  otherMonthlyFinancingCost: number | '';
  cashRequiredToClose: number | '';
  
  // 4. Income (Annual)
  grossRents: number | '';
  parking: number | '';
  storage: number | '';
  laundryVending: number | '';
  otherIncome: number | '';
  
  // 5. Operating Expenses (Annual)
  propertyTaxes: number | '';
  insurance: number | '';
  repairsExpense: number | '';
  electricity: number | '';
  gas: number | '';
  lawnSnowMaintenance: number | '';
  waterSewer: number | '';
  cable: number | '';
  management: number | '';
  caretaking: number | '';
  advertising: number | '';
  associationFees: number | '';
  pestControl: number | '';
  security: number | '';
  trashRemoval: number | '';
  miscellaneous: number | '';
  commonAreaMaintenance: number | '';
  capitalImprovements: number | '';
  accounting: number | '';
  legalExpense: number | '';
  badDebts: number | '';
  otherExpense: number | '';
  evictions: number | '';
  
  // Legacy fields
  propertyType?: string;
  bedrooms?: number;
  bathrooms?: number;
  livingArea?: number;
  lotSize?: number;
  yearBuilt?: number;
  zestimate?: number;
  rentEstimate?: number;
  annualPropertyTax?: number;
  monthlyHoa?: number;
  arv?: number;
  rehabBudget?: number;
  daysOnMarket?: number;
  pricePerSqft?: number;
  heating?: string;
  cooling?: string;
  parkingFeatures?: string;
}

interface InvestmentReportResponse {
  generatedAt: string;
  analysis: {
    yearOne: {
      monthlyCashflow: number;
      cashOnCashReturn: number;
      capRate: number;
      totalROI: number;
      netOperatingIncome: number;
      annualDebtService: number;
      grossIncome: number;
      operatingExpenses: number;
    };
    irr: number;
  };
  dataQuality: {
    overallConfidence: string;
    completenessScore: number;
  };
}

export default function PropertyForm({ strategy, onClose }: PropertyFormProps) {
  const [inputMethod, setInputMethod] = useState<'select' | 'import' | 'manual' | 'search'>('select');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<InvestmentReportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Field source tracking for confidence indicators
  const [fieldSources, setFieldSources] = useState<FieldSourceData | null>(null);
  // Data completeness and cashflow defaults from API
  const [dataCompleteness, setDataCompleteness] = useState<DataCompleteness | null>(null);
  const [cashflowDefaults, setCashflowDefaults] = useState<CashflowDefaults | null>(null);
  
  const [formData, setFormData] = useState<PropertyData>({
    // Property Info
    address: '',
    city: '',
    state: '',
    zipCode: '',
    fairMarketValue: '',
    vacancyRate: 5,
    advertisingCostPerVacancy: 0,
    numberOfUnits: 1,
    annualAppreciationRate: 3,
    
    // Purchase Info
    offerPrice: '',
    repairs: 0,
    repairsContingency: 0,
    lendersFee: 0,
    brokerFee: 0,
    environmentals: 0,
    inspectionsOrEngineerReport: 0,
    appraisals: 0,
    misc: 0,
    transferTax: 0,
    legal: 0,
    realPurchasePrice: '',
    
    // Financing (Monthly)
    firstMtgPrincipleBorrowed: '',
    firstMtgAmortizationPeriod: 30,
    firstMtgCMHCFeePercent: 0,
    firstMtgTotalPrinciple: '',
    firstMtgTotalMonthlyPayment: '',
    interestOnlyPrincipleAmount: 0,
    interestOnlyInterestRate: 6.5,
    interestOnlyTotalPaymentRate: 0,
    otherMonthlyFinancingCost: 0,
    cashRequiredToClose: '',
    
    // Income (Annual)
    grossRents: '',
    parking: 0,
    storage: 0,
    laundryVending: 0,
    otherIncome: 0,
    
    // Operating Expenses (Annual)
    propertyTaxes: '',
    insurance: 0,
    repairsExpense: 0,
    electricity: 0,
    gas: 0,
    lawnSnowMaintenance: 0,
    waterSewer: 0,
    cable: 0,
    management: 0,
    caretaking: 0,
    advertising: 0,
    associationFees: 0,
    pestControl: 0,
    security: 0,
    trashRemoval: 0,
    miscellaneous: 0,
    commonAreaMaintenance: 0,
    capitalImprovements: 0,
    accounting: 0,
    legalExpense: 0,
    badDebts: 0,
    otherExpense: 0,
    evictions: 0,
  });

  const getStrategyTitle = () => {
    switch (strategy) {
      case 'rental': return 'Rental Property';
      case 'brrrr': return 'BRRRR Property';
      case 'flip': return 'Fix & Flip Property';
      case 'wholesale': return 'Wholesale Deal';
      default: return 'Property';
    }
  };

  const handlePropertySelect = async (propertyId: string) => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8081/api/properties/${propertyId}/investment-data`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch property data');
      }

      const data = await response.json();
      
      // API returns flat structure: properties at root level with nested cashflowDefaults
      // Property data is directly on data object (data.propertyId, data.address, etc.)
      // Cashflow defaults are in data.cashflowDefaults
      const property = data;  // Properties are at root level
      const cashflow = data.cashflowDefaults || {};  // Cashflow defaults are nested
      
      console.log('API Response - Property data:', property);
      console.log('API Response - Cashflow defaults:', cashflow);
      console.log('API Response - Field sources:', data.fieldSources);
      console.log('API Response - Data completeness:', data.dataCompleteness);
      
      // Store field sources for confidence indicators
      if (data.fieldSources) {
        setFieldSources(data.fieldSources);
      }
      
      // Store data completeness for the dashboard panel
      if (data.dataCompleteness) {
        setDataCompleteness(data.dataCompleteness);
      }
      
      // Store cashflow defaults for the dashboard panel
      if (data.cashflowDefaults) {
        setCashflowDefaults(data.cashflowDefaults);
      }
      
      const newFormData: PropertyData = {
        zpid: property.propertyId,
        
        address: property.address || '',
        city: property.city || '',
        state: property.state || '',
        zipCode: property.zipCode || property.postalCode || '',
        fairMarketValue: property.zestimate || property.listPrice || '',
        vacancyRate: cashflow.vacancyRate ? cashflow.vacancyRate * 100 : 5,
        advertisingCostPerVacancy: 0,
        numberOfUnits: cashflow.numberOfUnits || 1,
        annualAppreciationRate: cashflow.annualAppreciation ? cashflow.annualAppreciation * 100 : 3,
        
        offerPrice: property.listPrice || cashflow.offerPrice || '',
        repairs: cashflow.repairs || 0,
        repairsContingency: cashflow.repairsContingency || 0,
        lendersFee: cashflow.lenderFee || 0,
        brokerFee: cashflow.brokerFee || 0,
        environmentals: cashflow.environmentals || 0,
        inspectionsOrEngineerReport: cashflow.inspections || 0,
        appraisals: cashflow.appraisals || 0,
        misc: cashflow.otherClosingCosts || 0,
        transferTax: cashflow.transferTax || 0,
        legal: cashflow.legalClose || 0,
        realPurchasePrice: property.listPrice || '',
        
        firstMtgPrincipleBorrowed: cashflow.firstPrincipal || '',
        firstMtgAmortizationPeriod: cashflow.firstAmortYears || 30,
        firstMtgCMHCFeePercent: 0,
        firstMtgTotalPrinciple: cashflow.firstPrincipal || '',
        firstMtgTotalMonthlyPayment: '',
        interestOnlyPrincipleAmount: cashflow.secondPrincipal || 0,
        interestOnlyInterestRate: property.marketData?.currentMortgageRate || (cashflow.firstRateAnnual ? cashflow.firstRateAnnual * 100 : 6.5),
        interestOnlyTotalPaymentRate: 0,
        otherMonthlyFinancingCost: cashflow.otherMonthlyFinancingCosts || 0,
        cashRequiredToClose: '',
        
        grossRents: property.marketData?.estimatedMonthlyRent 
          ? property.marketData.estimatedMonthlyRent * 12 
          : (cashflow.grossRentsAnnual || ''),
        parking: cashflow.parkingAnnual || 0,
        storage: cashflow.storageAnnual || 0,
        laundryVending: cashflow.laundryVendingAnnual || 0,
        otherIncome: cashflow.otherIncomeAnnual || 0,
        
        propertyTaxes: property.annualPropertyTax || cashflow.propertyTaxes || '',
        insurance: cashflow.insurance || 0,
        repairsExpense: 0,
        electricity: cashflow.electricity || 0,
        gas: cashflow.gas || 0,
        lawnSnowMaintenance: 0,
        waterSewer: cashflow.waterSewer || 0,
        cable: cashflow.cable || 0,
        management: 0,
        caretaking: cashflow.caretaking || 0,
        advertising: cashflow.advertising || 0,
        associationFees: property.monthlyHoa ? property.monthlyHoa * 12 : (cashflow.associationFees || 0),
        pestControl: cashflow.pest || 0,
        security: cashflow.security || 0,
        trashRemoval: cashflow.trash || 0,
        miscellaneous: cashflow.misc || 0,
        commonAreaMaintenance: cashflow.commonAreaMaintenance || 0,
        capitalImprovements: cashflow.capitalImprovements || 0,
        accounting: cashflow.accounting || 0,
        legalExpense: cashflow.legal || 0,
        badDebts: cashflow.badDebts || 0,
        otherExpense: cashflow.otherExpenses || 0,
        evictions: cashflow.evictions || 0,
        
        propertyType: property.propertyType,
        bedrooms: property.bedrooms || property.beds,
        bathrooms: property.bathrooms || property.baths,
        livingArea: property.livingArea || property.sqft,
        lotSize: property.lotSize || property.lotSqft,
        yearBuilt: property.yearBuilt,
        zestimate: property.zestimate,
        rentEstimate: property.marketData?.estimatedMonthlyRent,
        annualPropertyTax: property.annualPropertyTax,
        monthlyHoa: property.monthlyHoa,
        pricePerSqft: property.pricePerSqft,
        daysOnMarket: property.daysOnMarket,
        arv: (strategy === 'brrrr' || strategy === 'flip') ? (property.zestimate || property.listPrice) : undefined,
        rehabBudget: (strategy === 'brrrr' || strategy === 'flip') ? 0 : undefined,
      };
      
      setFormData(newFormData);
      setInputMethod('manual');
    } catch (error) {
      console.error('Error fetching property:', error);
      alert('Failed to import property data. Please make sure the backend server is running on port 8081.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof PropertyData, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Validate required fields before submission
  const validateFormData = (): { isValid: boolean; missingFields: string[] } => {
    const missingFields: string[] = [];
    
    // Critical fields for investment analysis
    if (!formData.offerPrice || Number(formData.offerPrice) <= 0) {
      missingFields.push('Offer Price / Purchase Price');
    }
    if (!formData.grossRents || Number(formData.grossRents) <= 0) {
      missingFields.push('Gross Annual Rents');
    }
    if (!formData.address) {
      missingFields.push('Property Address');
    }
    
    // Important financial fields
    if (!formData.propertyTaxes || Number(formData.propertyTaxes) <= 0) {
      missingFields.push('Annual Property Taxes');
    }
    if (!formData.insurance || Number(formData.insurance) <= 0) {
      missingFields.push('Annual Insurance');
    }
    
    return {
      isValid: missingFields.length === 0,
      missingFields
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setReport(null);

    // Validate form data first
    const validation = validateFormData();
    if (!validation.isValid) {
      setLoading(false);
      const errorMessage = `⚠️ Cannot generate report. The following required fields are missing or invalid:\n\n• ${validation.missingFields.join('\n• ')}\n\nPlease fill in these fields to generate an accurate investment analysis.`;
      setError(errorMessage);
      return;
    }

    try {
      // Construct the request DTO
      const requestPayload = {
        apiData: {
          propertyId: formData.zpid,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          zip: formData.zipCode,
          listPrice: Number(formData.offerPrice) || 0,
          estimate: Number(formData.fairMarketValue) || 0,
          beds: formData.bedrooms,
          baths: formData.bathrooms,
          sqft: formData.livingArea,
          yearBuilt: formData.yearBuilt,
          propertyType: formData.propertyType
        },
        marketData: {
          estimatedMonthlyRent: formData.rentEstimate,
          estimatedPropertyTax: formData.annualPropertyTax,
          estimatedHOA: formData.monthlyHoa
        },
        userInput: {
          offerPrice: Number(formData.offerPrice) || 0,
          downPaymentPercent: 0.20, // Default assumption if not in form
          actualMonthlyRent: Number(formData.grossRents) / 12 || 0,
          mortgageRate: Number(formData.interestOnlyInterestRate) / 100 || 0.065,
          loanTermYears: Number(formData.firstMtgAmortizationPeriod) || 30,
          actualPropertyTax: Number(formData.propertyTaxes) || 0,
          actualInsurance: Number(formData.insurance) || 0,
          actualHOA: Number(formData.associationFees) / 12 || 0,
          maintenance: Number(formData.repairsExpense) || 0,
          utilities: (Number(formData.electricity) + Number(formData.gas) + Number(formData.waterSewer)) / 12 || 0,
          otherIncome: (Number(formData.parking) + Number(formData.storage) + Number(formData.laundryVending) + Number(formData.otherIncome)) / 12 || 0
        },
        useMarketRent: false,
        useMarketRate: false,
        includeClosingCosts: true
      };

      console.log('Sending report request:', requestPayload);

      const response = await fetch('http://localhost:8081/api/report/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server error response:', errorText);
        throw new Error(`Server error (${response.status}): ${errorText || 'Unknown error'}`);
      }

      const result: InvestmentReportResponse = await response.json();
      console.log('Report generated successfully:', result);
      setReport(result);
      
      // Scroll to report
      setTimeout(() => {
        document.getElementById('analysis-report')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

    } catch (err: any) {
      console.error('Analysis failed:', err);
      
      // Provide more specific error messages
      let errorMessage = '❌ Failed to generate investment report.\n\n';
      
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        errorMessage += '🔌 Connection Error: Cannot connect to the backend server.\n\n';
        errorMessage += 'Please ensure:\n';
        errorMessage += '• The backend server is running on port 8081\n';
        errorMessage += '• No firewall is blocking the connection';
      } else if (err.message?.includes('Server error')) {
        errorMessage += `🖥️ ${err.message}\n\n`;
        errorMessage += 'The server encountered an error processing your request.';
      } else {
        errorMessage += `Error: ${err.message || 'Unknown error'}\n\n`;
        errorMessage += 'Please check your inputs and try again.';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Selection Screen
  if (inputMethod === 'select') {
    return (
      <div className="property-form-container">
        <div className="property-form-header">
          <h2>Add New {getStrategyTitle()}</h2>
          <button onClick={onClose} className="close-button">×</button>
        </div>

        <div className="input-method-selection">
          <div className="selection-card" onClick={() => setInputMethod('search')}>
            <div className="card-icon import-icon">
              <FiDownload style={{ width: '2.5rem', height: '2.5rem' }} />
            </div>
            <h3>Import</h3>
            <p>Search and select properties to automatically import data from Zillow</p>
            <div className="card-badge">Recommended</div>
          </div>

          <div className="selection-card" onClick={() => setInputMethod('manual')}>
            <div className="card-icon manual-icon">
              <FiHome style={{ width: '2.5rem', height: '2.5rem' }} />
            </div>
            <h3>Enter Manually</h3>
            <p>Input all property details manually for custom analysis</p>
          </div>
        </div>
      </div>
    );
  }

  // Property Search Screen
  if (inputMethod === 'search') {
    return (
      <PropertySearch
        onPropertySelect={handlePropertySelect}
        onCancel={() => setInputMethod('select')}
      />
    );
  }

  // Manual Entry Form
  return (
    <div className="property-form-container">
      <div className="property-form-header">
        <h2>{formData.zpid ? 'Review' : 'Enter'} {getStrategyTitle()} Details</h2>
        <button onClick={onClose} className="close-button">×</button>
      </div>

      <form onSubmit={handleSubmit} className="property-form">
        {/* Data Source Summary - Shows confidence breakdown */}
        {formData.zpid && fieldSources && (
          <DataSourceSummary fieldSources={fieldSources} />
        )}

        {/* Confidence Legend - Explains the indicators */}
        {formData.zpid && fieldSources && (
          <ConfidenceLegend 
            showCounts={true}
            highCount={fieldSources.highConfidenceCount}
            mediumCount={fieldSources.mediumConfidenceCount}
            lowCount={fieldSources.lowConfidenceCount}
          />
        )}

        {/* Data Completeness Dashboard - Shows data quality and missing fields */}
        {formData.zpid && (dataCompleteness || cashflowDefaults) && (
          <DataCompletenessPanel 
            dataCompleteness={dataCompleteness}
            cashflowDefaults={cashflowDefaults}
            onFieldClick={(fieldName, suggestedValue) => {
              console.log('Field clicked:', fieldName, 'Suggested value:', suggestedValue);
              // Could scroll to field or highlight it
            }}
          />
        )}

        {/* Property Details Card (from API) - HIGH CONFIDENCE */}
        {formData.zpid && (formData.bedrooms || formData.bathrooms || formData.livingArea || formData.propertyType) && (
          <div className="form-section property-details-card">
            <div className="section-header">
              <FiHome className="section-icon" />
              <h3>Property Details (from API)</h3>
              <ConfidenceBadge confidence="high" />
            </div>
            <div className="property-details-grid property-details-with-confidence">
              {formData.propertyType && (
                <div className="detail-item">
                  <span className="detail-label">Property Type</span>
                  <span className="detail-value">{formData.propertyType}</span>
                  <ConfidenceIndicator 
                    confidence={getFieldConfidence(fieldSources || undefined, 'propertyType')} 
                    tooltip={getFieldTooltip(fieldSources || undefined, 'propertyType')}
                  />
                </div>
              )}
              {formData.bedrooms !== undefined && formData.bedrooms > 0 && (
                <div className="detail-item">
                  <span className="detail-label">Bedrooms</span>
                  <span className="detail-value">{formData.bedrooms}</span>
                  <ConfidenceIndicator 
                    confidence={getFieldConfidence(fieldSources || undefined, 'bedrooms')} 
                    tooltip={getFieldTooltip(fieldSources || undefined, 'bedrooms')}
                  />
                </div>
              )}
              {formData.bathrooms !== undefined && formData.bathrooms > 0 && (
                <div className="detail-item">
                  <span className="detail-label">Bathrooms</span>
                  <span className="detail-value">{formData.bathrooms}</span>
                  <ConfidenceIndicator 
                    confidence={getFieldConfidence(fieldSources || undefined, 'bathrooms')} 
                    tooltip={getFieldTooltip(fieldSources || undefined, 'bathrooms')}
                  />
                </div>
              )}
              {formData.livingArea !== undefined && formData.livingArea > 0 && (
                <div className="detail-item">
                  <span className="detail-label">Living Area</span>
                  <span className="detail-value">{formData.livingArea?.toLocaleString()} sqft</span>
                  <ConfidenceIndicator 
                    confidence={getFieldConfidence(fieldSources || undefined, 'sqft')} 
                    tooltip={getFieldTooltip(fieldSources || undefined, 'sqft')}
                  />
                </div>
              )}
              {formData.zestimate !== undefined && formData.zestimate > 0 && (
                <div className="detail-item">
                  <span className="detail-label">Estimate</span>
                  <span className="detail-value">${formData.zestimate?.toLocaleString()}</span>
                  <ConfidenceIndicator 
                    confidence="high" 
                    tooltip="Property value estimate from listing data"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* 1. Property Info - HIGH CONFIDENCE fields */}
        <div className="form-section">
          <div className="section-header">
            <FiHome className="section-icon" />
            <h3>1. Property Info</h3>
            <ConfidenceBadge confidence="high" label="✓ API Data" />
          </div>
          <div className="form-grid">
            <div className="form-group full-width">
              <label>Address</label>
              <input type="text" value={formData.address} onChange={(e) => handleInputChange('address', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>City</label>
              <input type="text" value={formData.city} onChange={(e) => handleInputChange('city', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>State</label>
              <input type="text" value={formData.state} onChange={(e) => handleInputChange('state', e.target.value)} maxLength={2} required />
            </div>
            <div className="form-group">
              <label>ZIP Code</label>
              <input type="text" value={formData.zipCode} onChange={(e) => handleInputChange('zipCode', e.target.value)} maxLength={5} required />
            </div>
            <div className="form-group form-field-with-confidence">
              <label>Fair Market Value ($)</label>
              <input type="number" value={formData.fairMarketValue} onChange={(e) => handleInputChange('fairMarketValue', parseFloat(e.target.value) || '')} required 
                className={fieldSources?.fieldSources?.listPrice?.confidence === 'high' ? 'input-high-confidence' : ''}
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'listPrice')} 
                tooltip={getFieldTooltip(fieldSources || undefined, 'listPrice')}
              />
            </div>
            <div className="form-group form-field-with-confidence">
              <label>Vacancy Rate (%)</label>
              <input type="number" step="0.1" value={formData.vacancyRate} onChange={(e) => handleInputChange('vacancyRate', parseFloat(e.target.value) || '')} 
                className="input-low-confidence"
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'vacancyRate')} 
                tooltip={getFieldTooltip(fieldSources || undefined, 'vacancyRate')}
              />
            </div>
            <div className="form-group">
              <label>Number of Units</label>
              <input type="number" value={formData.numberOfUnits} onChange={(e) => handleInputChange('numberOfUnits', parseInt(e.target.value) || '')} min="1" required />
            </div>
            <div className="form-group form-field-with-confidence">
              <label>Annual Appreciation Rate (%)</label>
              <input type="number" step="0.1" value={formData.annualAppreciationRate} onChange={(e) => handleInputChange('annualAppreciationRate', parseFloat(e.target.value) || '')} 
                className="input-low-confidence"
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'appreciationRate')} 
                tooltip={getFieldTooltip(fieldSources || undefined, 'appreciationRate')}
              />
            </div>
          </div>
        </div>

        {/* 2. Purchase Info */}
        <div className="form-section">
          <div className="section-header">
            <span className="section-icon">💰</span>
            <h3>2. Purchase Info</h3>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Offer Price ($)</label>
              <input type="number" value={formData.offerPrice} onChange={(e) => handleInputChange('offerPrice', parseFloat(e.target.value) || '')} required />
            </div>
            <div className="form-group">
              <label>Repairs ($)</label>
              <input type="number" value={formData.repairs} onChange={(e) => handleInputChange('repairs', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Repairs Contingency ($)</label>
              <input type="number" value={formData.repairsContingency} onChange={(e) => handleInputChange('repairsContingency', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Lenders Fee ($)</label>
              <input type="number" value={formData.lendersFee} onChange={(e) => handleInputChange('lendersFee', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Broker Fee ($)</label>
              <input type="number" value={formData.brokerFee} onChange={(e) => handleInputChange('brokerFee', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Environmentals ($)</label>
              <input type="number" value={formData.environmentals} onChange={(e) => handleInputChange('environmentals', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Inspections/Engineer ($)</label>
              <input type="number" value={formData.inspectionsOrEngineerReport} onChange={(e) => handleInputChange('inspectionsOrEngineerReport', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Appraisals ($)</label>
              <input type="number" value={formData.appraisals} onChange={(e) => handleInputChange('appraisals', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Misc (Title, Corp, etc) ($)</label>
              <input type="number" value={formData.misc} onChange={(e) => handleInputChange('misc', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Transfer Tax ($)</label>
              <input type="number" value={formData.transferTax} onChange={(e) => handleInputChange('transferTax', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Legal ($)</label>
              <input type="number" value={formData.legal} onChange={(e) => handleInputChange('legal', parseFloat(e.target.value) || '')} />
            </div>
          </div>
        </div>

        {/* 3. Financing - MEDIUM/LOW CONFIDENCE fields (rates from comps/estimates) */}
        <div className="form-section">
          <div className="section-header">
            <span className="section-icon">🏦</span>
            <h3>3. Financing (Monthly)</h3>
            <ConfidenceBadge confidence="low" label="~ Defaults" />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>1st Mtg Principle Borrowed ($)</label>
              <input type="number" value={formData.firstMtgPrincipleBorrowed} onChange={(e) => handleInputChange('firstMtgPrincipleBorrowed', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Amortization Period (Years)</label>
              <input type="number" value={formData.firstMtgAmortizationPeriod} onChange={(e) => handleInputChange('firstMtgAmortizationPeriod', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group form-field-with-confidence">
              <label>Interest Rate (%)</label>
              <input type="number" step="0.01" value={formData.interestOnlyInterestRate} onChange={(e) => handleInputChange('interestOnlyInterestRate', parseFloat(e.target.value) || '')} 
                className="input-low-confidence"
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'currentMortgageRate')} 
                tooltip={getFieldTooltip(fieldSources || undefined, 'currentMortgageRate')}
              />
            </div>
            <div className="form-group">
              <label>CMHC Fee (%)</label>
              <input type="number" step="0.01" value={formData.firstMtgCMHCFeePercent} onChange={(e) => handleInputChange('firstMtgCMHCFeePercent', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>2nd Mtg/Interest Only Principal ($)</label>
              <input type="number" value={formData.interestOnlyPrincipleAmount} onChange={(e) => handleInputChange('interestOnlyPrincipleAmount', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Other Monthly Financing Cost ($)</label>
              <input type="number" value={formData.otherMonthlyFinancingCost} onChange={(e) => handleInputChange('otherMonthlyFinancingCost', parseFloat(e.target.value) || '')} />
            </div>
          </div>
        </div>

        {/* 4. Income - MEDIUM CONFIDENCE (rent estimates from comps) */}
        <div className="form-section">
          <div className="section-header">
            <span className="section-icon">📈</span>
            <h3>4. Income (Annual)</h3>
            <ConfidenceBadge confidence="medium" label="≈ From Comps" />
          </div>
          <div className="form-grid">
            <div className="form-group form-field-with-confidence">
              <label>Gross Rents ($)</label>
              <input 
                type="number" 
                value={formData.grossRents} 
                onChange={(e) => handleInputChange('grossRents', parseFloat(e.target.value) || '')} 
                className={fieldSources?.fieldSources?.estimatedMonthlyRent ? 'input-medium-confidence' : ''}
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'estimatedMonthlyRent')} 
                tooltip="Rent estimate based on similar rentals in area - verify with local market research"
              />
            </div>
            <div className="form-group">
              <label>Parking ($)</label>
              <input type="number" value={formData.parking} onChange={(e) => handleInputChange('parking', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Storage ($)</label>
              <input type="number" value={formData.storage} onChange={(e) => handleInputChange('storage', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Laundry/Vending ($)</label>
              <input type="number" value={formData.laundryVending} onChange={(e) => handleInputChange('laundryVending', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Other Income ($)</label>
              <input type="number" value={formData.otherIncome} onChange={(e) => handleInputChange('otherIncome', parseFloat(e.target.value) || '')} />
            </div>
          </div>
        </div>

        {/* 5. Expenses - MIXED CONFIDENCE (taxes from API, others estimated) */}
        <div className="form-section">
          <div className="section-header">
            <span className="section-icon">📊</span>
            <h3>5. Operating Expenses (Annual)</h3>
            <ConfidenceBadge confidence="medium" label="≈ Mixed Sources" />
          </div>
          <div className="form-grid">
            <div className="form-group form-field-with-confidence">
              <label>Property Taxes ($)</label>
              <input 
                type="number" 
                value={formData.propertyTaxes} 
                onChange={(e) => handleInputChange('propertyTaxes', parseFloat(e.target.value) || '')} 
                className={fieldSources?.fieldSources?.annualPropertyTax?.confidence === 'high' ? 'input-high-confidence' : 'input-medium-confidence'}
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'annualPropertyTax')} 
                tooltip={getFieldTooltip(fieldSources || undefined, 'annualPropertyTax')}
              />
            </div>
            <div className="form-group form-field-with-confidence">
              <label>Insurance ($)</label>
              <input type="number" value={formData.insurance} onChange={(e) => handleInputChange('insurance', parseFloat(e.target.value) || '')} 
                className="input-low-confidence"
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'estimatedInsurance')} 
                tooltip={getFieldTooltip(fieldSources || undefined, 'estimatedInsurance')}
              />
            </div>
            <div className="form-group form-field-with-confidence">
              <label>Repairs/Maintenance ($)</label>
              <input type="number" value={formData.repairsExpense} onChange={(e) => handleInputChange('repairsExpense', parseFloat(e.target.value) || '')} 
                className="input-low-confidence"
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'repairsRate')} 
                tooltip={getFieldTooltip(fieldSources || undefined, 'repairsRate')}
              />
            </div>
            <div className="form-group">
              <label>Electricity ($)</label>
              <input type="number" value={formData.electricity} onChange={(e) => handleInputChange('electricity', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Gas ($)</label>
              <input type="number" value={formData.gas} onChange={(e) => handleInputChange('gas', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Water/Sewer ($)</label>
              <input type="number" value={formData.waterSewer} onChange={(e) => handleInputChange('waterSewer', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Cable ($)</label>
              <input type="number" value={formData.cable} onChange={(e) => handleInputChange('cable', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Lawn/Snow Maintenance ($)</label>
              <input type="number" value={formData.lawnSnowMaintenance} onChange={(e) => handleInputChange('lawnSnowMaintenance', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group form-field-with-confidence">
              <label>Management ($)</label>
              <input type="number" value={formData.management} onChange={(e) => handleInputChange('management', parseFloat(e.target.value) || '')} 
                className="input-low-confidence"
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'managementRate')} 
                tooltip={getFieldTooltip(fieldSources || undefined, 'managementRate')}
              />
            </div>
            <div className="form-group">
              <label>Caretaking ($)</label>
              <input type="number" value={formData.caretaking} onChange={(e) => handleInputChange('caretaking', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Advertising ($)</label>
              <input type="number" value={formData.advertising} onChange={(e) => handleInputChange('advertising', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group form-field-with-confidence">
              <label>HOA/Association Fees ($)</label>
              <input type="number" value={formData.associationFees} onChange={(e) => handleInputChange('associationFees', parseFloat(e.target.value) || '')} 
                className={fieldSources?.fieldSources?.monthlyHoa?.confidence === 'high' ? 'input-high-confidence' : 'input-medium-confidence'}
              />
              <ConfidenceIndicator 
                confidence={getFieldConfidence(fieldSources || undefined, 'monthlyHoa') || getFieldConfidence(fieldSources || undefined, 'averageHoa')} 
                tooltip={getFieldTooltip(fieldSources || undefined, 'monthlyHoa') || getFieldTooltip(fieldSources || undefined, 'averageHoa')}
              />
            </div>
            <div className="form-group">
              <label>Pest Control ($)</label>
              <input type="number" value={formData.pestControl} onChange={(e) => handleInputChange('pestControl', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Security ($)</label>
              <input type="number" value={formData.security} onChange={(e) => handleInputChange('security', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Trash Removal ($)</label>
              <input type="number" value={formData.trashRemoval} onChange={(e) => handleInputChange('trashRemoval', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Common Area Maintenance ($)</label>
              <input type="number" value={formData.commonAreaMaintenance} onChange={(e) => handleInputChange('commonAreaMaintenance', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Capital Improvements ($)</label>
              <input type="number" value={formData.capitalImprovements} onChange={(e) => handleInputChange('capitalImprovements', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Accounting ($)</label>
              <input type="number" value={formData.accounting} onChange={(e) => handleInputChange('accounting', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Legal ($)</label>
              <input type="number" value={formData.legalExpense} onChange={(e) => handleInputChange('legalExpense', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Bad Debts ($)</label>
              <input type="number" value={formData.badDebts} onChange={(e) => handleInputChange('badDebts', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Evictions ($)</label>
              <input type="number" value={formData.evictions} onChange={(e) => handleInputChange('evictions', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Miscellaneous ($)</label>
              <input type="number" value={formData.miscellaneous} onChange={(e) => handleInputChange('miscellaneous', parseFloat(e.target.value) || '')} />
            </div>
            <div className="form-group">
              <label>Other Expenses ($)</label>
              <input type="number" value={formData.otherExpense} onChange={(e) => handleInputChange('otherExpense', parseFloat(e.target.value) || '')} />
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="error-message" style={{ 
            color: '#b91c1c', 
            padding: '1rem', 
            backgroundColor: '#fef2f2', 
            borderRadius: '8px', 
            marginBottom: '1rem',
            border: '1px solid #fecaca',
            whiteSpace: 'pre-wrap',
            lineHeight: '1.6'
          }}>
            <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', fontSize: '1.1rem' }}>
              {error.split('\n')[0]}
            </div>
            <div style={{ fontSize: '0.95rem' }}>
              {error.split('\n').slice(1).map((line, index) => (
                <div key={index} style={{ marginLeft: line.startsWith('•') ? '0.5rem' : '0' }}>
                  {line}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Report Section */}
        {report && (
          <div id="analysis-report" className="form-section report-section" style={{ backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
            <div className="section-header">
              <span className="section-icon" style={{ color: '#0284c7' }}>📊</span>
              <h3 style={{ color: '#0284c7' }}>Investment Analysis Report</h3>
            </div>
            
            <div className="report-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
              <div className="metric-card" style={{ background: 'white', padding: '1rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <div className="metric-label" style={{ color: '#64748b', fontSize: '0.875rem' }}>Monthly Cashflow</div>
                <div className="metric-value" style={{ fontSize: '1.5rem', fontWeight: 'bold', color: report.analysis.yearOne.monthlyCashflow >= 0 ? '#16a34a' : '#dc2626' }}>
                  ${report.analysis.yearOne.monthlyCashflow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>

              <div className="metric-card" style={{ background: 'white', padding: '1rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <div className="metric-label" style={{ color: '#64748b', fontSize: '0.875rem' }}>Cash on Cash Return</div>
                <div className="metric-value" style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2563eb' }}>
                  {(report.analysis.yearOne.cashOnCashReturn * 100).toFixed(2)}%
                </div>
              </div>

              <div className="metric-card" style={{ background: 'white', padding: '1rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <div className="metric-label" style={{ color: '#64748b', fontSize: '0.875rem' }}>Cap Rate</div>
                <div className="metric-value" style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2563eb' }}>
                  {(report.analysis.yearOne.capRate * 100).toFixed(2)}%
                </div>
              </div>

              <div className="metric-card" style={{ background: 'white', padding: '1rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <div className="metric-label" style={{ color: '#64748b', fontSize: '0.875rem' }}>Total ROI (Year 1)</div>
                <div className="metric-value" style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2563eb' }}>
                  {(report.analysis.yearOne.totalROI * 100).toFixed(2)}%
                </div>
              </div>
            </div>

            <div className="data-quality" style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#64748b' }}>
              Data Confidence: <strong>{report.dataQuality.overallConfidence}</strong> (Completeness: {(report.dataQuality.completenessScore * 100).toFixed(0)}%)
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="form-actions">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Analyzing...' : `Analyze ${getStrategyTitle()}`}
          </button>
        </div>
      </form>
    </div>
  );
}
