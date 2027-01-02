(() => {
  'use strict';
  const randomHex = (byteLength = 32) => {
    const size = Number(byteLength);
    if (!Number.isInteger(size) || size < 16 || size > 64) throw new Error('Share token length is invalid.');
    const bytes = new Uint8Array(size);
    crypto.getRandomValues(bytes);
    return [...bytes].map(value => value.toString(16).padStart(2, '0')).join('');
  };
  const sha256Hex = async value => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
    return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
  };
  const buildUrl = (base, parameter, token) => {
    const url = new URL(String(base), location.origin);
    url.searchParams.set(String(parameter), String(token));
    return url.href;
  };
  window.OneShareLinks = Object.freeze({ randomHex, sha256Hex, buildUrl });
})();