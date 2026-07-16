// Shared types for QuoteFlow

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  company?: string;
  createdAt: string;
}

export interface QuoteLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Quote {
  id: number;
  customerId: number;
  serviceType: string;
  lineItems: QuoteLineItem[];
  laborHours: number;
  laborRate: number;
  materialsCost: number;
  notes: string;
  status: "draft" | "sent" | "accepted" | "declined";
  createdAt: string;
  sentAt?: string;
  respondedAt?: string;
}

export interface FollowUp {
  id: number;
  quoteId: number;
  type: "email" | "sms";
  sentAt: string;
  respondedAt?: string;
  response?: string;
}

export interface DashboardStats {
  totalQuotes: number;
  sentQuotes: number;
  acceptedQuotes: number;
  responseRate: number;
  quotesThisWeek: number;
}

export interface User {
  id: number;
  email: string;
  businessName: string;
  phone: string;
  logo?: string;
  onboardingComplete: boolean;
  emailFollowups: boolean;
  smsFollowups: boolean;
  createdAt: string;
}

export interface Session {
  id: string;
  userId: number;
  expiresAt: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  businessName: string;
  phone: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface OnboardingInput {
  businessName?: string;
  logo?: string;
  emailFollowups?: boolean;
  smsFollowups?: boolean;
}
