export type Journey = 'salary' | 'flexible';
export type Theme = 'dark' | 'light';
export type TransactionType = 'income' | 'expense' | 'savings' | 'transfer';
export type SupportCategory = 'tax' | 'transaction' | 'security' | 'savings' | 'budget' | 'gig' | 'general';
export type SupportPriority = 'normal' | 'high' | 'urgent';
export type TicketStatus = 'open' | 'pending' | 'resolved';
export type DraftStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  name: string;
  email: string;
  journey: Journey;
  voiceId: string;
  theme: Theme;
  amountPrivate: boolean;
  biometricEnabled: boolean;
  notifications: boolean;
}

export interface ExpenseSplit {
  id: string;
  participant: string;
  email?: string;
  amount: number;
  status: 'pending' | 'paid' | 'settled';
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string;
  account: string;
  splits?: ExpenseSplit[];
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  saved: number;
  targetDate: string;
  color: string;
}

export interface Draft {
  id: string;
  body: string;
  modelVersion: string;
  status: DraftStatus;
  createdAt: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedAt?: string;
}

export interface Ticket {
  id: string;
  user: string;
  email: string;
  subject: string;
  message: string;
  category: SupportCategory;
  priority: SupportPriority;
  status: TicketStatus;
  created: string;
  draft: Draft;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'nova' | 'aditi';
  body: string;
  created: string;
}

export interface OwnerUser {
  id: string;
  name: string;
  email: string;
  journey: Journey;
  status: 'active' | 'suspended' | 'banned';
  lastActive: string;
}

export interface OwnerExpense {
  id: string;
  category: string;
  amount: number;
  date: string;
  notes: string;
}

export interface AdminAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  body: string;
  created: string;
  acknowledged?: boolean;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  status: 'active' | 'revoked';
  created: string;
  lastUsed?: string;
}

export interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  entity: string;
  created: string;
}

export interface DemoState {
  balance: number;
  user: UserProfile;
  transactions: Transaction[];
  goals: Goal[];
  tickets: Ticket[];
  chat: ChatMessage[];
  ownerUsers: OwnerUser[];
  ownerExpenses: OwnerExpense[];
  alerts: AdminAlert[];
  apiKeys: ApiKey[];
  audit: AuditEvent[];
}

export type View =
  | 'overview'
  | 'transactions'
  | 'goals'
  | 'support'
  | 'settings'
  | 'owner-support'
  | 'owner-command'
  | 'owner-finance';

export type ModalState =
  | { type: 'transaction' }
  | { type: 'goal' }
  | { type: 'contribution'; goal: Goal }
  | { type: 'split'; transaction: Transaction }
  | { type: 'owner-expense' }
  | { type: 'reset' }
  | null;
