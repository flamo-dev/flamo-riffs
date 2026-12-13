// Shared resource URLs from the Studio 26.1211.01 component export.
export const runtimePath = '/common/flamo-runtime/index.es.js?v=f6aae555f2a9118c42ba5dff07904c6e6f588bd5a105f2a246fd38f74c5d0792';
export const viewportPath = '/common/component-viewport.js?v=2422d4da6065ff4fedf2c98c0c721f0fb9cb6e546389c6a6448a00c0f7d6dd51';
export const FLAMO_CDN_URLS = {
  runtime: new URL(runtimePath, import.meta.url).href,
  viewport: new URL(viewportPath, import.meta.url).href,
};
