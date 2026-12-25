import { useMemo, useState } from 'react';
import { ArrowRight, FileText, LayoutDashboard, Search, Settings, Target, Wallet } from 'lucide-react';
import type { DemoState, View } from '../types';
import { formatINR } from '../lib/format';
import { Modal } from './ui';

interface CommandPaletteProps {
  state: DemoState;
  ownerMode: boolean;
  onClose: () => void;
  onNavigate: (view: View) => void;
}

const novaCommands: Array<{ label: string; view: View; icon: typeof LayoutDashboard }> = [
  { label: 'Overview', view: 'overview', icon: LayoutDashboard },
  { label: 'Transactions', view: 'transactions', icon: Wallet },
  { label: 'Savings goals', view: 'goals', icon: Target },
  { label: 'Nova support', view: 'support', icon: FileText },
  { label: 'Settings', view: 'settings', icon: Settings },
];

const ownerCommands: Array<{ label: string; view: View; icon: typeof LayoutDashboard }> = [
  { label: 'Support hub', view: 'owner-support', icon: FileText },
  { label: 'Global command', view: 'owner-command', icon: LayoutDashboard },
  { label: 'Owner finance', view: 'owner-finance', icon: Wallet },
];

export function CommandPalette({ state, ownerMode, onClose, onNavigate }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const commands = ownerMode ? ownerCommands : novaCommands;
  const normalized = query.trim().toLowerCase();
  const matchingCommands = useMemo(
    () => commands.filter((command) => command.label.toLowerCase().includes(normalized)),
    [commands, normalized],
  );
  const transactions = useMemo(
    () => state.transactions.filter((transaction) => `${transaction.description} ${transaction.category} ${transaction.account}`.toLowerCase().includes(normalized)).slice(0, 5),
    [state.transactions, normalized],
  );
  const tickets = useMemo(
    () => ownerMode ? state.tickets.filter((ticket) => `${ticket.id} ${ticket.subject} ${ticket.user}`.toLowerCase().includes(normalized)).slice(0, 5) : [],
    [ownerMode, state.tickets, normalized],
  );
  const go = (view: View) => { onNavigate(view); onClose(); };

  return (
    <Modal title="Quick search" description="Jump to a screen or find local demo activity." onClose={onClose}>
      <div className="command-palette">
        <div className="search-field command-search"><Search size={17} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search screens, transactions, or tickets…" aria-label="Search commands and activity" /></div>
        <div className="command-results">
          {matchingCommands.length > 0 && <div className="command-group"><span className="command-group-label">Navigate</span>{matchingCommands.map((command) => { const Icon = command.icon; return <button key={command.view} className="command-result" type="button" onClick={() => go(command.view)}><Icon size={17} /><span>{command.label}</span><ArrowRight size={15} /></button>; })}</div>}
          {!ownerMode && transactions.length > 0 && <div className="command-group"><span className="command-group-label">Transactions</span>{transactions.map((transaction) => <button key={transaction.id} className="command-result" type="button" onClick={() => go('transactions')}><Wallet size={17} /><span><strong>{transaction.description}</strong><small>{transaction.category} · {formatINR(transaction.amount, { private: state.user.amountPrivate })}</small></span><ArrowRight size={15} /></button>)}</div>}
          {ownerMode && tickets.length > 0 && <div className="command-group"><span className="command-group-label">Support tickets</span>{tickets.map((ticket) => <button key={ticket.id} className="command-result" type="button" onClick={() => go('owner-support')}><FileText size={17} /><span><strong>{ticket.subject}</strong><small>{ticket.id} · {ticket.user}</small></span><ArrowRight size={15} /></button>)}</div>}
          {matchingCommands.length === 0 && transactions.length === 0 && tickets.length === 0 && <div className="command-empty">No matching local demo items.</div>}
        </div>
        <p className="form-note">Searches only this browser’s fictional demo data. No account or financial service is connected.</p>
      </div>
    </Modal>
  );
}
