import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedAppOrigin } from './auth.js';

function mockReq(headers) {
  return { get: (name) => headers[name] ?? headers[name.toLowerCase()] };
}

describe('isAllowedAppOrigin', () => {
  const allowed = 'https://app.example.com,http://localhost:5173';

  it('accepts matching Origin header', () => {
    const req = mockReq({ Origin: 'https://app.example.com' });
    assert.equal(isAllowedAppOrigin(req, allowed), true);
  });

  it('accepts matching Referer origin', () => {
    const req = mockReq({ Referer: 'https://app.example.com/gallery?x=1' });
    assert.equal(isAllowedAppOrigin(req, allowed), true);
  });

  it('rejects referer prefix spoof (https://allowed.evil.com)', () => {
    const req = mockReq({ Referer: 'https://app.example.com.evil.com/phish' });
    assert.equal(isAllowedAppOrigin(req, allowed), false);
  });

  it('rejects missing origin and referer', () => {
    const req = mockReq({});
    assert.equal(isAllowedAppOrigin(req, allowed), false);
  });
});