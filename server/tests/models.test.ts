import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { User, Email, Recipient } from '../src/models/index.js';
import { findOwnedById, findOwnedMany } from '../src/utils/tenantScope.js';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb
} from './helpers/testDb.js';

describe('Phase 03 — Domain Models & Tenant Isolation', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  it('enforces tenant ownership in findOwnedById and findOwnedList', async () => {
    const userA = await User.create({
      name: 'User A',
      email: 'usera@example.com',
      passwordHash: 'hashed-password-value'
    });
    const userB = await User.create({
      name: 'User B',
      email: 'userb@example.com',
      passwordHash: 'hashed-password-value'
    });

    const emailA = await Email.create({
      userId: userA._id,
      connectedAccountId: new mongoose.Types.ObjectId(),
      provider: 'gmail',
      subject: 'Private Email A',
      bodyHtml: '<p>Hello A</p>',
      bodyText: 'Hello A',
      status: 'sent'
    });

    await Recipient.create({
      userId: userA._id,
      emailId: emailA._id,
      recipientEmail: 'client@example.com',
      openToken: 'tok_' + new mongoose.Types.ObjectId().toString()
    });

    const ownedByA = await findOwnedById(Email, emailA._id, userA._id);
    expect(ownedByA).not.toBeNull();
    await expect(findOwnedById(Email, emailA._id, userB._id)).rejects.toThrow(/not found/i);

    const listB = await findOwnedMany(Email, userB._id);
    expect(listB).toHaveLength(0);
  });
});
