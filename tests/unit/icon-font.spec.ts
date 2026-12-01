import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('shares the pending native load and sends only a URL to WeChat', async () => {
  let loaded!: () => void;
  const loadFontFace = vi.fn(options => { loaded = options.success; });
  vi.stubGlobal('wx', { loadFontFace });
  const { initLkIconsFont, iconFontState } = await import('../../src/uni_modules/lucky-ui/utils/init-lk-icons');
  const options = { source: 'base64', data: 'Y Q==' } as const;
  const first = initLkIconsFont(options);
  expect(initLkIconsFont(options)).toBe(first);
  expect(iconFontState.value).toBe('loading');
  expect(loadFontFace).toHaveBeenCalledWith(expect.objectContaining({
    source: 'url("data:font/woff;base64,YQ==")', global: true,
  }));
  loaded();
  await first;
  await initLkIconsFont(options);
  expect(iconFontState.value).toBe('ready');
  expect(loadFontFace).toHaveBeenCalledTimes(1);
});

it('retries global registration after a page-local fallback', async () => {
  const loadFontFace = vi.fn()
    .mockImplementationOnce(options => options.fail({}))
    .mockImplementation(options => options.success());
  vi.stubGlobal('wx', { loadFontFace });
  vi.stubGlobal('getCurrentPages', () => [{}]);
  const { initLkIconsFont } = await import('../../src/uni_modules/lucky-ui/utils/init-lk-icons');
  const options = { source: 'cdn', url: 'https://example.com/icons.woff' } as const;
  await initLkIconsFont(options);
  await initLkIconsFont(options);
  expect(loadFontFace.mock.calls.map(([args]) => args.global)).toEqual([true, undefined, true]);
});
