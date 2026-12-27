import { describe, it, expect } from 'vitest';
import { classifyTrackingRequest } from '../src/modules/tracking/trackingClassifier.js';

describe('Tracking request classifier (false-open prevention)', () => {
  it('classifies immediate pixel hits within 30s of send as bot_or_scanner', () => {
    const sentAt = new Date('2026-12-27T08:00:00.000Z');
    const occurredAt = new Date('2026-12-27T08:00:25.000Z');

    const res = classifyTrackingRequest({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      eventType: 'open',
      sentAt,
      occurredAt
    });

    expect(res.classification).toBe('bot_or_scanner');
  });

  it('classifies Gmail, Yahoo, and Apple MPP image proxies as proxy_or_mpp', () => {
    const sentAt = new Date('2026-12-27T08:00:00.000Z');
    const occurredAt = new Date('2026-12-27T08:05:00.000Z');

    expect(
      classifyTrackingRequest({
        userAgent: 'Mozilla/5.0 (Windows NT 5.1; rv:11.0) Gecko Firefox/11.0 (via ggpht.com GoogleImageProxy)',
        sentAt,
        occurredAt
      }).classification
    ).toBe('proxy_or_mpp');

    expect(
      classifyTrackingRequest({
        userAgent: 'Mozilla/5.0',
        sentAt,
        occurredAt
      }).classification
    ).toBe('proxy_or_mpp');

    expect(
      classifyTrackingRequest({
        userAgent: 'AppleMail/16.0',
        sentAt,
        occurredAt
      }).classification
    ).toBe('proxy_or_mpp');
  });

  it('classifies HEAD requests and security scanners as bot_or_scanner', () => {
    expect(classifyTrackingRequest({ method: 'HEAD', userAgent: 'Mozilla/5.0' }).classification).toBe(
      'bot_or_scanner'
    );
    expect(classifyTrackingRequest({ userAgent: 'Barracuda/1.0' }).classification).toBe(
      'bot_or_scanner'
    );
  });

  it('classifies standard browser requests after 30s as likely_human', () => {
    const sentAt = new Date('2026-12-27T08:00:00.000Z');
    const occurredAt = new Date('2026-12-27T08:01:00.000Z');

    const res = classifyTrackingRequest({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0',
      eventType: 'open',
      sentAt,
      occurredAt
    });

    expect(res.classification).toBe('likely_human');
  });
});
