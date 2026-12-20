import { useEffect, useState } from 'react';
import { Share2, Copy, Check, MessageCircle, X } from 'lucide-react';

interface ShareAppModalProps {
  open: boolean;
  onClose: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

function getFallbackShareUrl(): string {
  if (typeof window === 'undefined') return '';
  return (window.location.origin + window.location.pathname).replace(/\/+$/, '');
}

function copyTextFallback(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ShareAppModal({ open, onClose, onNotify }: ShareAppModalProps) {
  const [copied, setCopied] = useState(false);
  const [appUrl, setAppUrl] = useState(() => getFallbackShareUrl());

  useEffect(() => {
    if (!open) return;
    setAppUrl(getFallbackShareUrl());

    fetch('/api/app-info')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.shareUrl && typeof data.shareUrl === 'string') {
          setAppUrl(data.shareUrl.replace(/\/+$/, ''));
        }
      })
      .catch(() => {
        // fallback already set
      });
  }, [open]);

  if (!open) return null;

  const shareText = `SK Events Pariwar — Tent House, Royal Mandap, DJ/Sound, Band Baja, Marriage Gardens & Hotels booking app. Open link: ${appUrl}`;

  const handleCopy = async () => {
    let ok = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(appUrl);
        ok = true;
      } catch {
        ok = copyTextFallback(appUrl);
      }
    } else {
      ok = copyTextFallback(appUrl);
    }

    if (ok) {
      setCopied(true);
      onNotify('success', 'App link copied!');
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      onNotify('error', 'Unable to copy automatically. Select the link and copy it.');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'SK Events Pariwar',
          text: 'Book Tent House, DJ/Sound, Band Baja, Hotels & Marriage Gardens on SK Events Pariwar.',
          url: appUrl,
        });
      } catch {
        // user dismissed share sheet
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
              Share SK Events Pariwar
            </h2>
            <p className="text-xs text-[#6E675C] dark:text-[#A39E93] mt-0.5">
              Send this link to customers, friends, or service partners.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#6E675C] hover:text-[#171614] dark:hover:text-white"
            aria-label="Close share dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] px-3 py-2">
          <input
            type="text"
            readOnly
            value={appUrl}
            aria-label="Shareable app link"
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 min-w-0 bg-transparent text-xs font-mono text-[#171614] dark:text-[#F4F2EC] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-[#FCF8EB] dark:bg-[#241E11] text-[#725013] dark:text-[#EED992] shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white text-sm font-semibold px-4 py-2.5 min-h-[42px]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Share on WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] text-sm font-semibold px-4 py-2.5 min-h-[42px]"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Link</span>
          </button>
        </div>
      </div>
    </div>
  );
}
