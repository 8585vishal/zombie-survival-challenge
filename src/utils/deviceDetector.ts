import { useEffect, useState } from 'react';
import { GraphicsQuality } from '../types/game';

export type DeviceCategory = 'mobile' | 'tablet' | 'desktop';

export interface DeviceProfile {
  isTouchDevice: boolean;
  category: DeviceCategory;
  isPortrait: boolean;
  recommendedQuality: GraphicsQuality;
  lowEndHint: boolean;
}

export interface ViewportMetrics {
  width: number;
  height: number;
  isPortrait: boolean;
  isShortLandscape: boolean;
  isNarrow: boolean;
}

function getViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: 1280, height: 720 };
  const docEl = document.documentElement;
  const cw = docEl?.clientWidth || window.innerWidth;
  const ch = docEl?.clientHeight || window.innerHeight;
  const vv = window.visualViewport;
  return {
    width: Math.round(vv && vv.scale === 1 ? vv.width : cw),
    height: Math.round(vv && vv.scale === 1 ? vv.height : ch),
  };
}

export function getViewportMetrics(): ViewportMetrics {
  const { width, height } = getViewportSize();
  const mqPortrait =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(orientation: portrait)').matches;
  const isPortrait = height > width || (mqPortrait && height >= width);
  return {
    width,
    height,
    isPortrait,
    isShortLandscape: !isPortrait && height < 430,
    isNarrow: width < 700,
  };
}

export function useViewportMetrics(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(() => getViewportMetrics());

  useEffect(() => {
    let rafId = 0;
    const sync = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setMetrics(getViewportMetrics());
      });
    };

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.addEventListener('pageshow', sync);
    document.addEventListener('fullscreenchange', sync);
    window.visualViewport?.addEventListener('resize', sync);
    const mq = window.matchMedia?.('(orientation: portrait)');
    mq?.addEventListener?.('change', sync);

    // Re-sync after initial browser address bar / viewport layout settles on cold load
    sync();
    const t1 = window.setTimeout(sync, 120);
    const t2 = window.setTimeout(sync, 360);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.removeEventListener('pageshow', sync);
      document.removeEventListener('fullscreenchange', sync);
      window.visualViewport?.removeEventListener('resize', sync);
      mq?.removeEventListener?.('change', sync);
    };
  }, []);

  return metrics;
}

export function detectDeviceProfile(): DeviceProfile {
  if (typeof window === 'undefined') {
    return {
      isTouchDevice: false,
      category: 'desktop',
      isPortrait: false,
      recommendedQuality: 'high',
      lowEndHint: false,
    };
  }

  const hasTouch =
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const fineHoverMouse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: fine) and (hover: hover)').matches;
  const mobileUA =
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(navigator.userAgent);

  // Use device capability + UA rather than treating narrow desktop windows as mobile
  const isTouchPrimary = coarsePointer || mobileUA || (hasTouch && !fineHoverMouse);

  const { width: w, height: h } = getViewportSize();
  const minDim = Math.min(w, h);

  let category: DeviceCategory = 'desktop';
  if (isTouchPrimary) {
    category = minDim < 620 ? 'mobile' : 'tablet';
  }

  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? 4 : 4;
  const mem =
    typeof navigator !== 'undefined'
      ? ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4)
      : 4;
  const lowEndHint = category === 'mobile' || cores <= 4 || mem <= 4;

  let recommendedQuality: GraphicsQuality = 'high';
  if (category === 'mobile') {
    recommendedQuality = lowEndHint ? 'low' : 'medium';
  } else if (category === 'tablet') {
    recommendedQuality = 'medium';
  }

  return {
    isTouchDevice: isTouchPrimary,
    category,
    isPortrait: h > w,
    recommendedQuality,
    lowEndHint,
  };
}

export async function tryLockLandscape(): Promise<boolean> {
  try {
    const orientation = (
      screen as Screen & { orientation?: { lock?: (mode: string) => Promise<void> } }
    ).orientation;
    if (orientation?.lock) {
      await orientation.lock('landscape');
      return true;
    }
  } catch {
    // Orientation lock is unsupported or rejected in many mobile browsers
  }
  return false;
}

export async function requestAppFullscreen(): Promise<boolean> {
  try {
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void>;
      webkitFullscreenElement?: Element | null;
    };
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    const isFs = Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
    if (!isFs) {
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      return true;
    } else {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      return false;
    }
  } catch {
    return false;
  }
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
}

/**
 * Must be called from a real user interaction (click/tap). Attempts fullscreen
 * and landscape orientation lock cleanly while ignoring unsupported rejections.
 */
export async function requestEnterLandscapeFullscreen(): Promise<boolean> {
  let enteredFs = isFullscreenActive();
  if (!enteredFs) {
    enteredFs = await requestAppFullscreen();
  }
  await tryLockLandscape();
  return enteredFs;
}
