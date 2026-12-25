import { useEffect, type ReactNode } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { motion } from 'motion/react';
import { cx } from '../lib/format';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';

export function Logo({ owner = false, compact = false }: { owner?: boolean; compact?: boolean }) {
  return (
    <div className={cx('brand', owner && 'brand-owner', compact && 'brand-compact')}>
      <span className="brand-mark">{owner ? 'A' : 'N'}<i /></span>
      {!compact && <span className="brand-copy"><strong>{owner ? 'ADITI' : 'NOVA'}</strong><small>{owner ? 'OWNER CONTROL CENTER' : 'AI-POWERED FINANCE'}</small></span>}
    </div>
  );
}

export function Avatar({ name, owner = false, size = 'medium' }: { name: string; owner?: boolean; size?: 'small' | 'medium' | 'large' }) {
  const initials = name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  return <span className={cx('avatar', owner && 'avatar-owner', `avatar-${size}`)} aria-hidden="true">{initials}</span>;
}

export function Modal({ title, description, children, onClose }: { title: string; description?: string; children: ReactNode; onClose: () => void }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <div className="modal-heading">
          <div>
            <span className="eyebrow">NOVA + ADITI</span>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </div>
          <DialogClose asChild>
            <button className="icon-button" type="button" aria-label="Close dialog"><X size={19} /></button>
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 4200);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);
  return (
    <motion.div
      className="toast"
      role="status"
      initial={{ opacity: 0, y: 12, scale: .98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: .98 }}
      transition={{ duration: .2, ease: 'easeOut' }}
    >
      <CheckCircle2 size={18} /><span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss notification"><X size={15} /></button>
    </motion.div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'purple' | 'cyan' }) {
  return <span className={cx('badge', `badge-${tone}`)}>{children}</span>;
}

export function SectionHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: ReactNode; description?: string; action?: ReactNode }) {
  return <div className="section-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <div className="section-action">{action}</div>}</div>;
}

export function EmptyState({ icon, title, description }: { icon?: ReactNode; title: string; description: string }) {
  return <div className="empty-state">{icon || <Info size={22} />}<h3>{title}</h3><p>{description}</p></div>;
}

export function ProgressBar({ value, color = 'var(--cyan)' }: { value: number; color?: string }) {
  return <div className="progress-track" aria-label={`${Math.round(value)}% complete`}><span style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} /></div>;
}

export function DemoNotice({ owner = false }: { owner?: boolean }) {
  return <div className={cx('demo-notice', owner && 'demo-notice-owner')}><span className="demo-dot" /><span><strong>{owner ? 'OWNER PREVIEW' : 'LOCAL DEMO'}</strong> · No real account, payment, AI, or email service connected</span></div>;
}
