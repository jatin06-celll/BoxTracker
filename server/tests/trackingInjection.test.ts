import { describe, it, expect } from 'vitest';
import { injectTrackingIntoHtml } from '../src/modules/tracking/tracking.service.js';

describe('injectTrackingIntoHtml with independent open and link tracking toggles', () => {
  const html = '<p>Check <a href="https://example.com/docs">our docs</a></p>';
  const linkIdByUrl = new Map([['https://example.com/docs', 'lnk_abc123']]);
  const baseOpts = {
    trackingBaseUrl: 'https://track.example.com',
    openToken: 'tok_xyz789',
    linkIdByUrl
  };

  it('tracks both opens and link clicks when both are enabled', () => {
    const result = injectTrackingIntoHtml(html, { ...baseOpts, trackOpens: true, trackClicks: true });
    expect(result).toContain('https://track.example.com/t/c/tok_xyz789/lnk_abc123');
    expect(result).toContain('https://track.example.com/t/o/tok_xyz789');
  });

  it('tracks only opens when trackClicks is false', () => {
    const result = injectTrackingIntoHtml(html, { ...baseOpts, trackOpens: true, trackClicks: false });
    expect(result).toContain('href="https://example.com/docs"');
    expect(result).not.toContain('/t/c/');
    expect(result).toContain('https://track.example.com/t/o/tok_xyz789');
  });

  it('tracks only link clicks when trackOpens is false', () => {
    const result = injectTrackingIntoHtml(html, { ...baseOpts, trackOpens: false, trackClicks: true });
    expect(result).toContain('https://track.example.com/t/c/tok_xyz789/lnk_abc123');
    expect(result).not.toContain('/t/o/');
  });

  it('tracks neither when both are false', () => {
    const result = injectTrackingIntoHtml(html, { ...baseOpts, trackOpens: false, trackClicks: false });
    expect(result).toBe(html);
  });
});
