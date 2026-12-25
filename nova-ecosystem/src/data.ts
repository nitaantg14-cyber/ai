import type { DemoState } from './types';

const iso = (daysAgo = 0, hours = 0) => new Date(Date.now() - daysAgo * 86400000 - hours * 3600000).toISOString();
const date = (daysAgo = 0) => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);

export function createInitialState(): DemoState {
  return {
    balance: 84250,
    user: {
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      journey: 'salary',
      voiceId: 'nova-f1',
      theme: 'dark',
      amountPrivate: false,
      biometricEnabled: false,
      notifications: true,
    },
    transactions: [
      { id: 'tx-1', type: 'income', amount: 85000, category: 'Salary', description: 'Monthly salary', date: date(0), account: 'Nova Bank · 24 Dec' },
      { id: 'tx-2', type: 'expense', amount: 18500, category: 'Housing', description: 'Apartment rent', date: date(2), account: 'Nova Bank' },
      { id: 'tx-3', type: 'expense', amount: 6200, category: 'Food', description: 'Groceries & essentials', date: date(3), account: 'Nova Bank' },
      { id: 'tx-4', type: 'expense', amount: 2400, category: 'Transport', description: 'Metro & fuel', date: date(4), account: 'Wallet' },
      { id: 'tx-5', type: 'savings', amount: 4500, category: 'Savings', description: 'Emergency fund contribution', date: date(5), account: 'Nova Bank' },
      { id: 'tx-6', type: 'income', amount: 12500, category: 'Bonus', description: 'Project bonus', date: date(6), account: 'Nova Bank' },
      { id: 'tx-7', type: 'expense', amount: 3200, category: 'Lifestyle', description: 'Dinner & entertainment', date: date(8), account: 'Card' },
      { id: 'tx-8', type: 'expense', amount: 1800, category: 'Shopping', description: 'Everyday subscriptions', date: date(10), account: 'Card' },
      { id: 'tx-9', type: 'expense', amount: 900, category: 'Travel', description: 'Weekend travel', date: date(12), account: 'Wallet' },
    ],
    goals: [
      { id: 'goal-1', name: 'Emergency fund', target: 100000, saved: 62500, targetDate: date(-180), color: '#22d3ee' },
      { id: 'goal-2', name: 'Goa getaway', target: 45000, saved: 18000, targetDate: date(-100), color: '#a78bfa' },
      { id: 'goal-3', name: 'New laptop', target: 75000, saved: 30000, targetDate: date(-240), color: '#fbbf24' },
    ],
    tickets: [
      {
        id: 'T-1042', user: 'Riya Singh', email: 'riya@example.com', subject: 'Tax deduction clarification',
        message: 'I want to claim the rent and insurance deductions together in my tax estimate.',
        category: 'tax', priority: 'high', status: 'open', created: iso(0, 2),
        draft: { id: 'draft-1042', body: 'Hi Riya, thanks for reaching out. Your tax estimate is informational, not filing advice. I can help review the deductions already entered and identify documents to verify. For a definitive filing position, please consult a qualified tax professional.', modelVersion: 'aditi-deterministic-v1', status: 'pending', createdAt: iso(0, 1) },
      },
      {
        id: 'T-1041', user: 'Aarav Sharma', email: 'aarav@example.com', subject: 'Missing UPI transaction',
        message: 'My UPI payment was debited but the transaction is missing from my history.',
        category: 'transaction', priority: 'urgent', status: 'open', created: iso(0, 5),
        draft: { id: 'draft-1041', body: 'Hi Aarav, I’m sorry the transaction is missing. Please do not share passwords, OTPs, or full card details. I have flagged this for transaction tracing and will ask the owner to verify the reference and timestamp before any correction is made.', modelVersion: 'aditi-deterministic-v1', status: 'pending', createdAt: iso(0, 4) },
      },
      {
        id: 'T-1040', user: 'Meera Das', email: 'meera@example.com', subject: 'Savings goal not updating',
        message: 'My savings goal is not updating after my monthly contribution.',
        category: 'savings', priority: 'normal', status: 'open', created: iso(1, 3),
        draft: { id: 'draft-1040', body: 'Hi Meera, I can help reconcile your savings goal. Please confirm the contribution date and amount. I will keep the goal update separate from your transaction history until the owner approves the correction.', modelVersion: 'aditi-deterministic-v1', status: 'pending', createdAt: iso(1, 2) },
      },
      {
        id: 'T-1039', user: 'Rohan Rao', email: 'rohan@example.com', subject: 'Login alert not received',
        message: 'I received a login alert from a new device but I do not remember signing in.',
        category: 'security', priority: 'urgent', status: 'open', created: iso(1, 8),
        draft: { id: 'draft-1039', body: 'Hi Rohan, please secure your account first: sign out of unknown devices and reset your password. Never share an OTP. This message has been escalated for a security review because account-access issues need owner verification.', modelVersion: 'aditi-deterministic-v1', status: 'pending', createdAt: iso(1, 7) },
      },
    ],
    chat: [
      { id: 'chat-1', sender: 'nova', body: 'Hi Aarav, I’m Nova. Ask me about your spending, savings goals, or how to get a human review.', created: iso(0, 1) },
    ],
    ownerUsers: [
      { id: 'usr-1', name: 'Aarav Sharma', email: 'aarav@example.com', journey: 'salary', status: 'active', lastActive: iso(0, 1) },
      { id: 'usr-2', name: 'Riya Singh', email: 'riya@example.com', journey: 'flexible', status: 'active', lastActive: iso(0, 3) },
      { id: 'usr-3', name: 'Meera Das', email: 'meera@example.com', journey: 'flexible', status: 'active', lastActive: iso(1, 2) },
      { id: 'usr-4', name: 'Rohan Rao', email: 'rohan@example.com', journey: 'salary', status: 'active', lastActive: iso(2, 4) },
      { id: 'usr-5', name: 'Kabir Menon', email: 'kabir@example.com', journey: 'flexible', status: 'suspended', lastActive: iso(4, 2) },
    ],
    ownerExpenses: [
      { id: 'owner-exp-1', category: 'Cloud infrastructure', amount: 12400, date: date(1), notes: 'API and database hosting' },
      { id: 'owner-exp-2', category: 'Design tools', amount: 2200, date: date(4), notes: 'Monthly design subscriptions' },
      { id: 'owner-exp-3', category: 'Owner travel', amount: 4800, date: date(8), notes: 'Customer workshop' },
    ],
    alerts: [
      { id: 'alert-1', severity: 'critical', title: 'Unusual sign-in attempt', body: 'A login event needs owner review. No user credentials are stored in this demo.', created: iso(0, 6) },
      { id: 'alert-2', severity: 'warning', title: 'Support queue is busy', body: 'Two urgent tickets are waiting for owner approval.', created: iso(0, 8) },
      { id: 'alert-3', severity: 'info', title: 'Weekly backup completed', body: 'Demo backup job finished successfully. Production restore tests are still required.', created: iso(1, 2), acknowledged: true },
    ],
    apiKeys: [
      { id: 'key-1', name: 'Production API', prefix: 'nv_live_7f3a', scopes: ['read:transactions', 'write:support'], status: 'active', created: iso(20), lastUsed: iso(0, 4) },
      { id: 'key-2', name: 'Staging worker', prefix: 'nv_test_91bc', scopes: ['write:support'], status: 'active', created: iso(12), lastUsed: iso(2) },
    ],
    audit: [
      { id: 'audit-1', actor: 'Aditi owner', action: 'Draft regenerated', entity: 'T-1042', created: iso(0, 1) },
      { id: 'audit-2', actor: 'Aditi owner', action: 'Alert acknowledged', entity: 'alert-3', created: iso(1, 2) },
    ],
  };
}
