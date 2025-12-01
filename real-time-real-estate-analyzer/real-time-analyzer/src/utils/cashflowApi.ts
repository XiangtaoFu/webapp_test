import { PropertyData } from '../components/PropertyForm';

// New DTO structure matching backend InvestmentReportRequestDTO
export interface InvestmentReportRequest {
  apiData: {
    propertyId?: string;
    address?: string;
    city?: string;
    state?: string;
    zip?: string;
    listPrice?: number;
    estimate?: number;
    beds?: number;
    baths?: number;
    sqft?: number;
    yearBuilt?: number;
    propertyType?: string;
    status?: string;
    daysOnMarket?: number;
    listingDate?: string;
    lastSoldPrice?: number;
    lastSoldDate?: string;
  };
  marketData?: {
    estimatedMonthlyRent?: number;
    medianRentPrice?: number;
    avgSoldPrice?: number;
    currentMortgageRate?: number;
    estimatedPropertyTax?: number;
    estimatedInsurance?: number;
    estimatedHOA?: number;
    recommendedVacancyRate?: number;
    recommendedManagementRate?: number;
    recommendedRepairsRate?: number;
  };
  userInput: {
    offerPrice?: number;
    downPaymentPercent?: number;  // decimal: 0.20 = 20%
    actualMonthlyRent?: number;
    parkingIncome?: number;
    storageIncome?: number;
    otherIncome?: number;
    actualPropertyTax?: number;
    actualInsurance?: number;
    actualHOA?: number;
    utilities?: number;
    maintenance?: number;
    mortgageRate?: number;  // decimal: 0.065 = 6.5%
    loanTermYears?: number;
    interestOnlyYears?: number;
    holdYears?: number;
    expectedAppreciation?: number;  // decimal: 0.04 = 4%
  };
  useMarketRent?: boolean;
  useMarketRate?: boolean;
  includeClosingCosts?: boolean;
}

// Legacy interface kept for backward compatibility
export interface CashflowRequest {
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  fmv?: number;
  offerPrice?: number;
  annualAppreciation?: number;
  grossRentsAnnual?: number;
  numberOfUnits?: number;
  parkingAnnual?: number;
  storageAnnual?: number;
  laundryVendingAnnual?: number;
  otherIncomeAnnual?: number;
  vacancyRate?: number;
  managementRate?: number;
  repairsRate?: number;
  propertyTaxes?: number;
  insurance?: number;
  electricity?: number;
  gas?: number;
  waterSewer?: number;
  cable?: number;
  caretaking?: number;
  advertising?: number;
  associationFees?: number;
  pest?: number;
  security?: number;
  trash?: number;
  misc?: number;
  commonAreaMaintenance?: number;
  capitalImprovements?: number;
  accounting?: number;
  legal?: number;
  badDebts?: number;
  evictions?: number;
  otherExpenses?: number;
  firstPrincipal?: number;
  firstRateAnnual?: number;
  firstAmortYears?: number;
  firstInterestOnlyYears?: number;
  secondPrincipal?: number;
  secondRateAnnual?: number;
  secondAmortYears?: number;
  otherMonthlyFinancingCosts?: number;
  repairs?: number;
  repairsContingency?: number;
  lenderFee?: number;
  brokerFee?: number;
  environmentals?: number;
  inspections?: number;
  appraisals?: number;
  transferTax?: number;
  legalClose?: number;
  otherClosingCosts?: number;
  holdYears?: number;
  rentGrowth?: number;
  expenseGrowth?: number;
  exitCostRate?: number;
  managementBase?: string;
}

