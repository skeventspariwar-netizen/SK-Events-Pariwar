import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] min-h-[36px] whitespace-nowrap'
            : 'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#FCF8EB] dark:bg-[#221D11] text-[#725013] dark:text-[#F7EDCB] border border-[#D8CEB3] dark:border-[#D5AA36]/35 hover:border-[#B88C1E]'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Install' : 'Download / Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#956D15] dark:text-[#E3C15B]" />
                <h3 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
                  Install SK Events App
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-[#6E675C] hover:text-[#171614] dark:hover:text-white"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-sm text-[#3C3832] dark:text-[#D5D1C8] list-decimal list-inside">
                <li>Tap the <strong>Share</strong> button in Safari.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to launch full-screen like an app.</li>
              </ol>
            ) : (
              <div className="space-y-2 text-sm text-[#3C3832] dark:text-[#D5D1C8]">
                <p><strong>Android / Chrome:</strong> Tap the browser menu (⋮) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                <p><strong>Laptop / Desktop:</strong> Click the install icon in the browser address bar to run SK Events Pariwar standalone.</p>
                <p className="text-xs text-[#6E675C] dark:text-[#A39E93] pt-1">
                  This app is PWA &amp; Play Store TWA ready (standalone manifest, service worker, and maskable PNG icons configured).
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-lg bg-[#B88C1E] dark:bg-[#D5AA36] text-white dark:text-[#11100C] text-sm font-semibold py-2.5"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
