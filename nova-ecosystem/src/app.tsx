import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft, ArrowLeftRight, Bell, ChevronRight, LayoutDashboard, Lock, Menu,
  MessageCircle, Settings, ShieldCheck, Sparkles, Target, Wallet, X,
} from 'lucide-react';
import type { DemoState, Goal, ModalState, Transaction, TransactionType, UserProfile, View } from './types';
import { createInitialState } from './data';
import { canSendDraft, draftAditiResponse, routeSupportQuery } from './lib/aditi-router';
import { makeId } from './lib/format';
import NovaGreeting from './components/nova-greeting';
import { CommandPalette } from './components/command-palette';
import { AdminSupportHub, GlobalCommand, OwnerFinance, type AdminViewProps } from './components/admin-views';
import { GoalsView, NovaDashboard, SettingsView, SupportView, TransactionsView, type NovaViewProps } from './components/nova-views';
import { ContributionForm, GoalForm, OwnerExpenseForm, SplitForm, TransactionForm } from './components/modals';
import { Avatar, DemoNotice, Logo, Modal, Toast } from './components/ui';

const STORAGE_KEY = 'nova-aditi-demo-v1';
const CHANNEL_NAME = 'nova-aditi-demo-sync';
const OWNER_ID = 'aditi-owner-demo';
const quotes = [
  'Small steps today. A clearer tomorrow.',
  'Your money, with a little more intention.',
  'Peace of mind begins with one clear plan.',
  'Save for the life you want to live.',
];

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed.user && Array.isArray(parsed.transactions) && Array.isArray(parsed.tickets)) return parsed;
    }
  } catch { /* A corrupt demo cache should never block the app. */ }
  return createInitialState();
}

function novaReply(body: string) {
  if (/tax|deduction|80c|80d/i.test(body)) return 'Your tax estimate is informational, not filing advice. I can help you review the deductions you already entered and identify documents to verify.';
  if (/missing|transaction|upi|payment|refund/i.test(body)) return 'I’m sorry that transaction is missing. Please don’t share passwords, OTPs, or full card details. I can create a ticket for owner-verified transaction tracing.';
  if (/saving|goal|invest|emergency/i.test(body)) return 'A simple next step is to choose one goal and make a small, regular contribution. I can help you plan around your income journey.';
  if (/budget|spend|expense|rent/i.test(body)) return 'Let’s look at your spending mix first. I can help you set a category budget and prepare an expense split if needed.';
  if (/login|password|security|device|otp/i.test(body)) return 'Please secure your account first: sign out of unknown devices and never share an OTP. I can route this to a priority security review.';
  return 'I can help with spending, savings, budgets, tax estimates, or support. Tell me what you would like to understand, or create a ticket for human review.';
}

const pageTitles: Record<View, string> = {
  overview: 'Personal finance', transactions: 'Transactions', goals: 'Savings goals', support: 'Nova support', settings: 'Settings',
  'owner-support': 'Owner control center', 'owner-command': 'Global command', 'owner-finance': 'Personal finance',
};