// New response structure matching backend InvestmentReportResponseDTO
export interface InvestmentReportResponse {
  generatedAt: string;
  propertyInfo: {
    propertyId?: string;
    address?: string;
    fullAddress?: string;
    zip?: string;
    listPrice?: number;
    fmv?: number;
    offerPrice?: number;
    propertyType?: string;
    beds?: number;
    baths?: number;
    sqft?: number;
    yearBuilt?: number;
    status?: string;
    daysOnMarket?: number;
    listingDate?: string;
    monthlyRent?: number;
    fieldSources?: Record<string, { source: string; confidence: string; details: string }>;
  };
  analysis: {
    yearOne: {
      purchasePrice?: number;
      cashToClose?: number;
      loanAmount?: number;
      downPayment?: number;
      grossIncome?: number;
      vacancyLoss?: number;
      effectiveGrossIncome?: number;
      operatingExpenses?: number;
      netOperatingIncome?: number;
      annualDebtService?: number;
      monthlyPayment?: number;
      dscr?: number;
      monthlyCashflow?: number;
      annualCashflow?: number;
      capRate?: number;
      cashOnCashReturn?: number;
      grm?: number;
      expenseRatio?: number;
      expenseToIncomeRatio?: number;
      loanToValue?: number;
      equityROI?: number;
      appreciationROI?: number;
      totalROI?: number;
      equityMultiple?: number;
    };
    projection: Array<{
      year: number;
      totalIncome?: number;
      vacancyLoss?: number;
      management?: number;
      repairsRateBased?: number;
      operatingExpenses?: number;
      noi?: number;
      debtService?: number;
      cashflow?: number;
      cumulativeCashflow?: number;
      principalPaydown?: number;
      loanBalance?: number;
      propertyValue?: number;
      endingBalanceFirst?: number;
      endingBalanceSecond?: number;
      equity?: number;
    }>;
    exit?: {
      exitYear?: number;
      propertyValue?: number;
      loanBalance?: number;
      netProceeds?: number;
      sellingCosts?: number;
      totalReturn?: number;
      totalCashInvested?: number;
      totalProfit?: number;
      totalROI?: number;
    };
    irr?: number;
    warnings?: string[];
    assumptions?: string[];
  };
  cashflowRequest?: CashflowRequest;
  dataQuality?: {
    totalFields: number;
    apiProvided: number;
    marketEstimated: number;
    userProvided: number;
    industryStandard: number;
    completenessScore: number;
    overallConfidence: string;
    missingCritical: string[];
    missingRecommended: string[];
  };
  dataSources?: {
    apiProvidedCount: number;
    marketEstimatedCount: number;
    userProvidedCount: number;
    industryStandardCount: number;
    overallConfidence: string;
  };
}

// Legacy response interface for backward compatibility
export interface CashflowResponse {
  summary: {
    rpp?: number;
    cashToClose?: number;
    totalIncomeY1?: number;
    vacancyLossY1?: number;
    egiY1?: number;
    totalExpensesY1?: number;
    noiY1?: number;
    annualDebtServiceY1?: number;
    dscrY1?: number;
    capRatePPY1?: number;
    capRateFMVY1?: number;
    grmY1?: number;
    avgRentPerUnitY1?: number;
    monthlyProfitY1?: number;
    cashflowPerUnitPerMonthY1?: number;
    ltvFMV?: number;
    ltppPP?: number;
    cashOnCashY1?: number;
    equityROIY1?: number;
    appreciationROIY1?: number;
    totalROIY1?: number;
    forcedAppreciationROIY1?: number;
    irr?: number;
    equityMultiple?: number;
    saleProceedsNet?: number;
  };
  projection: Array<{
    year: number;
    totalIncome?: number;
    vacancyLoss?: number;
    egi?: number;
    management?: number;
    repairsRateBased?: number;
    totalExpenses?: number;
    noi?: number;
    debtService?: number;
    cashFlowBeforeTax?: number;
    endingBalanceFirst?: number;
    endingBalanceSecond?: number;
    propertyValue?: number;
  }>;
}

