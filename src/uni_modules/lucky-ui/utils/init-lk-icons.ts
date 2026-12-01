import { ref } from 'vue';

// Idle also supports apps that load their own copy of the font.
export const iconFontState = ref<'idle' | 'loading' | 'ready' | 'failed'>('idle');

export type InitFontOptions =
  | { source: 'cdn'; url: string }
  | { source: 'base64'; data: string; format?: 'woff' | 'truetype' };

let globallyLoaded = false;
let pending: Promise<void> | undefined;

type FontFaceOptions = {
  family: string;
  source: string;
  global?: boolean;
  success: () => void;
  fail: (error: unknown) => void;
};

type FontApi = { loadFontFace: (options: FontFaceOptions) => void };
declare const wx: FontApi;

async function waitForPageReady(): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    try {
      if (typeof getCurrentPages === 'function' && getCurrentPages()?.length) return;
    } catch {
      // Some hosts expose the page API before the first page exists.
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
}

function injectFont(api: FontApi, source: string, global: boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    api.loadFontFace({
      family: 'lk-icons',
      source,
      ...(global ? { global: true } : {}),
      success: resolve,
      fail: reject,
    });
  });
}

async function loadFont(opt: InitFontOptions) {
  const mime = opt.source === 'base64' && opt.format === 'truetype' ? 'font/ttf' : 'font/woff';
  const url = opt.source === 'cdn' ? opt.url : `data:${mime};base64,${opt.data.replace(/\s/g, '')}`;
  const source = `url("${url}")`;
  let native: FontApi | undefined;
  // #ifdef MP-WEIXIN
  if (typeof wx !== 'undefined' && typeof wx.loadFontFace === 'function') native = wx;
  // #endif
  const api = native ?? uni;
  try {
    // #ifndef H5
    if (!native) await waitForPageReady();
    // #endif
    await injectFont(api, source, true);
    globallyLoaded = true;
    iconFontState.value = 'ready';
  } catch {
    // #ifndef H5
    try {
      await waitForPageReady();
      await injectFont(api, source, false);
      // Other pages can still retry global registration.
      iconFontState.value = 'ready';
      return;
    } catch {
      // Report the failure once, below.
    }
    // #endif
    iconFontState.value = 'failed';
    // Native errors can include the complete Base64 font.
    console.warn('[lk-icons] font load failed');
  }
}

export function initLkIconsFont(opt: InitFontOptions): Promise<void> {
  if (globallyLoaded) return Promise.resolve();
  if (!pending) {
    iconFontState.value = 'loading';
    pending = loadFont(opt).finally(() => {
      pending = undefined;
    });
  }
  return pending;
}
