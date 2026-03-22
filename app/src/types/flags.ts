export const BATCH_FLAG_CATEGORIES = [
  "InvalidIngredient",
  "UnapprovedIngredientUsed", 
  "NonHalalIngredientDetected",
  "FraudulentCertification",
  "CertificationError",
  "UnauthorizedCertifier",
  "FalseInformation",
  "DataMismatch",
  "TamperedData",
  "RegulatoryViolation",
  "ExpiredCertification",
  "NonCompliantProcess",
  "ContaminationRisk",
  "ImproperHandling",
  "UnknownSource",
  "UnderInvestigation",
  "ReportedByAuthority",
  "Other",
] as const;

export type BatchFlagCategoryType = typeof BATCH_FLAG_CATEGORIES[number];

export const FLAG_CATEGORY_LABELS: Record<BatchFlagCategoryType, string> = {
  InvalidIngredient: "Invalid Ingredient",
  UnapprovedIngredientUsed: "Unapproved Ingredient Used",
  NonHalalIngredientDetected: "Non-Halal Ingredient Detected",
  FraudulentCertification: "Fraudulent Certification",
  CertificationError: "Certification Error",
  UnauthorizedCertifier: "Unauthorized Certifier",
  FalseInformation: "False Information",
  DataMismatch: "Data Mismatch",
  TamperedData: "Tampered Data",
  RegulatoryViolation: "Regulatory Violation",
  ExpiredCertification: "Expired Certification",
  NonCompliantProcess: "Non-Compliant Process",
  ContaminationRisk: "Contamination Risk",
  ImproperHandling: "Improper Handling",
  UnknownSource: "Unknown Source",
  UnderInvestigation: "Under Investigation",
  ReportedByAuthority: "Reported By Authority",
  Other: "Other",
};

export const FLAG_CATEGORY_OPTIONS = BATCH_FLAG_CATEGORIES.map((category) => ({
  value: category,
  label: FLAG_CATEGORY_LABELS[category],
}));