export function mapPropertyDataToCashflowRequest(formData: PropertyData): CashflowRequest {
  const getValue = (value: number | ''): number | undefined => {
    return typeof value === 'number' ? value : undefined;
  };

  const getPercent = (value: number | ''): number | undefined => {
    const num = getValue(value);
    return num !== undefined ? num / 100 : undefined;
  };

  return {
    address: formData.address || undefined,
    city: formData.city || undefined,
    state: formData.state || undefined,
    zip: formData.zipCode || undefined,
    fmv: getValue(formData.fairMarketValue),
    offerPrice: getValue(formData.offerPrice),
    annualAppreciation: getPercent(formData.annualAppreciationRate),
    grossRentsAnnual: getValue(formData.grossRents),
    numberOfUnits: typeof formData.numberOfUnits === 'number' ? formData.numberOfUnits : undefined,
    parkingAnnual: 0,
    storageAnnual: 0,
    laundryVendingAnnual: 0,
    otherIncomeAnnual: 0,
    vacancyRate: getPercent(formData.vacancyRate),
    managementRate: getPercent(formData.managementRate),
    repairsRate: getPercent(formData.repairsExpensePercent),
    propertyTaxes: getValue(formData.propertyTaxes),
    insurance: getValue(formData.insurance),
    electricity: getValue(formData.electricity),
    gas: 0,
    waterSewer: getValue(formData.waterSewer),
    cable: 0,
    caretaking: 0,
    advertising: getValue(formData.advertising),
    associationFees: 0,
    pest: getValue(formData.pestControl),
    security: getValue(formData.security),
    trash: 0,
    misc: getValue(formData.misc),
    commonAreaMaintenance: 0,
    capitalImprovements: 0,
    accounting: 0,
    legal: getValue(formData.legal),
    badDebts: 0,
    evictions: getValue(formData.evictions),
    otherExpenses: 0,
    firstPrincipal: getValue(formData.firstMtgPrincipleBorrowed),
    firstRateAnnual: getPercent(formData.firstMtgInterestRate),
    firstAmortYears: typeof formData.firstMtgAmortizationPeriod === 'number' 
      ? formData.firstMtgAmortizationPeriod : undefined,
    firstInterestOnlyYears: 0,
    secondPrincipal: 0,
    secondRateAnnual: 0,
    secondAmortYears: 0,
    otherMonthlyFinancingCosts: 0,
    repairs: getValue(formData.repairs),
    repairsContingency: 0,
    lenderFee: getValue(formData.lendersFee),
    brokerFee: getValue(formData.brokerFee),
    environmentals: 0,
    inspections: getValue(formData.inspectionsOrEngineerReport),
    appraisals: getValue(formData.appraisals),
    transferTax: getValue(formData.transferTax),
    legalClose: getValue(formData.legal),
    otherClosingCosts: 0,
    holdYears: 10,
    rentGrowth: 0.03,
    expenseGrowth: 0.03,
    exitCostRate: 0.06,
    managementBase: "EGI",
  };
}

/**
 * Convert PropertyData to the new InvestmentReportRequest format
 */
export function mapPropertyDataToReportRequest(formData: PropertyData): InvestmentReportRequest {
  const getValue = (value: number | ''): number | undefined => {
    return typeof value === 'number' ? value : undefined;
  };

  const getPercent = (value: number | ''): number | undefined => {
    const num = getValue(value);
    return num !== undefined ? num / 100 : undefined;
  };

  const offerPrice = getValue(formData.offerPrice);
  const firstPrincipal = getValue(formData.firstMtgPrincipleBorrowed);
  
  // Calculate down payment percent if we have both values
  let downPaymentPercent: number | undefined;
  if (offerPrice && firstPrincipal) {
    downPaymentPercent = (offerPrice - firstPrincipal) / offerPrice;
  } else {
    downPaymentPercent = 0.20; // Default 20%
  }

  // Calculate monthly rent from annual gross rents
  const grossRentsAnnual = getValue(formData.grossRents);
  const actualMonthlyRent = grossRentsAnnual ? grossRentsAnnual / 12 : undefined;

  return {
    apiData: {
      propertyId: formData.zpid || undefined,
      address: formData.address || undefined,
      city: formData.city || undefined,
      state: formData.state || undefined,
      zip: formData.zipCode || undefined,
      listPrice: getValue(formData.fairMarketValue) || getValue(formData.offerPrice),
      beds: typeof formData.bedrooms === 'number' ? formData.bedrooms : undefined,
      baths: typeof formData.bathrooms === 'number' ? formData.bathrooms : undefined,
      sqft: typeof formData.livingArea === 'number' ? formData.livingArea : undefined,
      propertyType: formData.propertyType || undefined,
    },
    userInput: {
      offerPrice: offerPrice,
      downPaymentPercent: downPaymentPercent,
      actualMonthlyRent: actualMonthlyRent,
      actualPropertyTax: getValue(formData.propertyTaxes),
      actualInsurance: getValue(formData.insurance),
      mortgageRate: getPercent(formData.firstMtgInterestRate) || 0.065,
      loanTermYears: typeof formData.firstMtgAmortizationPeriod === 'number' 
        ? formData.firstMtgAmortizationPeriod : 30,
      holdYears: 10,
      expectedAppreciation: getPercent(formData.annualAppreciationRate) || 0.04,
    },
    useMarketRent: false,
    useMarketRate: false,
    includeClosingCosts: true,
  };
}

/**
 * Convert InvestmentReportResponse to legacy CashflowResponse format for backward compatibility
 */
