import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatTemplate,
  getCategoryLabel,
  getHotspotCopy,
  getPillarCopy,
  getPresetLabel,
  getTranslationBundle,
  LANGUAGE_OPTIONS,
  resolveSupportedLang,
  TRANSLATIONS,
} from './translations.ts';

test('supports exactly en, bn, and hi language options', () => {
  assert.deepEqual(
    LANGUAGE_OPTIONS.map((o) => o.code),
    ['en', 'bn', 'hi']
  );
  assert.deepEqual(
    LANGUAGE_OPTIONS.map((o) => o.nativeLabel),
    ['EN', 'বাংলা', 'हिन्दी']
  );
  assert.equal(resolveSupportedLang('bn'), 'bn');
  assert.equal(resolveSupportedLang('hi'), 'hi');
  assert.equal(resolveSupportedLang('en'), 'en');
  assert.equal(resolveSupportedLang('fr'), 'en');
  assert.equal(resolveSupportedLang(null), 'en');
});

test('all presets, hotspots, categories, and 10 pillars exist in en, bn, and hi', () => {
  const en = TRANSLATIONS.en;
  const presetIds = Object.keys(en.stage3.presets);
  const hotspotIds = Object.keys(en.stage3.hotspots);
  const categories = Object.keys(en.stage5.categories) as Array<keyof typeof en.stage5.categories>;

  for (const lang of ['en', 'bn', 'hi'] as const) {
    const bundle = getTranslationBundle(lang);
    assert.ok(bundle.stage1.tagline.trim().length > 0);
    assert.ok(bundle.stage2.question.trim().length > 0);
    assert.ok(bundle.stage4.armedCue.trim().length > 0);
    assert.ok(bundle.stage5.title.trim().length > 0);

    for (const pid of presetIds) {
      assert.ok(bundle.stage3.presets[pid]?.trim().length > 0, `${lang} missing preset ${pid}`);
    }

    for (const hid of hotspotIds) {
      const hs = bundle.stage3.hotspots[hid];
      assert.ok(hs?.title?.trim().length > 0, `${lang} missing hotspot title ${hid}`);
      assert.ok(hs?.detail?.trim().length > 0, `${lang} missing hotspot detail ${hid}`);
      const enHs = en.stage3.hotspots[hid];
      if (enHs.decisions) {
        assert.equal(hs.decisions?.length, enHs.decisions.length, `${lang} decisions count mismatch for ${hid}`);
      }
    }

    for (const cat of categories) {
      assert.ok(bundle.stage5.categories[cat]?.trim().length > 0, `${lang} missing category ${cat}`);
    }

    for (let id = 1; id <= 10; id += 1) {
      const p = bundle.stage5.pillars[id];
      assert.ok(p?.heading?.trim().length > 0, `${lang} missing pillar heading ${id}`);
      assert.ok(p?.body?.trim().length > 0, `${lang} missing pillar body ${id}`);
    }
  }
});

test('preserves brand names and author credits across all languages', () => {
  for (const lang of ['en', 'bn', 'hi'] as const) {
    const bundle = getTranslationBundle(lang);
    assert.match(bundle.stage3.presets.shield, /B\.A\.T\.S\.H\.I\.E\.L\.D\./);
    assert.match(bundle.stage4.coreBadge, /B\.A\.T\.S\.H\.I\.E\.L\.D\./);
    const credits = bundle.stage5.pillars[10];
    assert.match(credits.heading, /BatShield/);
    assert.match(credits.body, /Priyangshu Mahato & Aritra Gupta/);
    assert.equal(credits.creditsMeta?.creators, 'Priyangshu Mahato & Aritra Gupta');
    assert.equal(credits.creditsMeta?.project, 'Project BatShield / B.A.T.S.H.I.E.L.D.');
  }
});

test('helpers fall back cleanly to English for unknown keys and format templates', () => {
  assert.equal(getPresetLabel('bn', 'nonexistent-preset'), 'nonexistent-preset');
  assert.equal(getHotspotCopy('hi', 'nonexistent-hotspot').title, 'nonexistent-hotspot');
  assert.equal(getPillarCopy('bn', 999).heading, '');
  assert.equal(getCategoryLabel('hi', 'CREDITS'), TRANSLATIONS.hi.stage5.categories.CREDITS);
  assert.equal(
    formatTemplate(TRANSLATIONS.en.stage4.dwellingTemplate, { seconds: '1.4' }),
    'Keep scrolling down to open Core Portal · 1.4s'
  );
  assert.equal(
    formatTemplate(TRANSLATIONS.bn.stage5.goToPillarTemplate, { id: 3, heading: 'Test' }),
    'স্তম্ভ 3-এ যান: Test'
  );
});
