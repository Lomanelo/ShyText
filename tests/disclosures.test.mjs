import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { PRIVACY_POLICY_TEXT, TERMS_OF_SERVICE_TEXT } from '../src/lib/legal.ts';
import { MINIMUM_AGE } from '../utils/birth-date.ts';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const normalize = (text) => text.replace(/\s+/g, ' ').trim();

test('static privacy and terms match the text in the app', () => {
  for (const [page, text] of [['privacy', PRIVACY_POLICY_TEXT], ['terms', TERMS_OF_SERVICE_TEXT]]) {
    const body = read(`../public/${page}.html`).split('</h1>')[1].split('<p><a href="/')[0];
    const visible = body.replace(/<li>/g, '- ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
    assert.equal(normalize(visible), normalize(text));
    assert.match(text, /Netlify.*Serper/);
    assert.doesNotMatch(text, /only on-device|manual place entry|17\+|at least 17/);
  }
  assert.ok(PRIVACY_POLICY_TEXT.includes(`${MINIMUM_AGE}+`));
  assert.ok(TERMS_OF_SERVICE_TEXT.includes(`at least ${MINIMUM_AGE}`));
});

test('each supported locale discloses age and off-device search and previews the SMS destination', () => {
  const { expo } = JSON.parse(read('../app.json'));
  const plugin = expo.plugins.find(item => item[0] === 'expo-location')[1];
  for (const [locale, file] of Object.entries(expo.locales)) {
    const messages = JSON.parse(read(`../locales/${locale}.json`));
    const native = JSON.parse(read(`../${file}`)).ios.NSLocationWhenInUseUsageDescription;
    assert.ok(messages.auth.legalByContinuing.includes(String(MINIMUM_AGE)), locale);
    assert.match(messages.auth.sendTo, /\{\{phone\}\}/, locale);
    assert.ok(messages.venue.refreshFailed, locale);
    for (const text of [native, messages.location.body, messages.privacy.p2]) {
      assert.match(text, /Netlify.*Serper/, locale);
    }
    if (locale === 'en') {
      assert.equal(native, plugin.locationWhenInUsePermission);
      assert.equal(native, expo.ios.infoPlist.NSLocationWhenInUseUsageDescription);
    }
  }
});

const website = '../../shytext.com/src/';
test('the separate marketing site uses the same policies and minimum age', {
  skip: !existsSync(new URL(website, import.meta.url)) && 'Check out shytext.com next to ShyText for this check',
}, () => {
  const site = read(`${website}legal.ts`);
  assert.ok(site.includes(PRIVACY_POLICY_TEXT), 'Sync the website privacy policy');
  assert.ok(site.includes(TERMS_OF_SERVICE_TEXT), 'Sync the website terms');
  assert.ok(read(`${website}components/Hero.tsx`).includes(`${MINIMUM_AGE}+`));
});