function convertToLegacyCashflowResponse(report: InvestmentReportResponse): CashflowResponse {
  const yearOne = report.analysis.yearOne;
  
  return {
    summary: {
      cashToClose: yearOne.cashToClose,
      totalIncomeY1: yearOne.grossIncome,
      vacancyLossY1: yearOne.vacancyLoss,
      egiY1: yearOne.effectiveGrossIncome,
      totalExpensesY1: yearOne.operatingExpenses,
      noiY1: yearOne.netOperatingIncome,
      annualDebtServiceY1: yearOne.annualDebtService,
      dscrY1: yearOne.dscr,
      capRatePPY1: yearOne.capRate ? yearOne.capRate * 100 : undefined, // Convert to percentage
      grmY1: yearOne.grm,
      monthlyProfitY1: yearOne.monthlyCashflow,
      cashOnCashY1: yearOne.cashOnCashReturn ? yearOne.cashOnCashReturn * 100 : undefined, // Convert to percentage
      equityROIY1: yearOne.equityROI ? yearOne.equityROI * 100 : undefined,
      appreciationROIY1: yearOne.appreciationROI ? yearOne.appreciationROI * 100 : undefined,
      totalROIY1: yearOne.totalROI ? yearOne.totalROI * 100 : undefined,
      irr: report.analysis.irr ? report.analysis.irr * 100 : undefined, // Convert to percentage
      equityMultiple: yearOne.equityMultiple,
      saleProceedsNet: report.analysis.exit?.netProceeds,
    },
    projection: report.analysis.projection.map(p => ({
      year: p.year,
      totalIncome: p.totalIncome,
      vacancyLoss: p.vacancyLoss,
      egi: p.totalIncome && p.vacancyLoss ? p.totalIncome - p.vacancyLoss : undefined,
      management: p.management,
      repairsRateBased: p.repairsRateBased,
      totalExpenses: p.operatingExpenses,
      noi: p.noi,
      debtService: p.debtService,
      cashFlowBeforeTax: p.cashflow,
      endingBalanceFirst: p.endingBalanceFirst,
      endingBalanceSecond: p.endingBalanceSecond,
      propertyValue: p.propertyValue,
    })),
  };
}

export async function analyzeCashflow(request: CashflowRequest): Promise<CashflowResponse> {
  try {
    // Convert legacy CashflowRequest to new InvestmentReportRequest format
    const reportRequest: InvestmentReportRequest = {
      apiData: {
        address: request.address,
        city: request.city,
        state: request.state,
        zip: request.zip,
        listPrice: request.fmv || request.offerPrice,
      },
      userInput: {
        offerPrice: request.offerPrice,
        downPaymentPercent: request.firstPrincipal && request.offerPrice 
          ? (request.offerPrice - request.firstPrincipal) / request.offerPrice 
          : 0.20,
        actualMonthlyRent: request.grossRentsAnnual ? request.grossRentsAnnual / 12 : undefined,
        actualPropertyTax: request.propertyTaxes,
        actualInsurance: request.insurance,
        mortgageRate: request.firstRateAnnual || 0.065,
        loanTermYears: request.firstAmortYears || 30,
        holdYears: request.holdYears || 10,
        expectedAppreciation: request.annualAppreciation || 0.04,
      },
    };

    const response = await fetch('http://localhost:8081/api/report/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(reportRequest),
    });

    if (!response.ok) {
      if (response.status === 0 || response.status === 503 || response.status === 502) {
        throw new Error('BACKEND_NOT_RUNNING');
      }
      const errorText = await response.text();
      throw new Error(`Failed to analyze cashflow: ${response.status} ${response.statusText}. ${errorText}`);
    }

    const result: InvestmentReportResponse = await response.json();
    
    // Convert to legacy format for backward compatibility
    return convertToLegacyCashflowResponse(result);
  } catch (error: any) {
    console.error('Error calling cashflow API:', error);
    if (error.message === 'BACKEND_NOT_RUNNING' || error.message?.includes('Failed to fetch') || error.name === 'TypeError') {
      throw new Error('Backend server is not running. Please start the backend server on port 8081.');
    }
    throw error;
  }
}

/**
 * New function to get full investment report with data quality info
 */
export async function generateInvestmentReport(formData: PropertyData): Promise<InvestmentReportResponse> {
  const request = mapPropertyDataToReportRequest(formData);
  
  const response = await fetch('http://localhost:8081/api/report/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    if (response.status === 0 || response.status === 503 || response.status === 502) {
      throw new Error('BACKEND_NOT_RUNNING');
    }
    const errorText = await response.text();
    throw new Error(`Failed to generate report: ${response.status} ${response.statusText}. ${errorText}`);
  }

  return response.json();
}

