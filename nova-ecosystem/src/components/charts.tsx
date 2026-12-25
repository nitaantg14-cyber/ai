import { useMemo, useState } from 'react';
import type { Transaction } from '../types';
import { formatINR } from '../lib/format';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

const incomeSeries = [42, 55, 48, 72, 66, 88, 96];
const expenseSeries = [28, 35, 31, 42, 38, 48, 44];

export function Sparkline({ values = [18, 24, 21, 32, 29, 42, 48], color = 'var(--cyan)' }: { values?: number[]; color?: string }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 180},${58 - ((value - min) / Math.max(1, max - min)) * 48}`).join(' ');
  return <svg className="sparkline" viewBox="0 0 180 64" role="img" aria-label="Balance trend"><defs><linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".25" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs><polyline points={`0,64 ${points} 180,64`} fill="url(#spark-fill)" /><polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function CashFlowChart({ transactions, privateAmount = false }: { transactions: Transaction[]; privateAmount?: boolean }) {
  const [range, setRange] = useState<'7' | '30'>('7');
  const [active, setActive] = useState<number | null>(null);
  const data = useMemo(() => {
    const count = range === '7' ? 7 : 10;
    const income = range === '7' ? incomeSeries : [38, 44, 52, 49, 63, 58, 72, 68, 82, 96];
    const expense = range === '7' ? expenseSeries : [24, 29, 26, 34, 31, 37, 35, 42, 39, 44];
    const recent = transactions.filter((transaction) => transaction.type === 'income').slice(0, count);
    return income.map((value, index) => ({
      label: range === '7' ? `${18 + index * 2} Dec` : `${1 + index * 3} Dec`,
      income: value + (recent[index]?.amount ? Math.min(8, recent[index].amount / 10000) : 0),
      expense: expense[index] + (transactions.filter((transaction) => transaction.type === 'expense' && transaction.date === new Date(Date.now() - (count - 1 - index) * 86400000).toISOString().slice(0, 10)).reduce((sum, transaction) => sum + transaction.amount, 0) / 1000),
    }));
  }, [range, transactions]);
  const width = 720;
  const height = 250;
  const padX = 38;
  const padY = 24;
  const max = 110;
  const x = (index: number) => padX + (index / (data.length - 1)) * (width - padX * 2);
  const y = (value: number) => height - padY - (value / max) * (height - padY * 2);
  const line = (key: 'income' | 'expense') => data.map((item, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(item[key])}`).join(' ');
  const area = `${line('income')} L ${x(data.length - 1)} ${height - padY} L ${x(0)} ${height - padY} Z`;
  const activeItem = active === null ? null : data[active];
  return (
    <div className="chart-wrap">
      <Tabs value={range} onValueChange={(value) => { setRange(value as '7' | '30'); setActive(null); }}>
        <div className="chart-toolbar">
          <div className="chart-legend"><span><i className="legend-income" />Income</span><span><i className="legend-expense" />Expenses</span></div>
          <TabsList className="segmented" aria-label="Cash flow range"><TabsTrigger value="7">7D</TabsTrigger><TabsTrigger value="30">30D</TabsTrigger></TabsList>
        </div>
        <TabsContent value={range} className="cash-chart">
          <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Interactive income and expense cash flow chart" onMouseLeave={() => setActive(null)}>
            <defs><linearGradient id="cash-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8b5cf6" stopOpacity=".28" /><stop offset="1" stopColor="#8b5cf6" stopOpacity="0" /></linearGradient></defs>
            {[0, 25, 50, 75, 100].map((tick) => <g key={tick}><line x1={padX} x2={width - padX} y1={y(tick)} y2={y(tick)} className="chart-grid" /><text x={padX - 10} y={y(tick) + 4} textAnchor="end" className="chart-axis">{tick}k</text></g>)}
            <path d={area} fill="url(#cash-area)" />
            <path d={line('income')} className="chart-line chart-line-income" />
            <path d={line('expense')} className="chart-line chart-line-expense" />
            {data.map((item, index) => <g key={item.label}><circle cx={x(index)} cy={y(item.income)} r={active === index ? 5 : 3} className="chart-point" onMouseEnter={() => setActive(index)} /><text x={x(index)} y={height - 5} textAnchor="middle" className="chart-axis">{item.label}</text><rect x={x(index) - (width / data.length / 2)} y={padY} width={width / data.length} height={height - padY * 2} fill="transparent" onMouseEnter={() => setActive(index)} /></g>)}
            {activeItem && active !== null && <g className="chart-tooltip"><line x1={x(active)} x2={x(active)} y1={padY} y2={height - padY} /><rect x={Math.min(width - 150, Math.max(0, x(active) - 65))} y={8} width="140" height="48" rx="8" /><text x={Math.min(width - 75, Math.max(75, x(active)))} y="27" textAnchor="middle">{activeItem.label}</text><text x={Math.min(width - 75, Math.max(75, x(active)))} y="43" textAnchor="middle">{privateAmount ? 'Amounts hidden' : `${formatINR(activeItem.income * 1000, { compact: true })} in · ${formatINR(activeItem.expense * 1000, { compact: true })} out`}</text></g>}
          </svg>
        </TabsContent>
      </Tabs>
    </div>
  );
}

const colors = ['#a78bfa', '#22d3ee', '#fbbf24', '#fb7185', '#64748b'];

export function SpendingDonut({ transactions, privateAmount = false, onSelect }: { transactions: Transaction[]; privateAmount?: boolean; onSelect?: (category: string) => void }) {
  const totals = useMemo(() => {
    const map = new Map<string, number>();
    transactions.filter((transaction) => transaction.type === 'expense').forEach((transaction) => map.set(transaction.category, (map.get(transaction.category) || 0) + transaction.amount));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [transactions]);
  const total = totals.reduce((sum, [, value]) => sum + value, 0) || 1;
  let offset = 0;
  return (
    <div className="donut-layout">
      <div className="donut-chart"><svg viewBox="0 0 160 160" role="img" aria-label="Spending by category"><circle cx="80" cy="80" r="58" fill="none" stroke="var(--chart-track)" strokeWidth="18" />{totals.map(([category, value], index) => { const percent = (value / total) * 100; const currentOffset = offset; offset += percent; return <circle key={category} cx="80" cy="80" r="58" fill="none" stroke={colors[index % colors.length]} strokeWidth="18" pathLength="100" strokeDasharray={`${percent} ${100 - percent}`} strokeDashoffset={-currentOffset} transform="rotate(-90 80 80)" strokeLinecap="butt" />; })}</svg><div className="donut-center"><strong>{privateAmount ? '••••' : formatINR(total, { compact: true })}</strong><span>total spent</span></div></div>
      <div className="donut-legend">{totals.slice(0, 5).map(([category, value], index) => <button type="button" key={category} onClick={() => onSelect?.(category)}><span><i style={{ background: colors[index % colors.length] }} />{category}</span><strong>{Math.round((value / total) * 100)}%</strong></button>)}</div>
    </div>
  );
}
