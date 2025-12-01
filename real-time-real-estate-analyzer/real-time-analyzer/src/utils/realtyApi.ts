/**
 * RealtyInUS API Service
 * 
 * Frontend Integration with RealtyInUS Backend API
 * Based on FRONTEND_HANDOFF.md specification
 * 
 * Base URL: http://localhost:8081
 * CORS: Enabled
 * Last updated: 2025-12-01
 * 
 * Workflow:
 * 1. Search: User searches by ZIP/city/state/status
 * 2. Detail: User selects a listing by property_id
 * 3. Similar homes (comps): Retrieved by property_id
 * 4. Investment data: Aggregates detail + market estimates + recommendations
 * 5. Report: Generate JSON/PDF investment analysis report
 */

// Base URL for the RealtyInUS API backend (port 8081 per handoff doc)
const REALTY_API_BASE_URL = process.env.REACT_APP_REALTY_API_URL || 'http://localhost:8081';

// ============ Type Definitions (per FRONTEND_HANDOFF.md) ============

// === Search Types ===
export interface PropertySearchParams {
  postalCode?: string;
  city?: string;
  stateCode?: string;
  location?: string;  // Combined location string
  status?: 'for_sale' | 'for_rent' | 'sold';
  page?: number;
  limit?: number;
}

export interface PropertySummary {
  propertyId: string;
  zpid?: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  listPrice: number;
  beds: number;
  baths: number;
  sqft: number;
  propertyType: string;
  status: string;
  photoUrl?: string;
  estimate?: number;
  listDate?: string;
  daysOnMarket?: number;
  lat?: number;
  lon?: number;
}

export interface PropertySearchResponse {
  total: number;
  count: number;
  properties: PropertySummary[];
}

// === Property Detail Types ===
export interface PropertyDetail {
  propertyId: string;
  address: string;
  fullAddress?: string;
  city: string;
  state: string;
  postalCode: string;
  listPrice: number;
  estimate?: number;  // FMV
  beds: number;
  baths: number;
  sqft: number;
  lotSize?: number;
  yearBuilt?: number;
  propertyType: string;
  status: string;
  description?: string;
  photoUrl?: string;
  photos?: string[];
  features?: string[];
  heating?: string[];
  cooling?: string[];
  parkingFeatures?: string[];
  hoaFee?: number;
  taxAssessment?: number;
  annualTax?: number;
  lat?: number;
  lon?: number;
  daysOnMarket?: number;
  listingDate?: string;
  lastSoldPrice?: number;
  lastSoldDate?: string;
  pricePerSqft?: number;
}

// === Comparable Property Types ===
export interface ComparableProperty {
  propertyId: string;
  address: string;
  city?: string;
  state?: string;
  postalCode?: string;
  price?: number;
  listPrice?: number;
  soldPrice?: number;
  beds: number;
  baths: number;
  sqft: number;
  yearBuilt?: number;
  propertyType?: string;
  status?: string;
  soldDate?: string;
  distance?: number;
  pricePerSqft?: number;
  photoUrl?: string;
}

// === Market Data Types (from investment-data endpoint) ===
export interface MarketRecommendations {
  compsAveragePrice?: number;
  compsMedianPrice?: number;
  compsCount?: number;
  suggestedOfferLow?: number;
  suggestedOfferHigh?: number;
}

export interface MarketData {
  estimatedMonthlyRent?: number;
  currentMortgageRate?: number;
  propertyTaxRate?: number;
  averageHoa?: number;
  rentalCompsCount?: number;
  similarHomes?: ComparableProperty[];
  recommendations?: MarketRecommendations;
  // Legacy fields for compatibility
  medianListPrice?: number;
  medianSoldPrice?: number;
  averageDaysOnMarket?: number;
  pricePerSqftTrend?: number;
  inventoryCount?: number;
  monthsOfSupply?: number;
  rentEstimate?: number;
  rentRange?: { low: number; high: number };
}

// === Data Completeness (for UI prompts) ===
export interface DataCompleteness {
  hasEstimate: boolean;
  hasRentEstimate: boolean;
  hasTaxData: boolean;
  hasHOAData: boolean;
  completenessScore: number;
  missingFields: string[];
  recommendation: string;
}

