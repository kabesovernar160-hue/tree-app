import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { validateInitData } from './initData';

const TOKEN = '123:abc';

function sign(fields: Record<string, string>, token = TOKEN): string {
  const dcs = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  const hash = createHmac('sha256', secret).update(dcs).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}

const now = 1_700_000_000;
const fields = { auth_date: String(now), query_id: 'q', user: JSON.stringify({ id: 42, first_name: 'Ann' }) };

describe('validateInitData', () => {
  it('accepts valid data', () => {
    expect(validateInitData(sign(fields), TOKEN, now)?.id).toBe(42);
  });
  it('rejects tampered data', () => {
    const tampered = sign(fields).replace('42', '43');
    expect(validateInitData(tampered, TOKEN, now)).toBeNull();
  });
  it('rejects wrong token', () => {
    expect(validateInitData(sign(fields, 'other'), TOKEN, now)).toBeNull();
  });
  it('rejects expired data', () => {
    expect(validateInitData(sign(fields), TOKEN, now + 25 * 3600)).toBeNull();
  });
});
