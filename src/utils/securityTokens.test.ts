import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import path from 'node:path';
import test from 'node:test';
import {
  createDownloadToken,
  resolveSafeChildPath,
  verifyDownloadToken,
  verifyStripeWebhookSignature,
} from './securityTokens';

const TEST_SECRET = 'test-signing-secret-for-unit-tests-only-123456';

test('download token signs and verifies cleanly, rejects tampering and expiry', () => {
  const { token, exp } = createDownloadToken('DG-ABCDEF12', 'obsidian-drum-vault', TEST_SECRET, 300);

  assert.equal(verifyDownloadToken('DG-ABCDEF12', 'obsidian-drum-vault', token, exp, TEST_SECRET).valid, true);
  assert.equal(verifyDownloadToken('DG-ABCDEF12', 'other-product', token, exp, TEST_SECRET).valid, false);
  assert.equal(verifyDownloadToken('DG-ABCDEF12', 'obsidian-drum-vault', token.slice(0, -1) + (token.endsWith('0') ? '1' : '0'), exp, TEST_SECRET).valid, false);
  assert.equal(verifyDownloadToken('DG-ABCDEF12', 'obsidian-drum-vault', token, exp, TEST_SECRET, exp + 10).valid, false);
});

test('resolveSafeChildPath prevents directory traversal attacks', () => {
  const base = path.resolve('/tmp/storage/private');
  assert.equal(resolveSafeChildPath(base, '../secret.env'), null);
  assert.equal(resolveSafeChildPath(base, '../../etc/passwd'), null);
  assert.equal(resolveSafeChildPath(base, 'sub/file.zip'), null);
  assert.equal(resolveSafeChildPath(base, 'obsidian-drum-vault.zip'), path.resolve(base, 'obsidian-drum-vault.zip'));
});

test('verifyStripeWebhookSignature accepts valid HMAC-SHA256 signature and rejects tampered body', () => {
  const secret = 'whsec_test_123456789';
  const payload = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });
  const ts = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac('sha256', secret).update(`${ts}.${payload}`).digest('hex');

  assert.equal(verifyStripeWebhookSignature(payload, `t=${ts},v1=${sig}`, secret), true);
  assert.equal(verifyStripeWebhookSignature(payload + ' ', `t=${ts},v1=${sig}`, secret), false);
  assert.equal(verifyStripeWebhookSignature(payload, `t=${ts - 600},v1=${sig}`, secret), false);
});
