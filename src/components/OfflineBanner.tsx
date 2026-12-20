import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="no-print fixed top-16 left-4 right-4 sm:left-auto sm:right-6 z-40 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-[#231a0b] text-amber-900 dark:text-amber-200 px-3.5 py-2 text-xs font-medium shadow-md max-w-sm ml-auto">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Showing saved data.</span>
    </div>
  );
}
