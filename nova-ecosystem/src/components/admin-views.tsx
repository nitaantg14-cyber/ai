import { useEffect, useState } from 'react';
import {
  Activity, AlertTriangle, Check, CheckCircle2, CircleDollarSign, Clock3,
  Database, KeyRound, Lock, Plus, RefreshCw, Search, ShieldCheck, Sparkles,
  Users, Wallet, X, Zap,
} from 'lucide-react';
import type { DemoState, OwnerUser, View } from '../types';
import { formatDate, formatINR, timeAgo, cx } from '../lib/format';
import { Avatar, Badge, DemoNotice, EmptyState, SectionHeading } from './ui';

export interface AdminViewProps {
  state: DemoState;
  navigate: (view: View) => void;
  approveTicket: (ticketId: string, action: 'approve' | 'reject' | 'regenerate') => void;
  updateOwnerUser: (userId: string, status: OwnerUser['status']) => void;
  createApiKey: () => void;
  revokeApiKey: (keyId: string) => void;
  acknowledgeAlert: (alertId: string) => void;
  openOwnerExpense: () => void;
  notify: (message: string) => void;
}

export function AdminSupportHub(props: AdminViewProps) {
  const { state, approveTicket } = props;
  const [selectedId, setSelectedId] = useState(state.tickets[0]?.id || '');
  const [query, setQuery] = useState('');
  useEffect(() => { if (!state.tickets.some((ticket) => ticket.id === selectedId)) setSelectedId(state.tickets[0]?.id || ''); }, [state.tickets, selectedId]);
  const selected = state.tickets.find((ticket) => ticket.id === selectedId) || state.tickets[0];
  const filtered = state.tickets.filter((ticket) => `${ticket.id} ${ticket.subject} ${ticket.user} ${ticket.message}`.toLowerCase().includes(query.toLowerCase()));
  const urgent = state.tickets.filter((ticket) => ticket.priority === 'urgent').length;
  const draftsReady = state.tickets.filter((ticket) => Boolean(ticket.draft?.body)).length;
  const draftReadiness = state.tickets.length ? Math.round((draftsReady / state.tickets.length) * 100) : 100;
  return (
    <div className="page-stack owner-page">
      <SectionHeading eyebrow="ADITI · UNIFIED SUPPORT HUB" title="Every user query, one calm queue." description="Review Aditi’s drafts. The owner approves every response before it is sent." action={<Badge tone="success"><span className="status-dot" /> Aditi is online</Badge>} />
      <DemoNotice owner />
      <div className="owner-stats"><div className="card owner-stat"><span className="stat-icon stat-purple"><Users size={19} /></span><div><span>Open tickets</span><strong>{state.tickets.filter((ticket) => ticket.status !== 'resolved').length}</strong><small>Across all demo users</small></div></div><div className="card owner-stat"><span className="stat-icon stat-red"><AlertTriangle size={19} /></span><div><span>Priority queue</span><strong>{urgent}</strong><small>Urgent owner review</small></div></div><div className="card owner-stat"><span className="stat-icon stat-cyan"><ShieldCheck size={19} /></span><div><span>Draft readiness</span><strong>{draftReadiness}%</strong><small>Owner approval required</small></div></div></div>
      <div className="owner-support-layout">
        <section className="card ticket-queue"><div className="card-heading"><div><h3>Ticket queue</h3><p>{filtered.length} conversations</p></div><Badge tone="purple">Live demo</Badge></div><div className="search-field queue-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tickets…" aria-label="Search support tickets" /></div><div className="ticket-list">{filtered.length ? filtered.map((ticket) => <button key={ticket.id} className={cx('ticket-item', selected?.id === ticket.id && 'selected')} type="button" onClick={() => setSelectedId(ticket.id)}><div className="ticket-item-top"><span className="ticket-id">{ticket.id}</span><Badge tone={ticket.priority === 'urgent' ? 'danger' : ticket.priority === 'high' ? 'warning' : 'neutral'}>{ticket.priority}</Badge></div><strong>{ticket.subject}</strong><span>{ticket.user} · {timeAgo(ticket.created)}</span><div className="ticket-item-bottom"><span className={cx('ticket-status', `status-${ticket.status}`)}><i />{ticket.status}</span><span>{ticket.category}</span></div></button>) : <EmptyState title="No matching tickets" description="Try a different search." />}</div></section>
        {selected ? <section className="card ticket-detail"><div className="ticket-detail-heading"><div><span className="ticket-id">{selected.id} · {selected.category}</span><h3>{selected.subject}</h3><p>{selected.user} · {selected.email}</p></div><Badge tone={selected.priority === 'urgent' ? 'danger' : 'warning'}>{selected.priority} priority</Badge></div><div className="user-message"><Avatar name={selected.user} size="small" /><div><strong>{selected.user}<span> · Nova customer</span></strong><p>{selected.message}</p><small>{formatDate(selected.created, { year: true })} · {timeAgo(selected.created)}</small></div></div><div className="aditi-draft"><div className="draft-heading"><div><span className="aditi-avatar"><Sparkles size={17} /></span><div><strong>Aditi draft response</strong><span>{selected.draft.modelVersion} · deterministic demo</span></div></div><Badge tone={selected.draft.status === 'approved' ? 'success' : selected.draft.status === 'rejected' ? 'danger' : 'warning'}>{selected.draft.status}</Badge></div><p>{selected.draft.body}</p><div className="draft-meta"><span><Lock size={12} /> Draft only — not sent</span><span>Owner approval required</span></div></div><div className="draft-actions"><button className="button button-secondary" type="button" onClick={() => approveTicket(selected.id, 'regenerate')}><RefreshCw size={15} /> Regenerate</button><button className="button button-danger-ghost" type="button" onClick={() => approveTicket(selected.id, 'reject')} disabled={selected.draft.status === 'rejected'}><X size={15} /> Reject</button><button className="button button-primary" type="button" onClick={() => approveTicket(selected.id, 'approve')} disabled={selected.draft.status === 'approved'}><Check size={15} /> {selected.draft.status === 'approved' ? 'Approved' : 'Approve & send'}</button></div><p className="approval-note"><ShieldCheck size={13} /> Simulation only. Production approval is bound to a verified owner identity and writes an audit event.</p></section> : <EmptyState title="Select a ticket" description="Choose a conversation to review Aditi’s draft." />}
      </div>
      <section className="card audit-card"><div className="card-heading"><div><h3>Approval audit</h3><p>Owner actions are recorded in this demo</p></div><Clock3 size={17} /></div><div className="audit-list">{state.audit.slice(0, 5).map((event) => <div key={event.id}><span className="audit-dot" /><div><strong>{event.action}</strong><span>{event.entity} · {event.actor}</span></div><time>{timeAgo(event.created)}</time></div>)}</div></section>
    </div>
  );
}

