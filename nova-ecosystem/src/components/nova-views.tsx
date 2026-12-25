import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Calendar, Check, ChevronRight,
  Download, FileText, Filter, Headphones, Lock, MoreHorizontal,
  PiggyBank, Plus, Search, Send, Settings, ShieldCheck, Sparkles, Target,
  TrendingUp, UserRound, Volume2, Wallet, X,
} from 'lucide-react';
import type { DemoState, Goal, Transaction, UserProfile, View } from '../types';
import { formatDate, formatINR, timeAgo, cx } from '../lib/format';
import { CashFlowChart, SpendingDonut, Sparkline } from './charts';
import { Avatar, Badge, EmptyState, ProgressBar, SectionHeading } from './ui';
import { Switch } from './ui/switch';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';

export interface NovaViewProps {
  state: DemoState;
  navigate: (view: View) => void;
  openTransaction: () => void;
  openGoal: () => void;
  openContribution: (goal: Goal) => void;
  openSplit: (transaction: Transaction) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  sendChat: (body: string, createTicket?: boolean) => void;
  createTicket: (body: string) => void;
  onReset: () => void;
  onOwner: () => void;
  notify: (message: string) => void;
}

const categoryIcon = (transaction: Transaction) => {
  if (transaction.type === 'income') return <ArrowDownLeft size={18} />;
  if (transaction.type === 'savings') return <PiggyBank size={18} />;
  if (transaction.type === 'transfer') return <ArrowRight size={18} />;
  return <Wallet size={18} />;
};

function TransactionRow({ transaction, privateAmount, onSplit }: { transaction: Transaction; privateAmount: boolean; onSplit?: (transaction: Transaction) => void }) {
  const isIncome = transaction.type === 'income';
  return (
    <div className="transaction-row">
      <span className={cx('transaction-icon', isIncome ? 'transaction-income' : 'transaction-expense')}>{categoryIcon(transaction)}</span>
      <div className="transaction-copy"><strong>{transaction.description}</strong><span>{transaction.category} · {formatDate(transaction.date)}</span>{transaction.splits?.length ? <span className="split-label"><Check size={11} /> {transaction.splits.length} split{transaction.splits.length > 1 ? 's' : ''}</span> : null}</div>
      <div className="transaction-amount"><strong className={isIncome ? 'positive' : ''}>{isIncome ? '+' : transaction.type === 'expense' || transaction.type === 'savings' ? '−' : ''}{formatINR(transaction.amount, { private: privateAmount })}</strong><span>{transaction.account}</span></div>
      {transaction.type === 'expense' && onSplit && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="row-action" type="button" aria-label={`Actions for ${transaction.description}`}><MoreHorizontal size={17} /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => onSplit(transaction)}>Create expense split</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}
    </div>
  );
}

