/* Regra de indexação no Google (src/config.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteIndexavel } from '../src/config.ts';

test('produção na Vercel: indexável', () => {
  assert.equal(siteIndexavel({ VERCEL_ENV: 'production' }), true);
});

test('prévia de PR na Vercel: não indexável', () => {
  assert.equal(siteIndexavel({ VERCEL_ENV: 'preview' }), false);
  assert.equal(siteIndexavel({ VERCEL_ENV: 'development' }), false);
});

test('fora da Vercel (build local e CI): indexável, igual à produção', () => {
  assert.equal(siteIndexavel({}), true);
});

test('SITE_INDEXAVEL força o valor', () => {
  assert.equal(siteIndexavel({ VERCEL_ENV: 'production', SITE_INDEXAVEL: 'false' }), false);
  assert.equal(siteIndexavel({ VERCEL_ENV: 'preview', SITE_INDEXAVEL: 'true' }), true);
});