export function GlobalCommand(props: AdminViewProps) {
  const { state, updateOwnerUser, createApiKey, revokeApiKey, acknowledgeAlert } = props;
  return (
    <div className="page-stack owner-page">
      <SectionHeading eyebrow="ADITI · GLOBAL COMMAND" title="Every signal. One calm view." description="Health, access, alerts, and API keys — under one owner-only boundary." action={<Badge tone="danger"><Zap size={13} /> Demo controls</Badge>} />
      <DemoNotice owner />
      <div className="health-grid"><div className="card health-card"><span className="stat-icon stat-cyan"><Activity size={20} /></span><div><span>API service</span><strong>Operational</strong><small>42 ms · demo health</small></div><Badge tone="success">Healthy</Badge></div><div className="card health-card"><span className="stat-icon stat-purple"><Database size={20} /></span><div><span>PostgreSQL</span><strong>Connected</strong><small>RLS reference ready</small></div><Badge tone="success">Healthy</Badge></div><div className="card health-card"><span className="stat-icon stat-blue"><Zap size={20} /></span><div><span>Realtime</span><strong>Listening</strong><small>Authenticated audiences</small></div><Badge tone="success">Healthy</Badge></div></div>
      <div className="command-layout">
        <section className="card alerts-card"><div className="card-heading"><div><h3>Critical alerts</h3><p>Security and operational signals</p></div><Badge tone="danger">{state.alerts.filter((alert) => !alert.acknowledged).length} open</Badge></div><div className="alert-list">{state.alerts.map((alert) => <div className={cx('alert-item', alert.severity, alert.acknowledged && 'acknowledged')} key={alert.id}><span className="alert-icon">{alert.severity === 'critical' ? <AlertTriangle size={18} /> : alert.severity === 'warning' ? <Clock3 size={18} /> : <CheckCircle2 size={18} />}</span><div><div className="alert-title"><strong>{alert.title}</strong><Badge tone={alert.severity === 'critical' ? 'danger' : alert.severity === 'warning' ? 'warning' : 'neutral'}>{alert.severity}</Badge></div><p>{alert.body}</p><small>{timeAgo(alert.created)}</small></div>{!alert.acknowledged && <button className="button button-secondary button-small" type="button" onClick={() => acknowledgeAlert(alert.id)}>Acknowledge</button>}</div>)}</div></section>
        <section className="card keys-card"><div className="card-heading"><div><h3>API keys</h3><p>Raw secrets are never stored</p></div><button className="icon-button" type="button" onClick={createApiKey} aria-label="Create demo API key"><Plus size={18} /></button></div><div className="key-list">{state.apiKeys.map((apiKey) => <div className="key-item" key={apiKey.id}><span className="key-icon"><KeyRound size={17} /></span><div><strong>{apiKey.name}</strong><code>{apiKey.prefix}••••</code><small>{apiKey.scopes.join(' · ')}</small></div><div className="key-item-actions"><Badge tone={apiKey.status === 'active' ? 'success' : 'neutral'}>{apiKey.status}</Badge>{apiKey.status === 'active' && <button className="text-button danger-text" type="button" onClick={() => revokeApiKey(apiKey.id)}>Revoke</button>}</div></div>)}</div><button className="button button-secondary button-full" type="button" onClick={createApiKey}><Plus size={15} /> Create demo key placeholder</button><p className="form-note">Production: show a raw key once, then store only its hash and prefix.</p></section>
      </div>
      <section className="card users-card"><div className="card-heading"><div><h3>User access</h3><p>Suspend or ban demo accounts with an audit trail</p></div><Badge tone="purple">{state.ownerUsers.length} users</Badge></div><div className="user-table"><div className="user-table-header"><span>User</span><span>Journey</span><span>Status</span><span>Last active</span><span>Owner action</span></div>{state.ownerUsers.map((user) => <div className="user-table-row" key={user.id}><div className="table-user"><Avatar name={user.name} size="small" /><div><strong>{user.name}</strong><span>{user.email}</span></div></div><span className="capitalize">{user.journey}</span><Badge tone={user.status === 'active' ? 'success' : user.status === 'suspended' ? 'warning' : 'danger'}>{user.status}</Badge><span>{timeAgo(user.lastActive)}</span><div className="table-actions">{user.status === 'active' ? <><button type="button" onClick={() => updateOwnerUser(user.id, 'suspended')}>Suspend</button><button className="danger-text" type="button" onClick={() => updateOwnerUser(user.id, 'banned')}>Ban</button></> : <button type="button" onClick={() => updateOwnerUser(user.id, 'active')}>Restore</button>}</div></div>)}</div></section>
    </div>
  );
}

