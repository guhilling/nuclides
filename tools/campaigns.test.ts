import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';
import { AREAS } from '../src/content/areas.ts';

const folder = 'deployment/aws-tofu/site';
const campaigns = JSON.parse(readFileSync(`${folder}/campaigns.json`, 'utf8')) as Record<string, string>;

interface Answer {
  uri?: string;
  statusCode?: number;
  headers?: Record<string, { value: string }>;
}
/** The function as CloudFront runs it: a script, with the list in front of it. */
function answer(uri: string): Answer {
  const script: { handler?: (event: object) => Answer } = {};
  runInNewContext(`var CAMPAIGNS = ${JSON.stringify(campaigns)};\n${readFileSync(`${folder}/functions/viewer-request.js`, 'utf8')}`, script);
  return script.handler!({ request: { uri } });
}

it.each(['/k/gold', '/k/gold/'])('leads %s to its page, and lets nobody keep the answer', (uri) => {
  const { statusCode, headers } = answer(uri);
  expect(statusCode).toBe(302);
  expect(headers!.location!.value).toBe(campaigns.gold);
  expect(headers!['cache-control']!.value).toBe('no-store');
});

it.each(['/', '/nerd', '/k/', '/k/other', '/k/constructor', '/k/gold/x', '/assets/k/gold'])('lets %s pass', (uri) => {
  expect(answer(uri)).toEqual({ uri });
});

it.each(Object.entries(campaigns))('leads the campaign %s to something that exists', (name, target) => {
  // Also what the dashboard counts (guhilling/monitoring).
  expect(name).toMatch(/^[a-z0-9-]+$/);
  expect(answer(`/k/${name}`).headers!.location!.value).toBe(target);
  // On this site only.
  const url = new URL(target, 'https://nuclides.hilling.it');
  expect(url.origin).toBe('https://nuclides.hilling.it');
  expect(['/', '/nerd']).toContain(url.pathname);
  const area = url.searchParams.get('area');
  if (area) expect(AREAS.map(({ id }) => id)).toContain(area);
});
