import assert from 'node:assert/strict';
import test from 'node:test';
import { canSendDraft, classifySupportQuery, redactSensitiveContent, routeSupportQuery } from './aditi-router.js';

test('classifies support intent and assigns urgent priority to missing payments', () => {
  const result = classifySupportQuery('My UPI payment is missing from my transaction history');
  assert.equal(result.category, 'transaction');
  assert.equal(result.priority, 'urgent');
});

test('routes security requests to a priority queue and never auto-sends', () => {
  const result = routeSupportQuery('I do not recognize this login on a new device', { id: 'T-2001', user: 'Riya Singh' });
  assert.equal(result.ticket.category, 'security');
  assert.equal(result.routing.queue, 'priority-security-or-transactions');
  assert.equal(result.routing.autoSend, false);
  assert.equal(result.routing.requiresOwnerApproval, true);
});

test('redacts credentials and card numbers before drafting', () => {
  const result = routeSupportQuery('My password is secret123 and card 4111111111111111 is missing', { id: 'T-2002' });
  assert.doesNotMatch(result.ticket.message, /secret123|4111111111111111/);
  assert.match(result.ticket.message, /redacted/);
  assert.equal(redactSensitiveContent('otp: 123456'), '[redacted credential]');
});

test('only the approving owner identity can send an approved draft', () => {
  assert.equal(canSendDraft({ status: 'approved', approvedBy: 'owner-1' }, 'owner-1'), true);
  assert.equal(canSendDraft({ status: 'approved', approvedBy: 'owner-2' }, 'owner-1'), false);
  assert.equal(canSendDraft({ status: 'pending', approvedBy: 'owner-1' }, 'owner-1'), false);
  assert.equal(canSendDraft({ status: 'rejected', approvedBy: 'owner-1' }, 'owner-1'), false);
});
