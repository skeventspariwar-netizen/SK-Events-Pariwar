import React, { Component, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('[SK Events Runtime Error]', error);
  }

  handleRecover = () => {
    try {
      localStorage.removeItem('sk_events_pariwar_pro_v3');
    } catch {
      // ignore restricted storage errors
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .finally(() => window.location.reload());
      return;
    }
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-[#0B0B0E] text-[#F4F2EC]">
          <div className="max-w-sm w-full rounded-xl border border-white/15 bg-[#141318] p-6 text-center space-y-4">
            <h1 className="font-display text-2xl font-semibold text-[#EED992]">
              SK Events Pariwar
            </h1>
            <p className="text-sm text-[#B3AFA5] leading-relaxed">
              App reload karte waqt chhoti si takniki dikkat aayi. Neeche button daba kar app ko saaf karke dobara kholein.
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#D5AA36] hover:bg-[#E3C15B] text-[#11100C] font-semibold text-sm px-4 py-3 min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload App</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
