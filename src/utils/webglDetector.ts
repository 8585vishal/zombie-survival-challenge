export interface WebGLCheckResult {
  supported: boolean;
  version: 'webgl2' | 'webgl' | null;
  reason?: string;
}

export function checkWebGLSupport(): WebGLCheckResult {
  if (typeof document === 'undefined') {
    return { supported: true, version: 'webgl2' };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
    if (gl2) {
      return { supported: true, version: 'webgl2' };
    }
    const gl1 =
      canvas.getContext('webgl') ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    if (gl1) {
      return { supported: true, version: 'webgl' };
    }
    return {
      supported: false,
      version: null,
      reason: 'WebGL is disabled or unsupported in this browser or device.',
    };
  } catch {
    return {
      supported: false,
      version: null,
      reason: 'Unable to initialize graphics hardware context.',
    };
  }
}
