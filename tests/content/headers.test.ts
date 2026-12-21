import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8'));

describe('security headers', () => {
  const sentBy = (rule: { headers: { key: string; value: string }[] }) => Object.fromEntries(rule.headers.map(({ key, value }) => [key, value]));
  // The two inner pages of the ScheduleScoop demo are shown in frames by the demo's own page.
  const FRAMED = 'projects/schedule-scoop/ext/';

  it('are sent with every address, and are exactly these', () => {
    expect(headers.length).toBe(2);
    expect(headers[0].source).toBe(`/((?!${FRAMED}).*)`);
    const sent = sentBy(headers[0]);
    expect(sent).toEqual({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Strict-Transport-Security': 'max-age=63072000',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
  });

  it('the pages one demo shows in frames may be framed by this site only, and get every other header unchanged', () => {
    expect(headers[1].source).toBe(`/${FRAMED}(.*)`);
    expect(sentBy(headers[1])).toEqual({ ...sentBy(headers[0]), 'X-Frame-Options': 'SAMEORIGIN' });
    // Between them the two rules cover every address, and no address gets both.
    const [rest, framed] = headers.map((rule: { source: string }) => new RegExp(`^${rule.source}$`));
    for (const path of ['/', '/projects/schedule-scoop', '/projects/schedule-scoop/demo.js', `/${FRAMED}popup.html`, '/api/contact/token']) {
      expect(Number(rest.test(path)) + Number(framed.test(path)), path).toBe(1);
    }
    expect(framed.test(`/${FRAMED}popup.html`)).toBe(true);
    expect(framed.test('/projects/schedule-scoop')).toBe(false);
  });
});

describe('redirects', () => {
  it('the folder addresses with a trailing slash lead to their section of the home page', () => {
    const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8'));
    expect(redirects).toEqual([
      { source: '/projects/', destination: '/#projects', permanent: true },
      { source: '/playground/', destination: '/#playground', permanent: true },
    ]);
  });
});
