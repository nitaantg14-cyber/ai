import { ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';

interface NovaGreetingProps {
  username?: string;
  quote: string;
  onSkip: () => void;
}

export default function NovaGreeting({ username = 'there', quote, onSkip }: NovaGreetingProps) {
  return (
    <div className="splash" role="dialog" aria-modal="true" aria-label={`Welcome, ${username}`}>
      <div className="splash-grid" aria-hidden="true" />
      <div className="splash-orb splash-orb-one" aria-hidden="true" />
      <div className="splash-orb splash-orb-two" aria-hidden="true" />
      <div className="splash-content">
        <div className="splash-mark-wrap" aria-hidden="true">
          <span className="splash-ring splash-ring-one" />
          <span className="splash-ring splash-ring-two" />
          <span className="splash-ring splash-ring-three" />
          <div className="splash-mark"><span>N</span><i /></div>
          <span className="splash-spark splash-spark-one">✦</span>
          <span className="splash-spark splash-spark-two">✦</span>
        </div>
        <div className="splash-eyebrow"><span /> YOUR FINANCIAL COPILOT <span /></div>
        <h1>Welcome, <em>{username}</em><span className="splash-dot">.</span></h1>
        <p className="splash-subtitle">A clearer money story starts here.</p>
        <div className="splash-quote"><Sparkles size={16} /><span>{quote}</span></div>
        <div className="splash-loading" aria-label="Loading your financial workspace">
          <div className="splash-loading-track"><span /></div>
          <span>Preparing your private workspace</span>
        </div>
        <button className="splash-enter" type="button" onClick={onSkip}>
          Enter NOVA <ArrowRight size={17} />
        </button>
      </div>
      <button className="splash-skip" type="button" onClick={onSkip}>Skip intro</button>
      <div className="splash-footer"><span>NOVA</span><span><ShieldCheck size={14} /> Private by design · English</span></div>
    </div>
  );
}