export function NovaDashboard(props: NovaViewProps) {
  const { state, navigate, openTransaction, openContribution } = props;
  const firstName = state.user.name.split(' ')[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const monthlySpent = state.transactions.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0);
  const primaryGoal = state.goals[0];
  return (
    <div className="page-stack">
      <SectionHeading
        eyebrow="YOUR MONEY, IN FOCUS"
        title={<>{greeting}, {firstName} <span className="wave">👋</span></>}
        description="Your salary, spending, and savings plan — beautifully in sync."
        action={<><Button variant="secondary" type="button" onClick={openTransaction}><Plus size={16} /> Add transaction</Button><Button type="button" onClick={() => navigate('goals')}><Target size={16} /> New goal</Button></>}
      />
      <div className="dashboard-grid">
        <section className="card balance-card">
          <div className="card-topline"><span className="card-label"><Wallet size={15} /> Total balance</span><Badge tone="success"><TrendingUp size={12} /> On track</Badge></div>
          <div className="balance-value">{formatINR(state.balance, { private: state.user.amountPrivate })}</div>
          <div className="balance-meta"><span className="positive"><ArrowUpRight size={13} /> 12.8%</span><span>Income this month</span></div>
          <div className="balance-bottom"><div><span>Monthly spending</span><strong>{formatINR(monthlySpent, { private: state.user.amountPrivate })}</strong></div><Sparkline /></div>
        </section>
        <section className="card insight-card">
          <div className="insight-orbit" aria-hidden="true"><span /><span /><Sparkles size={25} /></div>
          <div className="insight-copy"><span className="eyebrow"><Sparkles size={13} /> NOVA · AI ACCOUNTANT</span><h3>A small tax opportunity found.</h3><p>Reviewing your deductions could improve your estimated tax position. I’ve prepared a safe summary for you.</p><button className="text-button" type="button" onClick={() => navigate('support')}>Ask Nova <ArrowRight size={15} /></button></div>
        </section>
        <section className="card cashflow-card">
          <div className="card-heading"><div><h3>Cash flow</h3><p>Income vs expenses</p></div><span className="subtle-label">Interactive · INR</span></div>
          <CashFlowChart transactions={state.transactions} privateAmount={state.user.amountPrivate} />
        </section>
        <section className="card spending-card">
          <div className="card-heading"><div><h3>Spending mix</h3><p>Where your money goes</p></div><button className="icon-button" type="button" onClick={() => navigate('transactions')} aria-label="View transactions"><ChevronRight size={17} /></button></div>
          <SpendingDonut transactions={state.transactions} privateAmount={state.user.amountPrivate} onSelect={() => navigate('transactions')} />
        </section>
        <section className="card recent-card">
          <div className="card-heading"><div><h3>Recent transactions</h3><p>Your latest money activity</p></div><button className="text-button" type="button" onClick={() => navigate('transactions')}>View all <ArrowRight size={14} /></button></div>
          <div className="transaction-list">{state.transactions.slice(0, 4).map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} privateAmount={state.user.amountPrivate} />)}</div>
        </section>
        <div className="dashboard-side-stack">
          {primaryGoal && <section className="card goal-preview"><div className="card-heading"><div><span className="eyebrow"><Target size={13} /> SAVINGS GOAL</span><h3>{primaryGoal.name}</h3></div><button className="icon-button" type="button" onClick={() => openContribution(primaryGoal)} aria-label={`Contribute to ${primaryGoal.name}`}><Plus size={17} /></button></div><div className="goal-preview-value"><strong>{formatINR(primaryGoal.saved, { private: state.user.amountPrivate })}</strong><span>of {formatINR(primaryGoal.target, { compact: true, private: state.user.amountPrivate })}</span></div><ProgressBar value={(primaryGoal.saved / primaryGoal.target) * 100} color={primaryGoal.color} /><div className="goal-preview-footer"><span>{Math.round((primaryGoal.saved / primaryGoal.target) * 100)}% funded</span><span>{formatDate(primaryGoal.targetDate)}</span></div></section>}
          <section className="card tax-card"><div className="card-heading"><div><span className="eyebrow"><FileText size={13} /> TAX ESTIMATE</span><h3>FY 2026–27</h3></div><Badge tone="purple">Estimated</Badge></div><strong className="tax-value">{formatINR(18400, { private: state.user.amountPrivate })}</strong><p>Informational estimate, not filing advice.</p><button className="text-button" type="button" onClick={() => navigate('support')}>Review deductions <ArrowRight size={14} /></button></section>
        </div>
      </div>
    </div>
  );
}