// === Cashflow Defaults (from investment-data) ===
export interface CashflowDefaults {
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  fmv?: number;
  offerPrice?: number;
  annualAppreciation?: number;
  grossRentsAnnual?: number;
  numberOfUnits?: number;
  vacancyRate?: number;
  managementRate?: number;
  repairsRate?: number;
  propertyTaxes?: number;
  insurance?: number;
  electricity?: number;
  gas?: number;
  waterSewer?: number;
  firstPrincipal?: number;
  firstRateAnnual?: number;
  firstAmortYears?: number;
  holdYears?: number;
  rentGrowth?: number;
  expenseGrowth?: number;
  exitCostRate?: number;
}

// === Enriched Property Data (investment-data response) ===
export interface EnrichedPropertyData {
  propertyInfo: PropertyDetail;
  marketData?: MarketData;
  cashflowDefaults?: CashflowDefaults;
  dataCompleteness?: DataCompleteness;
}

export interface InvestmentDataResponse {
  success: boolean;
  data?: EnrichedPropertyData;
  error?: string;
  warnings?: string[];
}

// ============ Report Types (per Section 3 & 4 of FRONTEND_HANDOFF.md) ============

// === Report Request Types ===
export interface ReportApiData {
  propertyId: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  listPrice: number;
  estimate?: number;
  beds?: number;
  baths?: number;
  sqft?: number;
  yearBuilt?: number;
  propertyType?: string;
  status?: string;
  daysOnMarket?: number;
  listingDate?: string;
}

export interface ReportMarketData {
  estimatedMonthlyRent?: number;
  currentMortgageRate?: number;
  estimatedPropertyTax?: number;
  estimatedInsurance?: number;
  estimatedHOA?: number;
  recommendedVacancyRate?: number;  // default 0.05
  recommendedManagementRate?: number;  // default 0.08
  recommendedRepairsRate?: number;  // default 0.05
}

export interface ReportUserInput {
  // Purchase
  offerPrice?: number;  // default: listPrice
  downPaymentPercent?: number;  // default: 0.20
  
  // Income
  actualMonthlyRent?: number;  // required if useMarketRent=false
  parkingIncome?: number;
  storageIncome?: number;
  otherIncome?: number;
  
  // Expenses (annual)
  actualPropertyTax?: number;
  actualInsurance?: number;
  actualHOA?: number;
  utilities?: number;
  maintenance?: number;
  
  // Financing
  mortgageRate?: number;  // required if useMarketRate=false
  loanTermYears?: number;  // default: 30
  interestOnlyYears?: number;  // default: 0
  
  // Strategy
  holdYears?: number;  // default: 10
  expectedAppreciation?: number;  // default: 0.04
}

export interface InvestmentReportRequest {
  apiData: ReportApiData;
  marketData?: ReportMarketData;
  userInput: ReportUserInput;
  useMarketRent?: boolean;
  useMarketRate?: boolean;
  includeClosingCosts?: boolean;
}

// === Report Response Types ===
export interface YearOneAnalysis {
  purchasePrice: number;
  cashToClose: number;
  loanAmount: number;
  downPayment: number;
  grossIncome: number;
  vacancyLoss: number;
  effectiveGrossIncome: number;
  operatingExpenses: number;
  netOperatingIncome: number;
  annualDebtService: number;
  monthlyPayment: number;
  dscr: number;
  monthlyCashflow: number;
  annualCashflow: number;
  capRate: number;
  cashOnCashReturn: number;
  grm: number;
  expenseRatio: number;
  expenseToIncomeRatio: number;
  loanToValue: number;
  equityROI: number;
  appreciationROI: number;
  totalROI: number;
  equityMultiple: number;
}

export interface ProjectionYear {
  year: number;
  totalIncome: number;
  vacancyLoss: number;
  management: number;
  repairsRateBased: number;
  operatingExpenses: number;
  noi: number;
  debtService: number;
  cashflow: number;
  principalPaydown: number;
  loanBalance: number;
  endingBalanceFirst: number;
  endingBalanceSecond: number;
  propertyValue: number;
  equity: number;
  cumulativeCashflow: number;
}

