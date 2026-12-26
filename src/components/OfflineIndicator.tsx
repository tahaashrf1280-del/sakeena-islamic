import React, {useEffect, useState} from 'react';
import {WifiOff} from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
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
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 top-[calc(max(env(safe-area-inset-top,0px),12px)+4.25rem)] z-40 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-amber-500/35 bg-[#2A2010]/94 px-4 py-1.5 text-xs font-medium text-[#F5E0B0] shadow-lg backdrop-blur-sm"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>وضع عدم الاتصال · يتم عرض البيانات المحفوظة</span>
    </div>
  );
};