export function TransactionsView(props: NovaViewProps) {
  const { state, openTransaction, openSplit, navigate } = props;
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');
  const categories = [...new Set(state.transactions.map((transaction) => transaction.category))];
  const filtered = state.transactions.filter((transaction) => {
    const matchesQuery = `${transaction.description} ${transaction.category} ${transaction.account}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (type === 'all' || transaction.type === type) && (category === 'all' || transaction.category === category);
  });
  return (
    <div className="page-stack">
      <SectionHeading eyebrow="MONEY ACTIVITY" title="Transactions" description="Search, filter, and understand every rupee." action={<><Button variant="secondary" type="button" onClick={() => props.notify('Demo export prepared — no file was uploaded.')}><Download size={16} /> Export</Button><Button type="button" onClick={openTransaction}><Plus size={16} /> Add transaction</Button></>} />
      <section className="card filter-card"><div className="search-field"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions, categories, accounts…" aria-label="Search transactions" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={15} /></button>}</div><div className="filter-selects"><label><Filter size={15} /><select value={type} onChange={(event) => setType(event.target.value)} aria-label="Filter by type"><option value="all">All types</option><option value="income">Income</option><option value="expense">Expenses</option><option value="savings">Savings</option><option value="transfer">Transfers</option></select></label><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category"><option value="all">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></div></section>
      <section className="card transaction-page-card"><div className="card-heading"><div><h3>{filtered.length} transactions</h3><p>{query || type !== 'all' || category !== 'all' ? 'Matching your filters' : 'Your complete demo ledger'}</p></div><Badge tone="cyan">INR · minor units in production</Badge></div>{filtered.length ? <div className="transaction-list">{filtered.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} privateAmount={state.user.amountPrivate} onSplit={openSplit} />)}</div> : <EmptyState icon={<Search size={22} />} title="No transactions found" description="Try another search or clear your filters." />}</section>
      <button className="text-button back-link" type="button" onClick={() => navigate('overview')}><ArrowRight size={14} /> Back to overview</button>
    </div>
  );
}

export function GoalsView(props: NovaViewProps) {
  const { state, openGoal, openContribution } = props;
  const totalSaved = state.goals.reduce((sum, goal) => sum + goal.saved, 0);
  const totalTarget = state.goals.reduce((sum, goal) => sum + goal.target, 0);
  return (
    <div className="page-stack">
      <SectionHeading eyebrow="PLAN FOR WHAT MATTERS" title="Savings goals" description="Small, consistent contributions add up to big possibilities." action={<Button type="button" onClick={openGoal}><Plus size={16} /> Create a goal</Button>} />
      <div className="goal-summary"><div><span className="eyebrow">TOTAL SAVED</span><strong>{formatINR(totalSaved, { private: state.user.amountPrivate })}</strong><p>Across {state.goals.length} active goals</p></div><div className="goal-summary-ring"><Target size={28} /><span>{totalTarget ? Math.round((totalSaved / totalTarget) * 100) : 0}%</span><small>of all targets</small></div></div>
      <div className="goals-grid">{state.goals.map((goal) => { const progress = (goal.saved / goal.target) * 100; return <section className="card goal-card" key={goal.id}><div className="goal-card-top"><span className="goal-icon" style={{ background: goal.color }}>{goal.name[0]}</span><Badge tone={progress >= 75 ? 'success' : 'purple'}>{progress >= 75 ? 'Almost there' : 'In progress'}</Badge></div><h3>{goal.name}</h3><p className="goal-date"><Calendar size={14} /> Target {formatDate(goal.targetDate, { year: true })}</p><div className="goal-numbers"><strong>{formatINR(goal.saved, { private: state.user.amountPrivate })}</strong><span>of {formatINR(goal.target, { private: state.user.amountPrivate })}</span></div><ProgressBar value={progress} color={goal.color} /><div className="goal-progress-label"><span>{Math.round(progress)}% funded</span><span>{formatINR(Math.max(0, goal.target - goal.saved), { compact: true, private: state.user.amountPrivate })} to go</span></div><button className="button button-secondary button-full" type="button" onClick={() => openContribution(goal)}><Plus size={16} /> Add contribution</button></section>; })}<button className="goal-card goal-card-add" type="button" onClick={openGoal}><span><Plus size={24} /></span><strong>Dream it. Plan it.</strong><small>Create another savings goal</small></button></div>
      <section className="journey-callout"><div><span className="eyebrow">STUDENT / FLEXIBLE INCOME</span><h3>Irregular income? Make room for it.</h3><p>Nova helps you set aside a percentage of every gig payment and plan around uncertain months.</p></div><button className="button button-secondary" type="button" onClick={() => props.updateUser({ journey: 'flexible' })}>Try flexible journey <ArrowRight size={15} /></button></section>
    </div>
  );
}

export function SupportView(props: NovaViewProps) {
  const { state, sendChat, createTicket, notify } = props;
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [state.chat.length]);
  const send = (event?: FormEvent) => { event?.preventDefault(); const body = input.trim(); if (!body) return; sendChat(body); setInput(''); };
  const ticket = () => { const body = input.trim() || [...state.chat].reverse().find((message) => message.sender === 'user')?.body || 'I need help with my account'; createTicket(body); setInput(''); };
  const previewVoice = () => {
    if (!('speechSynthesis' in window)) { notify('Browser speech preview is not available in this browser.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance('Hi, I am Nova. I can help you understand your money.');
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
    notify('Browser speech preview · Production TTS is not connected.');
  };
  return (
    <div className="page-stack support-page">
      <SectionHeading eyebrow="NOVA SUPPORT" title="A little clarity, right when you need it." description="Ask Nova for guidance. Aditi reviews every support draft before it is sent." action={<Badge tone="success"><span className="status-dot" /> Nova is online</Badge>} />
      <div className="support-layout">
        <section className="card chat-card"><div className="chat-header"><div className="nova-avatar"><Sparkles size={20} /></div><div><strong>Nova assistant</strong><span>Deterministic demo · no real AI connected</span></div><button className="icon-button" type="button" onClick={previewVoice} title="Preview browser voice"><Volume2 size={18} /></button></div><div className="chat-messages">{state.chat.map((message) => <div key={message.id} className={cx('chat-message', `chat-message-${message.sender}`)}>{message.sender !== 'user' && <span className="message-avatar">{message.sender === 'nova' ? <Sparkles size={14} /> : <ShieldCheck size={14} />}</span>}<div><p>{message.body}</p><span>{timeAgo(message.created)}</span></div></div>)}<div ref={endRef} /></div><div className="quick-prompts"><button type="button" onClick={() => setInput('How can I improve my savings plan?')}>Improve my savings</button><button type="button" onClick={() => setInput('I need help with a missing transaction')}>Missing transaction</button><button type="button" onClick={() => setInput('Can you explain my tax estimate?')}>Tax estimate</button></div><form className="chat-composer" onSubmit={send}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask Nova anything…" aria-label="Message Nova" /><button className="icon-button composer-ticket" type="button" onClick={ticket} title="Create a support ticket"><FileText size={18} /></button><button className="send-button" type="submit" aria-label="Send message" disabled={!input.trim()}><Send size={17} /></button></form><div className="chat-footer"><span><Lock size={12} /> Never share passwords, PINs, or OTPs</span><button type="button" onClick={ticket}>Create support ticket <ArrowRight size={13} /></button></div></section>
        <aside className="support-aside"><section className="card support-info-card"><span className="info-icon"><Headphones size={22} /></span><h3>Human review, built in.</h3><p>When you create a ticket, Aditi classifies the request and prepares a draft. Nothing is sent automatically.</p><div className="workflow-steps"><span><i>1</i> Nova listens</span><span><i>2</i> Aditi drafts</span><span><i>3</i> Owner approves</span></div><button className="button button-secondary button-full" type="button" onClick={ticket}><FileText size={16} /> Create a ticket</button></section><section className="card support-safety-card"><ShieldCheck size={19} /><div><strong>Your privacy matters</strong><p>This demo stores only fictional browser data. Production requires authentication, redaction, and encrypted storage.</p></div></section></aside>
      </div>
    </div>
  );
}

const voices = [
  { id: 'nova-f1', name: 'Nova F1', detail: 'Female · warm', gender: 'female' },
  { id: 'nova-f2', name: 'Nova F2', detail: 'Female · bright', gender: 'female' },
  { id: 'nova-m1', name: 'Nova M1', detail: 'Male · calm', gender: 'male' },
  { id: 'nova-m2', name: 'Nova M2', detail: 'Male · friendly', gender: 'male' },
];

export function SettingsView(props: NovaViewProps) {
  const { state, updateUser, onReset, onOwner, notify } = props;
  const previewVoice = (voiceId: string) => {
    if (!('speechSynthesis' in window)) { notify('Browser speech preview is not available.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`Hi, I am ${voices.find((voice) => voice.id === voiceId)?.name}. Your financial copilot is ready.`);
    window.speechSynthesis.speak(utterance);
    notify('Browser speech preview only · managed TTS is a production integration.');
  };
  return (
    <div className="page-stack settings-page">
      <SectionHeading eyebrow="MAKE NOVA YOURS" title="Settings" description="Tune your experience without giving up control." />
      <div className="settings-layout">
        <section className="card settings-card"><div className="settings-card-heading"><span><UserRoundIcon /></span><div><h3>Profile & journey</h3><p>Your demo identity and income journey</p></div></div><div className="profile-row"><Avatar name={state.user.name} size="large" /><div><strong>{state.user.name}</strong><span>{state.user.email}</span></div><Badge tone="cyan">Demo profile</Badge></div><div className="setting-row"><div><strong>Income journey</strong><p>Choose the experience that fits your money.</p></div><div className="segmented"><button className={state.user.journey === 'salary' ? 'active' : ''} type="button" onClick={() => updateUser({ journey: 'salary' })}>Fixed salary</button><button className={state.user.journey === 'flexible' ? 'active' : ''} type="button" onClick={() => updateUser({ journey: 'flexible' })}>Flexible income</button></div></div></section>
        <section className="card settings-card"><div className="settings-card-heading"><span><Settings size={20} /></span><div><h3>Appearance & privacy</h3><p>Make the workspace comfortable for you</p></div></div><div className="setting-row"><div><strong>Theme</strong><p>Dark for focus. Light for daylight.</p></div><div className="segmented"><button className={state.user.theme === 'dark' ? 'active' : ''} type="button" onClick={() => updateUser({ theme: 'dark' })}>Dark</button><button className={state.user.theme === 'light' ? 'active' : ''} type="button" onClick={() => updateUser({ theme: 'light' })}>Light</button></div></div><div className="setting-row"><div><strong>Hide amounts</strong><p>Blur financial values on shared screens.</p></div><Switch checked={state.user.amountPrivate} onCheckedChange={(checked) => updateUser({ amountPrivate: checked })} aria-label="Hide amounts" /></div><div className="setting-row"><div><strong>Notifications</strong><p>Demo spending and support preferences.</p></div><Switch checked={state.user.notifications} onCheckedChange={(checked) => updateUser({ notifications: checked })} aria-label="Notifications" /></div></section>
        <section className="card settings-card voice-settings"><div className="settings-card-heading"><span><Volume2 size={20} /></span><div><h3>Nova voice</h3><p>Four demo preferences · browser preview only</p></div></div><div className="voice-grid">{voices.map((voice) => <button key={voice.id} className={cx('voice-option', state.user.voiceId === voice.id && 'selected')} type="button" onClick={() => { updateUser({ voiceId: voice.id }); previewVoice(voice.id); }}><span className="voice-avatar">{voice.gender === 'female' ? 'F' : 'M'}</span><span><strong>{voice.name}</strong><small>{voice.detail}</small></span>{state.user.voiceId === voice.id && <Check size={16} />}</button>)}</div><p className="form-note">Production uses a managed, server-side TTS provider. No audio is uploaded by this demo.</p></section>
        <section className="card settings-card"><div className="settings-card-heading"><span><ShieldCheck size={20} /></span><div><h3>Security & demo controls</h3><p>Preview settings are not real authentication</p></div></div><div className="setting-row"><div><strong>Biometric unlock</strong><p>Simulation only · production uses device Keychain/Keystore.</p></div><Switch checked={state.user.biometricEnabled} onCheckedChange={(checked) => updateUser({ biometricEnabled: checked })} aria-label="Biometric unlock" /></div><div className="settings-danger-row"><div><strong>Owner control center</strong><p>Open the isolated Aditi preview.</p></div><button className="button button-secondary" type="button" onClick={onOwner}>Open Aditi <ArrowRight size={15} /></button></div><div className="settings-danger-row"><div><strong>Reset local demo</strong><p>Restore fictional data and clear browser storage.</p></div><button className="button button-danger" type="button" onClick={onReset}>Reset demo</button></div></section>
      </div>
    </div>
  );
}

function UserRoundIcon() {
  return <UserRound size={20} />;
}