export interface ExitAnalysis {
  exitYear: number;
  propertyValue: number;
  loanBalance: number;
  equity: number;
  sellingCosts: number;
  netProceeds: number;
  totalReturn: number;
  totalCashInvested: number;
  totalProfit: number;
  totalROI: number;
}

export interface ReportAnalysis {
  yearOne: YearOneAnalysis;
  projection: ProjectionYear[];
  exit: ExitAnalysis;
  irr?: number;
  warnings?: string[];
  assumptions?: string[];
}

export interface FieldSource {
  source: string;
  confidence: string;
  details?: string;
}

export interface ReportPropertyInfo {
  propertyId: string;
  address: string;
  fullAddress?: string;
  zip: string;
  listPrice: number;
  offerPrice: number;
  fmv?: number;
  propertyType?: string;
  beds?: number;
  baths?: number;
  sqft?: number;
  yearBuilt?: number;
  photoUrl?: string;
  status?: string;
  monthlyRent?: number;
  daysOnMarket?: number;
  listingDate?: string;
  fieldSources?: Record<string, FieldSource>;
}

export interface DataQuality {
  overallScore: number;
  dataAge?: string;
  sourceReliability?: string;
  missingCriticalFields?: string[];
}

export interface DataSources {
  propertyData?: string;
  rentEstimate?: string;
  mortgageRate?: string;
  taxData?: string;
}

export interface InvestmentReportResponse {
  generatedAt: string;
  propertyInfo: ReportPropertyInfo;
  analysis: ReportAnalysis;
  cashflowRequest?: any;  // Echo of calculator inputs
  dataQuality?: DataQuality;
  dataSources?: DataSources;
}

// ============ API Functions ============

/**
 * Search properties by location
 * GET /api/properties/search
 * 
 * @param params Search parameters (postalCode, city, stateCode, status, page, limit)
 * @returns PropertySearchResponse with total count and list of properties
 */
