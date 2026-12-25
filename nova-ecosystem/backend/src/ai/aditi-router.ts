export type SupportCategory = 'tax' | 'transaction' | 'security' | 'savings' | 'budget' | 'gig' | 'general';
export type SupportPriority = 'normal' | 'high' | 'urgent';

export interface SupportTicket {
  id: string;
  user: string;
  email: string;
  subject: string;
  message: string;
  category: SupportCategory;
  priority: SupportPriority;
  status: 'open' | 'pending' | 'resolved';
  created: string;
  draft?: string;
}

export interface RoutingContext {
  id?: string;
  user?: string;
  email?: string;
  subject?: string;
}

export interface Classification {
  intent: SupportCategory;
  category: SupportCategory;
  priority: SupportPriority;
  confidence: number;
}

const rules: Array<{ intent: SupportCategory; pattern: RegExp; priority: SupportPriority }> = [
  { intent: 'tax', pattern: /\b(tax|deduct|deduction|80c|80d|regime|itr)\b/i, priority: 'high' },
  { intent: 'transaction', pattern: /\b(transaction|upi|payment|debit|credit|missing|refund|bank)\b/i, priority: 'urgent' },
  { intent: 'security', pattern: /\b(login|password|biometric|device|breach|unauthorized|hack|otp)\b/i, priority: 'urgent' },
  { intent: 'savings', pattern: /\b(savings|goal|micro.save|invest|emergency fund)\b/i, priority: 'normal' },
  { intent: 'budget', pattern: /\b(budget|expense|spending|split|bill|rent)\b/i, priority: 'normal' },
  { intent: 'gig', pattern: /\b(gig|freelance|student|income|invoice)\b/i, priority: 'normal' },
];

/** Deterministic starter router. Replace the classifier with a versioned model later. */
export function classifySupportQuery(query = ''): Classification {
  const match = rules.find((rule) => rule.pattern.test(query));
  if (match) return { intent: match.intent, category: match.intent, priority: match.priority, confidence: 0.9 };
  return { intent: 'general', category: 'general', priority: 'normal', confidence: 0.45 };
}

/** Remove common credential and card patterns before a message enters a draft. */
export function redactSensitiveContent(query = ''): string {
  return query
    .replace(/\b(?:password|passcode)\b\s*(?::|=|-|\bis\b|\bwas\b)\s*\S+/gi, '[redacted credential]')
    .replace(/\b(?:password|passcode)\b\s+\S+/gi, '[redacted credential]')
    .replace(/\b(?:otp|pin)\b\s*[:=-]?\s*\S+/gi, '[redacted credential]')
    .replace(/\b\d{12,19}\b/g, '[redacted card]')
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[redacted email]');
}

export function draftAditiResponse(ticket: Pick<SupportTicket, 'category' | 'user' | 'message' | 'subject'>): string {
  const name = ticket.user ? ticket.user.split(' ')[0] : 'there';
  const drafts: Record<SupportCategory, string> = {
    tax: `Hi ${name}, thanks for reaching out. Your tax estimate is informational, not filing advice. I can help you review the deductions already entered and identify documents to verify. For a definitive filing position, please consult a qualified tax professional.`,
    transaction: `Hi ${name}, I’m sorry the transaction is missing. Please do not share passwords, OTPs, or full card details. I have flagged this for transaction tracing and will ask the owner to verify the reference and timestamp before any correction is made.`,
    security: `Hi ${name}, please secure your account first: sign out of unknown devices and reset your password. Never share an OTP. This message has been escalated for a security review because account-access issues need owner verification.`,
    savings: `Hi ${name}, I can help reconcile your savings goal. Please confirm the contribution date and amount. I will keep the goal update separate from your transaction history until the owner approves the correction.`,
    budget: `Hi ${name}, I can help review your budget and expense split. Please confirm the category and whether the expense should be shared. I will prepare a clear breakdown for your approval.`,
    gig: `Hi ${name}, I can help organise your gig income and invoices. Please share the invoice date and amount through the secure support form; do not send bank credentials or OTPs.`,
    general: `Hi ${name}, thanks for contacting NOVA support. I have routed your request to the owner for review. Aditi has prepared a draft response, and nothing will be sent until the owner approves it.`,
  };
  return drafts[ticket.category] || drafts.general;
}

/**
 * Routing is deliberately fail-closed: drafts never auto-send and urgent categories
 * enter a priority queue. The owner approval endpoint must write an audit event.
 */
export function routeSupportQuery(query: string, context: RoutingContext = {}) {
  const classification = classifySupportQuery(query);
  const safeQuery = redactSensitiveContent(query);
  const ticket: SupportTicket = {
    id: context.id || `T-${Math.floor(1000 + Math.random() * 9000)}`,
    user: context.user || 'Nova user',
    email: context.email || 'user@example.com',
    subject: context.subject || `${classification.intent[0].toUpperCase()}${classification.intent.slice(1)} support request`,
    message: safeQuery,
    category: classification.category,
    priority: classification.priority,
    status: 'open',
    created: new Date().toISOString(),
  };
  return {
    ticket,
    draft: draftAditiResponse(ticket),
    routing: {
      ...classification,
      queue: classification.priority === 'urgent' ? 'priority-security-or-transactions' : 'standard-support',
      requiresOwnerApproval: true as const,
      autoSend: false as const,
    },
  };
}

export function canSendDraft(
  draft: { status: 'pending' | 'approved' | 'rejected'; approvedBy?: string },
  ownerId: string,
): boolean {
  return draft.status === 'approved' && draft.approvedBy === ownerId;
}
