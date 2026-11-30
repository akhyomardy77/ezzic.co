import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './auth';

test('hashPassword and verifyPassword authenticate valid credentials and reject wrong ones', () => {
  const hashed = hashPassword('EzzicSecure!2026');
  assert.equal(hashed.includes(':'), true);
  assert.equal(verifyPassword('EzzicSecure!2026', hashed), true);
  assert.equal(verifyPassword('WrongPassword', hashed), false);
});

test('signSessionToken and verifySessionToken reject tampered and expired tokens', () => {
  const token = signSessionToken({
    userId: 'usr-1',
    email: 'admin@ezzic.id',
    name: 'Admin EZZIC',
    role: 'admin',
  });
  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified.role, 'admin');
  assert.equal(verified.email, 'admin@ezzic.id');

  const tampered = `${token.slice(0, -3)}xxx`;
  assert.equal(verifySessionToken(tampered), null);

  const expired = signSessionToken(
    { userId: 'usr-1', email: 'a@b.com', name: 'Test', role: 'customer' },
    -10
  );
  assert.equal(verifySessionToken(expired), null);
});