export default function App() {
  const [state, setState] = useState<DemoState>(loadState);
  const stateRef = useRef(state);
  const [view, setView] = useState<View>('overview');
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(() => sessionStorage.getItem('nova-intro-seen') !== 'true');
  const [quote] = useState(() => quotes[Math.floor(Math.random() * quotes.length)]);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const clientId = useRef(`tab-${Math.random().toString(36).slice(2)}`);

  const notify = useCallback((message: string) => setToast({ message, id: Date.now() }), []);
  const closeToast = useCallback(() => setToast(null), []);
  const closeModal = useCallback(() => setModal(null), []);

  const commit = useCallback((updater: DemoState | ((previous: DemoState) => DemoState)) => {
    const next = typeof updater === 'function' ? updater(stateRef.current) : updater;
    stateRef.current = next;
    setState(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* Storage can be unavailable in private browsing. */ }
    channelRef.current?.postMessage({ source: clientId.current, state: next });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<{ source?: string; state?: DemoState }>) => {
      if (event.data.source === clientId.current || !event.data.state?.user) return;
      stateRef.current = event.data.state;
      setState(event.data.state);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(event.data.state)); } catch { /* no-op */ }
    };
    return () => { channel.close(); channelRef.current = null; };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = state.user.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.user.theme === 'dark' ? '#080b16' : '#f5f6fb');
  }, [state.user.theme]);

  const skipIntro = useCallback(() => {
    sessionStorage.setItem('nova-intro-seen', 'true');
    setShowIntro(false);
  }, []);

  useEffect(() => {
    if (!showIntro) return;
    const timer = window.setTimeout(skipIntro, 6500);
    return () => window.clearTimeout(timer);
  }, [showIntro, skipIntro]);

  const navigate = useCallback((nextView: View) => {
    setView(nextView);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updateUser = useCallback((patch: Partial<UserProfile>) => {
    commit((previous) => ({ ...previous, user: { ...previous.user, ...patch } }));
  }, [commit]);

  const addTransaction = (input: { type: TransactionType; amount: number; category: string; description: string; date: string; account: string }) => {
    const transaction: Transaction = { id: makeId('tx'), ...input };
    commit((previous) => ({
      ...previous,
      transactions: [transaction, ...previous.transactions],
      balance: previous.balance + (input.type === 'income' ? input.amount : input.type === 'transfer' ? 0 : -input.amount),
    }));
    setModal(null);
    notify('Transaction added to the local demo ledger.');
  };

  const addGoal = (input: { name: string; target: number; targetDate: string }) => {
    const colors = ['#22d3ee', '#a78bfa', '#fbbf24', '#fb7185'];
    const goal: Goal = { id: makeId('goal'), ...input, saved: 0, color: colors[state.goals.length % colors.length] };
    commit((previous) => ({ ...previous, goals: [...previous.goals, goal] }));
    setModal(null);
    notify(`“${goal.name}” is ready for your first contribution.`);
  };

  const contributeGoal = (goal: Goal, amount: number) => {
    const transaction: Transaction = { id: makeId('tx'), type: 'savings', amount, category: 'Savings', description: `Contribution to ${goal.name}`, date: new Date().toISOString().slice(0, 10), account: 'Nova Bank' };
    commit((previous) => ({
      ...previous,
      goals: previous.goals.map((item) => item.id === goal.id ? { ...item, saved: Math.min(item.target, item.saved + amount) } : item),
      transactions: [transaction, ...previous.transactions],
      balance: previous.balance - amount,
    }));
    setModal(null);
    notify(`Contribution added to ${goal.name}.`);
  };

  const splitTransaction = (transaction: Transaction, input: { participant: string; email: string; amount: number }) => {
    commit((previous) => ({ ...previous, transactions: previous.transactions.map((item) => item.id === transaction.id ? { ...item, splits: [...(item.splits || []), { id: makeId('split'), participant: input.participant, email: input.email || undefined, amount: input.amount, status: 'pending' }] } : item) }));
    setModal(null);
    notify(`Expense split created for ${input.participant}.`);
  };

  const addOwnerExpense = (input: { category: string; amount: number; date: string; notes: string }) => {
    commit((previous) => ({ ...previous, ownerExpenses: [{ id: makeId('owner-exp'), ...input }, ...previous.ownerExpenses], audit: [{ id: makeId('audit'), actor: 'Aditi owner', action: 'Private expense added', entity: input.category, created: new Date().toISOString() }, ...previous.audit] }));
    setModal(null);
    notify('Private owner expense added to the isolated ledger.');
  };

  const sendChat = useCallback((body: string, createTicket = false) => {
    const cleanBody = body.trim();
    if (!cleanBody) return;
    commit((previous) => {
      const userMessage = { id: makeId('chat'), sender: 'user' as const, body: cleanBody, created: new Date().toISOString() };
      let tickets = previous.tickets;
      let reply = novaReply(cleanBody);
      if (createTicket) {
        const routed = routeSupportQuery(cleanBody, { user: previous.user.name, email: previous.user.email });
        const ticket = routed.ticket as DemoState['tickets'][number];
        tickets = [ticket, ...previous.tickets];
        reply = `I’ve created ${ticket.id} and routed it to Aditi for ${routed.ticket.category} review. Nothing will be sent until the owner approves the draft.`;
      }
      const novaMessage = { id: makeId('chat'), sender: 'nova' as const, body: reply, created: new Date().toISOString() };
      return { ...previous, chat: [...previous.chat, userMessage, novaMessage], tickets };
    });
  }, [commit]);

  const createTicket = useCallback((body: string) => sendChat(body, true), [sendChat]);

  const approveTicket = (ticketId: string, action: 'approve' | 'reject' | 'regenerate') => {
    commit((previous) => {
      const ticket = previous.tickets.find((item) => item.id === ticketId);
      if (!ticket) return previous;
      const now = new Date().toISOString();
      let draft = ticket.draft;
      if (action === 'regenerate') {
        draft = { ...ticket.draft, id: makeId('draft'), body: draftAditiResponse({ ...ticket, user: ticket.user }), modelVersion: 'aditi-deterministic-v1', status: 'pending', createdAt: now, approvedBy: undefined, approvedAt: undefined, rejectedAt: undefined };
      } else if (action === 'approve') {
        const candidate = { ...ticket.draft, status: 'approved' as const, approvedBy: OWNER_ID, approvedAt: now };
        if (!canSendDraft(candidate, OWNER_ID)) return previous;
        draft = candidate;
      } else {
        draft = { ...ticket.draft, status: 'rejected' as const, rejectedAt: now, approvedBy: undefined, approvedAt: undefined };
      }
      const actionLabel = action === 'approve' ? 'Draft approved for simulated delivery' : action === 'reject' ? 'Draft rejected' : 'Draft regenerated';
      return {
        ...previous,
        tickets: previous.tickets.map((item) => item.id === ticketId ? { ...item, draft, status: action === 'approve' ? 'pending' : action === 'reject' ? 'open' : item.status } : item),
        audit: [{ id: makeId('audit'), actor: 'Aditi owner', action: actionLabel, entity: ticketId, created: now }, ...previous.audit],
      };
    });
    notify(action === 'approve' ? 'Draft approved · simulated delivery only.' : action === 'reject' ? 'Draft rejected and recorded in the audit trail.' : 'A fresh Aditi draft is ready for review.');
  };

  const updateOwnerUser = (userId: string, status: 'active' | 'suspended' | 'banned') => {
    commit((previous) => ({ ...previous, ownerUsers: previous.ownerUsers.map((user) => user.id === userId ? { ...user, status } : user), audit: [{ id: makeId('audit'), actor: 'Aditi owner', action: `User ${status}`, entity: userId, created: new Date().toISOString() }, ...previous.audit] }));
    notify(`Demo user ${status}. Production requires a verified owner session.`);
  };

  const createApiKey = () => {
    const prefix = `nv_demo_${Math.random().toString(36).slice(2, 6)}`;
    commit((previous) => ({ ...previous, apiKeys: [{ id: makeId('key'), name: `Demo key ${previous.apiKeys.length + 1}`, prefix, scopes: ['read:transactions'], status: 'active', created: new Date().toISOString() }, ...previous.apiKeys], audit: [{ id: makeId('audit'), actor: 'Aditi owner', action: 'Demo API key created', entity: prefix, created: new Date().toISOString() }, ...previous.audit] }));
    notify('Demo key placeholder created · no raw secret was stored.');
  };

  const revokeApiKey = (keyId: string) => {
    commit((previous) => ({ ...previous, apiKeys: previous.apiKeys.map((key) => key.id === keyId ? { ...key, status: 'revoked' as const } : key), audit: [{ id: makeId('audit'), actor: 'Aditi owner', action: 'API key revoked', entity: keyId, created: new Date().toISOString() }, ...previous.audit] }));
    notify('Demo API key revoked.');
  };

  const acknowledgeAlert = (alertId: string) => {
    commit((previous) => ({ ...previous, alerts: previous.alerts.map((alert) => alert.id === alertId ? { ...alert, acknowledged: true } : alert), audit: [{ id: makeId('audit'), actor: 'Aditi owner', action: 'Alert acknowledged', entity: alertId, created: new Date().toISOString() }, ...previous.audit] }));
    notify('Alert acknowledged in the demo.');
  };

  const resetDemo = () => {
    commit(createInitialState());
    setModal(null);
    navigate('overview');
    notify('Local demo restored to its original fictional data.');
  };

  const ownerMode = view.startsWith('owner-');
  const novaProps: NovaViewProps = { state, navigate, openTransaction: () => setModal({ type: 'transaction' }), openGoal: () => setModal({ type: 'goal' }), openContribution: (goal) => setModal({ type: 'contribution', goal }), openSplit: (transaction) => setModal({ type: 'split', transaction }), updateUser, sendChat, createTicket, onReset: () => setModal({ type: 'reset' }), onOwner: () => navigate('owner-support'), notify };
  const adminProps: AdminViewProps = { state, navigate, approveTicket, updateOwnerUser, createApiKey, revokeApiKey, acknowledgeAlert, openOwnerExpense: () => setModal({ type: 'owner-expense' }), notify };

  const renderView = () => {
    switch (view) {
      case 'transactions': return <TransactionsView {...novaProps} />;
      case 'goals': return <GoalsView {...novaProps} />;
      case 'support': return <SupportView {...novaProps} />;
      case 'settings': return <SettingsView {...novaProps} />;
      case 'owner-support': return <AdminSupportHub {...adminProps} />;
      case 'owner-command': return <GlobalCommand {...adminProps} />;
      case 'owner-finance': return <OwnerFinance {...adminProps} />;
      default: return <NovaDashboard {...novaProps} />;
    }
  };

  const novaNav = [
    { id: 'overview' as View, label: 'Overview', icon: LayoutDashboard },
    { id: 'transactions' as View, label: 'Transactions', icon: ArrowLeftRight },
    { id: 'goals' as View, label: 'Goals & planning', icon: Target },
    { id: 'support' as View, label: 'Nova support', icon: MessageCircle },
    { id: 'settings' as View, label: 'Settings', icon: Settings },
  ];
  const ownerNav = [
    { id: 'owner-support' as View, label: 'Support hub', icon: MessageCircle, count: state.tickets.filter((ticket) => ticket.status !== 'resolved').length },
    { id: 'owner-command' as View, label: 'Global command', icon: ShieldCheck },
    { id: 'owner-finance' as View, label: 'Personal finance', icon: Wallet },
  ];
  const navItems: Array<{ id: View; label: string; icon: typeof LayoutDashboard; count?: number }> = ownerMode ? ownerNav : novaNav;

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="sidebar-scrim" type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={mobileNavOpen ? 'sidebar sidebar-open' : 'sidebar'}>
        <div className="sidebar-brand"><Logo owner={ownerMode} /><button className="mobile-close" type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close menu"><X size={19} /></button></div>
        <button className="workspace-switch" type="button" onClick={() => navigate(ownerMode ? 'overview' : 'owner-support')}><span className="workspace-icon">{ownerMode ? <ShieldCheck size={17} /> : <Sparkles size={17} />}</span><span><small>{ownerMode ? 'OWNER WORKSPACE' : 'PERSONAL WORKSPACE'}</small><strong>{ownerMode ? 'Aditi control center' : 'Aarav’s Nova'}</strong></span><ChevronRight size={15} /></button>
        <nav className="sidebar-nav" aria-label="Main navigation"><span className="nav-label">{ownerMode ? 'CONTROL' : 'MENU'}</span>{navItems.map((item) => { const Icon = item.icon; return <button key={item.id} className={view === item.id ? 'active' : ''} type="button" onClick={() => navigate(item.id)}><Icon size={18} /><span>{item.label}</span>{'count' in item && item.count ? <em>{item.count}</em> : null}</button>; })}</nav>
        <div className="sidebar-bottom"><div className="sidebar-ai-card"><span className="ai-card-icon">{ownerMode ? <ShieldCheck size={19} /> : <Sparkles size={19} />}</span><div><strong>{ownerMode ? 'Aditi is online' : 'Meet your AI copilot'}</strong><p>{ownerMode ? 'Drafts stay private until approved.' : 'Guidance, planning, and support.'}</p></div></div><button className="owner-link" type="button" onClick={() => navigate(ownerMode ? 'overview' : 'owner-support')}>{ownerMode ? <ArrowLeft size={16} /> : <Lock size={16} />}<span>{ownerMode ? 'Back to Nova demo' : 'Owner control center'}</span><ChevronRight size={15} /></button><DemoNotice owner={ownerMode} /></div>
      </aside>
      <main className="main">
        <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" type="button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="mobile-brand"><Logo owner={ownerMode} compact /></div><div className="topbar-title"><span>{ownerMode ? 'ADITI' : 'NOVA'} / {ownerMode ? 'OWNER' : 'PERSONAL'}</span><strong>{pageTitles[view]}</strong></div></div><div className="topbar-actions"><button className="topbar-search" type="button" onClick={() => setCommandOpen(true)} aria-label="Open quick search"><span>Search {ownerMode ? 'tickets' : 'transactions'}</span><kbd>⌘ K</kbd></button><button className="icon-button notification-button" type="button" onClick={() => navigate(ownerMode ? 'owner-command' : 'support')} aria-label="Notifications"><Bell size={19} /><i /></button><button className="topbar-avatar" type="button" onClick={() => navigate(ownerMode ? 'owner-finance' : 'settings')} aria-label="Open profile"><Avatar name={ownerMode ? 'Aditi Owner' : state.user.name} owner={ownerMode} size="small" /></button></div></header>
        <div className="content"><AnimatePresence mode="wait" initial={false}><motion.div key={view} className="page-transition" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: .18, ease: 'easeOut' }}>{renderView()}</motion.div></AnimatePresence></div>
      </main>
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">{navItems.slice(0, 5).map((item) => { const Icon = item.icon; return <button key={item.id} className={view === item.id ? 'active' : ''} type="button" onClick={() => navigate(item.id)}><Icon size={19} /><span>{item.label.split(' ')[0]}</span></button>; })}</nav>
      {showIntro && <NovaGreeting username={state.user.name.split(' ')[0]} quote={quote} onSkip={skipIntro} />}
      {commandOpen && <CommandPalette state={state} ownerMode={ownerMode} onClose={() => setCommandOpen(false)} onNavigate={navigate} />}
      {modal?.type === 'transaction' && <Modal title="Add a transaction" description="Record a fictional demo entry in your local ledger." onClose={closeModal}><TransactionForm onSubmit={addTransaction} onCancel={closeModal} /></Modal>}
      {modal?.type === 'goal' && <Modal title="Create a savings goal" description="Give your next plan a name, target, and date." onClose={closeModal}><GoalForm onSubmit={addGoal} onCancel={closeModal} /></Modal>}
      {modal?.type === 'contribution' && <Modal title="Add a contribution" description="Move a little closer to your goal." onClose={closeModal}><ContributionForm goal={modal.goal} onSubmit={(amount) => contributeGoal(modal.goal, amount)} onCancel={closeModal} /></Modal>}
      {modal?.type === 'split' && <Modal title="Create an expense split" description="Keep shared expenses clear and accountable." onClose={closeModal}><SplitForm transaction={modal.transaction} onSubmit={(input) => splitTransaction(modal.transaction, input)} onCancel={closeModal} /></Modal>}
      {modal?.type === 'owner-expense' && <Modal title="Add private expense" description="This entry belongs only to the owner ledger." onClose={closeModal}><OwnerExpenseForm onSubmit={addOwnerExpense} onCancel={closeModal} /></Modal>}
      {modal?.type === 'reset' && <Modal title="Reset the local demo?" description="This restores the original fictional Nova and Aditi data." onClose={closeModal}><div className="reset-confirm"><div className="reset-warning"><ShieldCheck size={22} /><p>Your browser changes will be replaced. No real financial data has been sent anywhere.</p></div><div className="form-actions"><button className="button button-secondary" type="button" onClick={closeModal}>Keep my data</button><button className="button button-danger" type="button" onClick={resetDemo}>Reset demo</button></div></div></Modal>}
      <AnimatePresence>{toast && <Toast key={toast.id} message={toast.message} onClose={closeToast} />}</AnimatePresence>
    </div>
  );
}
