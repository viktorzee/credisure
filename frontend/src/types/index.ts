export interface User {
  id: number;
  email: string;
  full_name: string;
  phone_number?: string;
  role: string;
  is_active: boolean;
  kyc_status: string;
  created_at: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}

export interface AssessmentResult {
  id?: number;
  credit_score: number;
  rating: string;
  risk_level: string;
  funding_readiness: string;
  debt_to_income_ratio: number;
  savings_rate: number;
  created_at?: string;
}

export interface AssessmentInput {
  monthly_income: number;
  monthly_expense: number;
  existing_loans: number;
}

export interface Document {
  id: number;
  original_filename: string;
  file_size: number;
  document_type: string;
  processing_status: string;
  created_at: string;
}