export function OwnerFinance(props: AdminViewProps) {
  const { state, openOwnerExpense } = props;
  const total = state.ownerExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const thisMonth = state.ownerExpenses.filter((expense) => new Date(expense.date).getMonth() === new Date().getMonth()).reduce((sum, expense) => sum + expense.amount, 0);
  return (
    <div className="page-stack owner-page">
      <SectionHeading eyebrow="ADITI · PERSONAL FINANCE" title="Your money. Kept separate." description="A private owner ledger with no access to Nova customer transactions." action={<button className="button button-primary" type="button" onClick={openOwnerExpense}><Plus size={16} /> Add private expense</button>} />
      <DemoNotice owner />
      <div className="owner-finance-boundary"><Lock size={18} /><div><strong>Isolated owner schema</strong><span>owner_profile + personal_expenses · app_owner RLS · no user finance joins</span></div><Badge tone="success">Boundary active</Badge></div>
      <div className="owner-finance-stats"><div className="card"><span className="eyebrow">TOTAL OWNER SPEND</span><strong>{formatINR(total)}</strong><p>Private demo ledger</p></div><div className="card"><span className="eyebrow">THIS MONTH</span><strong>{formatINR(thisMonth)}</strong><p>Across {state.ownerExpenses.length} entries</p></div><div className="card"><span className="eyebrow">OWNER VOICE</span><strong className="voice-value">Aditi F1</strong><p>Fixed female owner voice</p></div></div>
      <section className="card owner-ledger"><div className="card-heading"><div><h3>Personal expenses</h3><p>Only visible in the owner preview</p></div><CircleDollarSign size={19} /></div><div className="owner-ledger-list">{state.ownerExpenses.map((expense) => <div className="owner-ledger-row" key={expense.id}><span className="transaction-icon transaction-expense"><Wallet size={18} /></span><div><strong>{expense.category}</strong><span>{expense.notes}</span></div><span>{formatDate(expense.date, { year: true })}</span><strong>− {formatINR(expense.amount)}</strong></div>)}</div></section>
    </div>
  );
}
