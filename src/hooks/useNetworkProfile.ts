import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

function getConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection;
}

function evaluateLowBandwidth(conn: NetworkInformationLike | undefined): boolean {
  if (!conn) return false;
  if (conn.saveData) return true;
  const type = conn.effectiveType;
  if (type === 'slow-2g' || type === '2g' || type === '3g') return true;
  if (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 1.5) {
    return true;
  }
  return false;
}

export interface NetworkProfile {
  isLowBandwidth: boolean;
  prefersReducedMotion: boolean;
  shouldReduceMotion: boolean;
  isLargeScreen: boolean;
}

/**
 * Detects slow connections (2G/3G/Save-Data), reduced-motion preference,
 * and viewport width so animations and image preloading stay fast and light.
 */
export function useNetworkProfile(): NetworkProfile {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isLowBandwidth, setIsLowBandwidth] = useState<boolean>(() =>
    evaluateLowBandwidth(getConnection()),
  );
  const [isLargeScreen, setIsLargeScreen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  useEffect(() => {
    const conn = getConnection();
    const updateConn = () => {
      const slow = evaluateLowBandwidth(conn);
      setIsLowBandwidth(slow);
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('low-bandwidth', slow);
      }
    };

    updateConn();
    conn?.addEventListener?.('change', updateConn);

    const onResize = () => {
      setIsLargeScreen(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      conn?.removeEventListener?.('change', updateConn);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return {
    isLowBandwidth,
    prefersReducedMotion,
    shouldReduceMotion: prefersReducedMotion || isLowBandwidth,
    isLargeScreen,
  };
}
