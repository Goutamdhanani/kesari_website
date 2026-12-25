import React, { useState, useEffect } from 'react';
import { getConsentLevel, setConsentLevel, ConsentLevel } from '../utils/ticketAnalytics';

interface ConsentBannerProps {
  onConsentChange?: (level: ConsentLevel) => void;
}

export const ConsentBanner: React.FC<ConsentBannerProps> = ({ onConsentChange }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = getConsentLevel();
    if (!existing) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const handleChoose = (level: ConsentLevel) => {
    setConsentLevel(level);
    setVisible(false);
    onConsentChange?.(level);
  };

  return (
    <div
      role="region"
      aria-label="Privacy and analytics preferences"
      className="fixed bottom-24 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-[45] rounded-2xl border border-white/15 bg-[#0c0c10]/95 backdrop-blur-xl p-4 shadow-2xl text-white"
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-[#D8FF48] mb-1">
        Privacy & Event Analytics
      </p>
      <p className="text-xs text-white/75 leading-relaxed mb-3">
        We measure page visits and ticket-step flow to improve Kesari shows. Payment card and UPI details are never logged.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleChoose('ads')}
          className="px-3 py-1.5 rounded-lg bg-[#D8FF48] text-[#050507] text-xs font-bold hover:brightness-95 transition"
        >
          Allow Analytics & Meta Ads
        </button>
        <button
          type="button"
          onClick={() => handleChoose('analytics')}
          className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-xs font-medium hover:bg-white/20 transition"
        >
          Analytics Only
        </button>
        <button
          type="button"
          onClick={() => handleChoose('off')}
          className="px-3 py-1.5 rounded-lg text-white/60 text-xs hover:text-white transition"
        >
          Decline
        </button>
      </div>
    </div>
  );
};