export async function searchProperties(params: PropertySearchParams): Promise<PropertySearchResponse> {
  try {
    const queryParams = new URLSearchParams();
    
    if (params.postalCode) queryParams.append('postalCode', params.postalCode);
    if (params.city) queryParams.append('city', params.city);
    if (params.stateCode) queryParams.append('stateCode', params.stateCode);
    if (params.location) queryParams.append('location', params.location);
    if (params.status) queryParams.append('status', params.status);
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());

    const response = await fetch(
      `${REALTY_API_BASE_URL}/api/properties/search?${queryParams.toString()}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 0 || response.status === 503 || response.status === 502) {
        throw new Error('BACKEND_NOT_RUNNING');
      }
      const errorText = await response.text();
      throw new Error(`Failed to search properties: ${response.status} ${response.statusText}. ${errorText}`);
    }

    const data = await response.json();
    
    // Handle different response formats from the API
    if (Array.isArray(data)) {
      return {
        total: data.length,
        count: data.length,
        properties: mapToPropertySummaries(data),
      };
    }
    
    return {
      total: data.total || 0,
      count: data.count || (data.properties?.length || 0),
      properties: mapToPropertySummaries(data.properties || []),
    };
  } catch (error: any) {
    console.error('Error searching properties:', error);
    if (error.message === 'BACKEND_NOT_RUNNING' || error.message?.includes('Failed to fetch') || error.name === 'TypeError') {
      throw new Error('Backend server is not running. Please start the RealtyInUS service on port 8081.');
    }
    throw error;
  }
}

/**
 * Get detailed property information
 * GET /api/properties/{propertyId}
 * 
 * Behavior: v3/detail primary; v3/list fallback
 * 
 * @param propertyId The property ID
 * @returns PropertyDetail with comprehensive property information
 */
export async function getPropertyDetail(propertyId: string): Promise<PropertyDetail> {
  try {
    const response = await fetch(
      `${REALTY_API_BASE_URL}/api/properties/${propertyId}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 0 || response.status === 503 || response.status === 502) {
        throw new Error('BACKEND_NOT_RUNNING');
      }
      throw new Error(`Failed to get property details: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return mapToPropertyDetail(data);
  } catch (error: any) {
    console.error('Error getting property details:', error);
    if (error.message === 'BACKEND_NOT_RUNNING' || error.message?.includes('Failed to fetch') || error.name === 'TypeError') {
      throw new Error('Backend server is not running. Please start the RealtyInUS service on port 8081.');
    }
    throw error;
  }
}

/**
 * Get similar/comparable properties
 * GET /api/properties/{propertyId}/similar?limit=10
 * 
 * Behavior: v3 list-similar-homes (status=for_sale), fallback v2; if empty → ZIP approximation
 * 
 * @param propertyId The property ID
 * @param limit Maximum number of comparables to return (default: 10)
 * @returns Array of comparable properties
 */
export async function getSimilarProperties(
  propertyId: string,
  limit: number = 10
): Promise<ComparableProperty[]> {
  try {
    const response = await fetch(
      `${REALTY_API_BASE_URL}/api/properties/${propertyId}/similar?limit=${limit}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 0 || response.status === 503 || response.status === 502) {
        throw new Error('BACKEND_NOT_RUNNING');
      }
      throw new Error(`Failed to get similar properties: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data.map(mapToComparableProperty) : [];
  } catch (error: any) {
    console.error('Error getting similar properties:', error);
    if (error.message === 'BACKEND_NOT_RUNNING' || error.message?.includes('Failed to fetch') || error.name === 'TypeError') {
      throw new Error('Backend server is not running. Please start the RealtyInUS service on port 8081.');
    }
    throw error;
  }
}

/**
 * Get investment analysis data for a property
 * GET /api/properties/{propertyId}/investment-data
 * 
 * Returns EnrichedPropertyDTO with:
 * - propertyInfo: id, address, city, state, postalCode, listPrice, beds/baths/sqft, yearBuilt, status, etc.
 * - marketData: estimatedMonthlyRent, currentMortgageRate, propertyTaxRate, averageHoa, similarHomes[], recommendations
 * - cashflowDefaults + metadata
 * - dataCompleteness for UI prompts
 * 
 * @param propertyId The property ID
 * @returns InvestmentDataResponse with success status, enriched data, and any warnings
 */
export async function getInvestmentData(propertyId: string): Promise<InvestmentDataResponse> {
  try {
    const response = await fetch(
      `${REALTY_API_BASE_URL}/api/properties/${propertyId}/investment-data`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 0 || response.status === 503 || response.status === 502) {
        return {
          success: false,
          error: 'Backend server is not running. Please start the RealtyInUS service on port 8081.',
        };
      }
      const errorText = await response.text();
      return {
        success: false,
        error: `Failed to get investment data: ${response.status} ${response.statusText}. ${errorText}`,
      };
    }

    const data = await response.json();
    
    const enrichedData: EnrichedPropertyData = {
      propertyInfo: mapToPropertyDetail(data.propertyInfo || data),
      marketData: mapToMarketData(data.marketData),
      cashflowDefaults: data.cashflowDefaults || {},
      dataCompleteness: data.dataCompleteness || {
        hasEstimate: false,
        hasRentEstimate: false,
        hasTaxData: false,
        hasHOAData: false,
        completenessScore: 0,
        missingFields: [],
        recommendation: 'No data completeness information available.',
      },
    };
    
    // Collect warnings from data completeness
    const warnings: string[] = [];
    if (enrichedData.dataCompleteness) {
      if (enrichedData.dataCompleteness.missingFields.length > 0) {
        warnings.push(`Missing data fields: ${enrichedData.dataCompleteness.missingFields.join(', ')}`);
      }
      if (enrichedData.dataCompleteness.recommendation) {
        warnings.push(enrichedData.dataCompleteness.recommendation);
      }
    }
    
    return {
      success: true,
      data: enrichedData,
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  } catch (error: any) {
    console.error('Error getting investment data:', error);
    if (error.message === 'BACKEND_NOT_RUNNING' || error.message?.includes('Failed to fetch') || error.name === 'TypeError') {
      return {
        success: false,
        error: 'Backend server is not running. Please start the RealtyInUS service on port 8081.',
      };
    }
    return {
      success: false,
      error: error.message || 'Unknown error occurred while fetching investment data.',
    };
  }
}

/**
 * Generate investment report (JSON)
 * POST /api/report/generate
 * 
 * @param request InvestmentReportRequest with apiData, marketData, userInput, and flags
 * @returns InvestmentReportResponse with full analysis
 */
export async function generateReport(request: InvestmentReportRequest): Promise<InvestmentReportResponse> {
  try {
    const response = await fetch(
      `${REALTY_API_BASE_URL}/api/report/generate`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      }
    );

    if (!response.ok) {
      if (response.status === 0 || response.status === 503 || response.status === 502) {
        throw new Error('Backend server is not running. Please start the RealtyInUS service on port 8081.');
      }
      const errorText = await response.text();
      throw new Error(`Failed to generate report: ${response.status} ${response.statusText}. ${errorText}`);
    }

    return await response.json();
  } catch (error: any) {
    console.error('Error generating report:', error);
    if (error.message?.includes('Failed to fetch') || error.name === 'TypeError') {
      throw new Error('Backend server is not running. Please start the RealtyInUS service on port 8081.');
    }
    throw error;
  }
}

/**
 * Generate investment report (PDF)
 * POST /api/report/generate/pdf
 * 
 * Downloads PDF file: detailed_property_{id}_{yyyyMMdd_HHmmss}.pdf
 * 
 * @param request InvestmentReportRequest with apiData, marketData, userInput, and flags
 * @returns Blob containing PDF data
 */
export async function generateReportPDF(request: InvestmentReportRequest): Promise<Blob> {
  try {
    const response = await fetch(
      `${REALTY_API_BASE_URL}/api/report/generate/pdf`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      }
    );

    if (!response.ok) {
      if (response.status === 0 || response.status === 503 || response.status === 502) {
        throw new Error('Backend server is not running. Please start the RealtyInUS service on port 8081.');
      }
      const errorText = await response.text();
      throw new Error(`Failed to generate PDF report: ${response.status} ${response.statusText}. ${errorText}`);
    }

    return await response.blob();
  } catch (error: any) {
    console.error('Error generating PDF report:', error);
    if (error.message?.includes('Failed to fetch') || error.name === 'TypeError') {
      throw new Error('Backend server is not running. Please start the RealtyInUS service on port 8081.');
    }
    throw error;
  }
}

/**
 * Download PDF report and trigger browser download
 * 
 * @param request InvestmentReportRequest
 * @param filename Optional custom filename (default: generated from propertyId and timestamp)
 */
export async function downloadReportPDF(
  request: InvestmentReportRequest, 
  filename?: string
): Promise<void> {
  const blob = await generateReportPDF(request);
  
  // Create download link
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  
  // Generate filename if not provided
  const timestamp = new Date().toISOString().replace(/[:\-T]/g, '').slice(0, 15);
  link.download = filename || `detailed_property_${request.apiData.propertyId}_${timestamp}.pdf`;
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

// ============ Helper Functions ============

/**
 * Map raw API response to PropertySummary array
 */
function mapToPropertySummaries(properties: any[]): PropertySummary[] {
  return properties.map((prop: any) => ({
    propertyId: prop.propertyId || prop.zpid || prop.id || '',
    zpid: prop.zpid || prop.propertyId || prop.id || '',
    address: prop.address || '',
    city: prop.city || '',
    state: prop.state || '',
    postalCode: prop.postalCode || prop.zipCode || prop.zip || '',
    listPrice: prop.listPrice || prop.price || 0,
    beds: prop.beds || prop.bedrooms || 0,
    baths: prop.baths || prop.bathrooms || 0,
    sqft: prop.sqft || prop.livingArea || prop.area || 0,
    propertyType: prop.propertyType || '',
    status: prop.status || prop.listingStatus || '',
    photoUrl: prop.photoUrl || prop.imgSrc || prop.image || '',
    estimate: prop.estimate || prop.zestimate || undefined,
    listDate: prop.listDate || prop.listingDate || undefined,
    daysOnMarket: prop.daysOnMarket || undefined,
    lat: prop.lat || prop.latitude || undefined,
    lon: prop.lon || prop.lng || prop.longitude || undefined,
  }));
}

/**
 * Map raw API response to PropertyDetail
 */
function mapToPropertyDetail(data: any): PropertyDetail {
  // Handle nested propertyInfo structure
  const prop = data.propertyInfo || data;
  
  return {
    propertyId: prop.propertyId || prop.zpid || prop.id || '',
    address: prop.address || '',
    fullAddress: prop.fullAddress || undefined,
    city: prop.city || '',
    state: prop.state || '',
    postalCode: prop.postalCode || prop.zipCode || prop.zip || '',
    listPrice: prop.listPrice || prop.price || 0,
    estimate: prop.estimate || prop.zestimate || prop.fmv || undefined,
    beds: prop.beds || prop.bedrooms || 0,
    baths: prop.baths || prop.bathrooms || 0,
    sqft: prop.sqft || prop.livingArea || prop.area || 0,
    lotSize: prop.lotSize || prop.lotAreaValue || undefined,
    yearBuilt: prop.yearBuilt || undefined,
    propertyType: prop.propertyType || '',
    status: prop.status || prop.listingStatus || '',
    description: prop.description || undefined,
    photoUrl: prop.photoUrl || prop.imgSrc || prop.image || '',
    photos: prop.photos || prop.images || [],
    features: prop.features || [],
    heating: prop.heating || [],
    cooling: prop.cooling || [],
    parkingFeatures: prop.parkingFeatures || [],
    hoaFee: prop.hoaFee || prop.monthlyHoa || prop.hoaMonthly || prop.averageHoa || undefined,
    taxAssessment: prop.taxAssessment || undefined,
    annualTax: prop.annualTax || prop.annualPropertyTax || undefined,
    lat: prop.lat || prop.latitude || undefined,
    lon: prop.lon || prop.lng || prop.longitude || undefined,
    daysOnMarket: prop.daysOnMarket || prop.daysOnZillow || undefined,
    listingDate: prop.listingDate || prop.listDate || undefined,
    lastSoldPrice: prop.lastSoldPrice || undefined,
    lastSoldDate: prop.lastSoldDate || undefined,
    pricePerSqft: prop.pricePerSqft || (prop.listPrice && prop.sqft ? Math.round(prop.listPrice / prop.sqft) : undefined),
  };
}

/**
 * Map raw API response to MarketData
 */
function mapToMarketData(data: any): MarketData | undefined {
  if (!data) return undefined;
  
  return {
    estimatedMonthlyRent: data.estimatedMonthlyRent || data.rentEstimate || undefined,
    currentMortgageRate: data.currentMortgageRate || undefined,
    propertyTaxRate: data.propertyTaxRate || undefined,
    averageHoa: data.averageHoa || undefined,
    rentalCompsCount: data.rentalCompsCount || undefined,
    similarHomes: data.similarHomes ? data.similarHomes.map(mapToComparableProperty) : undefined,
    recommendations: data.recommendations ? {
      compsAveragePrice: data.recommendations.compsAveragePrice,
      compsMedianPrice: data.recommendations.compsMedianPrice,
      compsCount: data.recommendations.compsCount,
      suggestedOfferLow: data.recommendations.suggestedOfferLow,
      suggestedOfferHigh: data.recommendations.suggestedOfferHigh,
    } : undefined,
    // Legacy fields
    medianListPrice: data.medianListPrice || undefined,
    medianSoldPrice: data.medianSoldPrice || undefined,
    averageDaysOnMarket: data.averageDaysOnMarket || undefined,
    pricePerSqftTrend: data.pricePerSqftTrend || undefined,
    inventoryCount: data.inventoryCount || undefined,
    monthsOfSupply: data.monthsOfSupply || undefined,
    rentEstimate: data.rentEstimate || data.estimatedMonthlyRent || undefined,
    rentRange: data.rentRange || undefined,
  };
}

/**
 * Map raw API response to ComparableProperty
 */
function mapToComparableProperty(data: any): ComparableProperty {
  return {
    propertyId: data.propertyId || data.zpid || data.id || '',
    address: data.address || '',
    city: data.city || undefined,
    state: data.state || undefined,
    postalCode: data.postalCode || data.zipCode || data.zip || undefined,
    price: data.price || data.listPrice || undefined,
    listPrice: data.listPrice || data.price || undefined,
    soldPrice: data.soldPrice || data.lastSoldPrice || undefined,
    beds: data.beds || data.bedrooms || 0,
    baths: data.baths || data.bathrooms || 0,
    sqft: data.sqft || data.livingArea || data.area || 0,
    yearBuilt: data.yearBuilt || undefined,
    propertyType: data.propertyType || undefined,
    status: data.status || undefined,
    soldDate: data.soldDate || undefined,
    distance: data.distance || undefined,
    pricePerSqft: data.pricePerSqft || undefined,
    photoUrl: data.photoUrl || data.imgSrc || data.image || '',
  };
}

/**
 * Convert EnrichedPropertyData to PropertyForm compatible format
 * This bridges the RealtyInUS API response to the existing PropertyForm component
 * 
 * @param enrichedData The enriched property data from the API
 * @param strategy The investment strategy (rental, brrrr, flip, wholesale)
 */
export function convertToPropertyFormData(
  enrichedData: EnrichedPropertyData, 
  strategy: 'rental' | 'brrrr' | 'flip' | 'wholesale' = 'rental'
): any {
  const { propertyInfo, cashflowDefaults, marketData } = enrichedData;
  
  // Extract rent estimate from market data if available
  const monthlyRent = marketData?.estimatedMonthlyRent || 
    marketData?.rentEstimate ||
    (cashflowDefaults?.grossRentsAnnual ? cashflowDefaults.grossRentsAnnual / 12 : undefined);
  
  // Calculate ARV for BRRRR/Flip strategies
  const arv = (strategy === 'brrrr' || strategy === 'flip') 
    ? (propertyInfo.estimate || propertyInfo.listPrice || undefined) 
    : undefined;
  
  // Get mortgage rate from market data
  const mortgageRate = marketData?.currentMortgageRate 
    ? marketData.currentMortgageRate * 100  // Convert to percentage
    : (cashflowDefaults?.firstRateAnnual ? cashflowDefaults.firstRateAnnual * 100 : undefined);
  
  return {
    // Basic identification
    zpid: propertyInfo.propertyId,
    
    // Property Info
    address: propertyInfo.address,
    city: propertyInfo.city,
    state: propertyInfo.state,
    zipCode: propertyInfo.postalCode,
    fairMarketValue: propertyInfo.estimate || propertyInfo.listPrice || '',
    vacancyRate: cashflowDefaults?.vacancyRate ? cashflowDefaults.vacancyRate * 100 : 5,
    managementRate: cashflowDefaults?.managementRate ? cashflowDefaults.managementRate * 100 : 8,
    advertisingCostPerVacancy: 0,
    numberOfUnits: cashflowDefaults?.numberOfUnits || 1,
    annualAppreciationRate: cashflowDefaults?.annualAppreciation ? cashflowDefaults.annualAppreciation * 100 : 4,
    
    // Purchase Info
    offerPrice: propertyInfo.listPrice || '',
    repairs: 0,
    lendersFee: 0,
    brokerFee: 0,
    inspectionsOrEngineerReport: 0,
    appraisals: 0,
    misc: 0,
    transferTax: 0,
    legal: 0,
    realPurchasePrice: propertyInfo.listPrice || '',
    
    // Financing (Monthly)
    firstMtgPrincipleBorrowed: '',
    firstMtgInterestRate: mortgageRate || '',
    firstMtgAmortizationPeriod: cashflowDefaults?.firstAmortYears || 30,
    firstMtgTotalPrinciple: '',
    firstMtgTotalMonthlyPayment: '',
    secondMtgInterestRate: '',
    secondMtgAmortizationPeriod: '',
    cashRequiredToClose: '',
    
    // Income (Annual)
    grossRents: monthlyRent ? monthlyRent * 12 : '',
    
    // Operating Expenses (Annual)
    propertyTaxes: propertyInfo.annualTax || cashflowDefaults?.propertyTaxes || '',
    insurance: cashflowDefaults?.insurance || 0,
    repairsExpensePercent: cashflowDefaults?.repairsRate ? cashflowDefaults.repairsRate * 100 : 5,
    electricity: cashflowDefaults?.electricity || 0,
    waterSewer: cashflowDefaults?.waterSewer || 0,
    management: 0,
    advertising: 0,
    pestControl: 0,
    security: 0,
    evictions: 0,
    hoa: propertyInfo.hoaFee || marketData?.averageHoa || 0,
    
    // Legacy fields
    propertyType: propertyInfo.propertyType,
    bedrooms: propertyInfo.beds,
    bathrooms: propertyInfo.baths,
    livingArea: propertyInfo.sqft,
    lotSize: propertyInfo.lotSize,
    yearBuilt: propertyInfo.yearBuilt,
    zestimate: propertyInfo.estimate,
    rentEstimate: monthlyRent,
    annualPropertyTax: propertyInfo.annualTax,
    monthlyHoa: propertyInfo.hoaFee,
    pricePerSqft: propertyInfo.pricePerSqft,
    daysOnMarket: propertyInfo.daysOnMarket,
    listingDate: propertyInfo.listingDate,
    heating: propertyInfo.heating?.join(', '),
    cooling: propertyInfo.cooling?.join(', '),
    parkingFeatures: propertyInfo.parkingFeatures?.join(', '),
    
    // Market recommendations
    compsAveragePrice: marketData?.recommendations?.compsAveragePrice,
    compsMedianPrice: marketData?.recommendations?.compsMedianPrice,
    suggestedOfferLow: marketData?.recommendations?.suggestedOfferLow,
    suggestedOfferHigh: marketData?.recommendations?.suggestedOfferHigh,
    
    // BRRRR/Flip specific fields
    arv: arv,
    rehabBudget: (strategy === 'brrrr' || strategy === 'flip') ? 0 : undefined,
  };
}

/**
 * Build InvestmentReportRequest from property data and user inputs
 * Helper to construct report request payload per handoff spec
 */
export function buildReportRequest(
  propertyInfo: PropertyDetail,
  marketData: MarketData | undefined,
  userInputs: {
    offerPrice?: number;
    downPaymentPercent?: number;
    actualMonthlyRent?: number;
    mortgageRate?: number;
    loanTermYears?: number;
    interestOnlyYears?: number;
    holdYears?: number;
    expectedAppreciation?: number;
  },
  options: {
    useMarketRent?: boolean;
    useMarketRate?: boolean;
    includeClosingCosts?: boolean;
  } = {}
): InvestmentReportRequest {
  return {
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
      estimatedPropertyTax: 0,  // Will be filled from propertyInfo if available
      estimatedInsurance: 0,
      estimatedHOA: marketData.averageHoa || 0,
      recommendedVacancyRate: 0.05,
      recommendedManagementRate: 0.08,
      recommendedRepairsRate: 0.05,
    } : undefined,
    userInput: {
      offerPrice: userInputs.offerPrice || propertyInfo.listPrice,
      downPaymentPercent: userInputs.downPaymentPercent || 0.20,
      actualMonthlyRent: userInputs.actualMonthlyRent,
      mortgageRate: userInputs.mortgageRate,
      loanTermYears: userInputs.loanTermYears || 30,
      interestOnlyYears: userInputs.interestOnlyYears || 0,
      holdYears: userInputs.holdYears || 10,
      expectedAppreciation: userInputs.expectedAppreciation || 0.04,
    },
    useMarketRent: options.useMarketRent ?? true,
    useMarketRate: options.useMarketRate ?? true,
    includeClosingCosts: options.includeClosingCosts ?? false,
  };
}

/**
 * Check if the RealtyInUS backend is running
 * @returns true if backend is available, false otherwise
 */
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${REALTY_API_BASE_URL}/api/properties/search?limit=1`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Format currency for display
 */
export function formatCurrency(value: number | undefined): string {
  if (value === undefined || value === null) return 'N/A';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Format percentage for display
 * @param value Decimal value (e.g., 0.05 for 5%)
 * @param decimals Number of decimal places
 */
export function formatPercent(value: number | undefined, decimals: number = 2): string {
  if (value === undefined || value === null) return 'N/A';
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Convert percentage to decimal (e.g., 5 → 0.05)
 */
export function percentToDecimal(percent: number): number {
  return percent / 100;
}

/**
 * Convert decimal to percentage (e.g., 0.05 → 5)
 */
export function decimalToPercent(decimal: number): number {
  return decimal * 100;
}
