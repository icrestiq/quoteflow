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
