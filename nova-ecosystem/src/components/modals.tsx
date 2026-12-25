import { useState, type FormEvent } from 'react';
import type { Goal, Transaction, TransactionType } from '../types';

const inputClass = 'form-input';

export function TransactionForm({ onSubmit, onCancel }: { onSubmit: (value: { type: TransactionType; amount: number; category: string; description: string; date: string; account: string }) => void; onCancel: () => void }) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [account, setAccount] = useState('Nova Bank');
  const submit = (event: FormEvent) => { event.preventDefault(); if (!Number(amount) || Number(amount) <= 0 || !description.trim()) return; onSubmit({ type, amount: Number(amount), category, description: description.trim(), date, account }); };
  return <form className="demo-form" onSubmit={submit}><div className="form-grid"><label>Type<select className={inputClass} value={type} onChange={(event) => setType(event.target.value as TransactionType)}><option value="expense">Expense</option><option value="income">Income</option><option value="savings">Savings</option><option value="transfer">Transfer</option></select></label><label>Amount (₹)<input className={inputClass} type="number" min="1" step="1" required placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} /></label><label>Category<input className={inputClass} required value={category} onChange={(event) => setCategory(event.target.value)} /></label><label>Date<input className={inputClass} type="date" required value={date} onChange={(event) => setDate(event.target.value)} /></label><label className="form-span-2">Description<input className={inputClass} required maxLength={100} placeholder="What was this for?" value={description} onChange={(event) => setDescription(event.target.value)} /></label><label className="form-span-2">Account<select className={inputClass} value={account} onChange={(event) => setAccount(event.target.value)}><option>Nova Bank</option><option>Wallet</option><option>Card</option><option>Cash</option></select></label></div><div className="form-note">Demo only · Use fictional amounts, not real financial information.</div><div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit">Add transaction</button></div></form>;
}

export function GoalForm({ onSubmit, onCancel }: { onSubmit: (value: { name: string; target: number; targetDate: string }) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [targetDate, setTargetDate] = useState(new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10));
  const submit = (event: FormEvent) => { event.preventDefault(); if (!name.trim() || Number(target) <= 0) return; onSubmit({ name: name.trim(), target: Number(target), targetDate }); };
  return <form className="demo-form" onSubmit={submit}><div className="form-grid"><label className="form-span-2">Goal name<input className={inputClass} required placeholder="e.g. Emergency fund" value={name} onChange={(event) => setName(event.target.value)} /></label><label>Target amount (₹)<input className={inputClass} type="number" min="1" required placeholder="100000" value={target} onChange={(event) => setTarget(event.target.value)} /></label><label>Target date<input className={inputClass} type="date" required value={targetDate} onChange={(event) => setTargetDate(event.target.value)} /></label></div><div className="form-note">Goals are stored locally in this interactive demo.</div><div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit">Create goal</button></div></form>;
}

export function ContributionForm({ goal, onSubmit, onCancel }: { goal: Goal; onSubmit: (amount: number) => void; onCancel: () => void }) {
  const [amount, setAmount] = useState('');
  const submit = (event: FormEvent) => { event.preventDefault(); if (Number(amount) <= 0) return; onSubmit(Number(amount)); };
  return <form className="demo-form" onSubmit={submit}><div className="contribution-goal"><span className="goal-icon" style={{ background: goal.color }}>{goal.name[0]}</span><div><strong>{goal.name}</strong><span>{goal.saved.toLocaleString('en-IN')} saved of {goal.target.toLocaleString('en-IN')} ₹</span></div></div><label>Contribution amount (₹)<input autoFocus className={inputClass} type="number" min="1" required placeholder="1000" value={amount} onChange={(event) => setAmount(event.target.value)} /></label><div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit">Add contribution</button></div></form>;
}

export function SplitForm({ transaction, onSubmit, onCancel }: { transaction: Transaction; onSubmit: (value: { participant: string; email: string; amount: number }) => void; onCancel: () => void }) {
  const [participant, setParticipant] = useState('');
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState(String(Math.round(transaction.amount / 2)));
  const submit = (event: FormEvent) => { event.preventDefault(); if (!participant.trim() || Number(amount) <= 0) return; onSubmit({ participant: participant.trim(), email: email.trim(), amount: Number(amount) }); };
  return <form className="demo-form" onSubmit={submit}><div className="form-note">Split “{transaction.description}” · {transaction.amount.toLocaleString('en-IN')} ₹ total</div><div className="form-grid"><label className="form-span-2">Participant name<input autoFocus className={inputClass} required value={participant} onChange={(event) => setParticipant(event.target.value)} /></label><label className="form-span-2">Email (optional)<input className={inputClass} type="email" placeholder="friend@example.com" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label className="form-span-2">Their share (₹)<input className={inputClass} type="number" min="1" max={transaction.amount} required value={amount} onChange={(event) => setAmount(event.target.value)} /></label></div><div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit">Create split</button></div></form>;
}

export function OwnerExpenseForm({ onSubmit, onCancel }: { onSubmit: (value: { category: string; amount: number; date: string; notes: string }) => void; onCancel: () => void }) {
  const [category, setCategory] = useState('Cloud infrastructure');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const submit = (event: FormEvent) => { event.preventDefault(); if (Number(amount) <= 0 || !category.trim()) return; onSubmit({ category: category.trim(), amount: Number(amount), date, notes: notes.trim() || 'Owner expense' }); };
  return <form className="demo-form" onSubmit={submit}><div className="owner-form-boundary">OWNER-ONLY LEDGER · Separate from Nova customer transactions</div><div className="form-grid"><label>Category<input className={inputClass} required value={category} onChange={(event) => setCategory(event.target.value)} /></label><label>Amount (₹)<input className={inputClass} type="number" min="1" required value={amount} onChange={(event) => setAmount(event.target.value)} /></label><label className="form-span-2">Expense date<input className={inputClass} type="date" required value={date} onChange={(event) => setDate(event.target.value)} /></label><label className="form-span-2">Notes<textarea className={inputClass} rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Private owner note" /></label></div><div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit">Add private expense</button></div></form>;
}
