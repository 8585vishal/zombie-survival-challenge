import { GraphicsQuality } from '../types/game';

export type DeviceCategory = 'mobile' | 'tablet' | 'desktop';

export interface DeviceProfile {
  isTouchDevice: boolean;
  category: DeviceCategory;
  isPortrait: boolean;
  recommendedQuality: GraphicsQuality;
  lowEndHint: boolean;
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
  const w = window.innerWidth;
  const h = window.innerHeight;
  const minDim = Math.min(w, h);
  const maxDim = Math.max(w, h);

  let category: DeviceCategory = 'desktop';
  if (hasTouch || maxDim <= 1024) {
    category = minDim < 620 ? 'mobile' : 'tablet';
  }

  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? 4 : 4;
  const mem = typeof navigator !== 'undefined' ? ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4) : 4;
  const lowEndHint = category === 'mobile' || cores <= 4 || mem <= 4;

  let recommendedQuality: GraphicsQuality = 'high';
  if (category === 'mobile') {
    recommendedQuality = lowEndHint ? 'low' : 'medium';
  } else if (category === 'tablet') {
    recommendedQuality = 'medium';
  }

  return {
    isTouchDevice: hasTouch,
    category,
    isPortrait: h > w,
    recommendedQuality,
    lowEndHint,
  };
}

export async function requestAppFullscreen(): Promise<boolean> {
  try {
    const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> };
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
    if (!document.fullscreenElement) {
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
