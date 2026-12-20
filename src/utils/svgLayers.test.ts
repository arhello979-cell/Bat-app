import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BATSHIELD_SVG,
  extractTopLevelGroups,
  recolorSvgLayer,
  reorderSvgLayer,
  setLayerVisibility,
  updateSvgTextContent,
} from './svgLayers';

test('extractTopLevelGroups parses all layers and text elements from default schematic', () => {
  const { layers, texts } = extractTopLevelGroups(DEFAULT_BATSHIELD_SVG);
  assert.equal(layers.length, 6);
  assert.equal(layers[0].id, 'layer_grid');
  assert.equal(layers[3].id, 'layer_bimetallic');
  assert.ok(texts.length >= 10);
});

test('setLayerVisibility toggles display="none" cleanly', () => {
  const hidden = setLayerVisibility(DEFAULT_BATSHIELD_SVG, 'layer_bimetallic', false);
  const parsedHidden = extractTopLevelGroups(hidden);
  assert.equal(parsedHidden.layers.find((l) => l.id === 'layer_bimetallic')?.visible, false);

  const restored = setLayerVisibility(hidden, 'layer_bimetallic', true);
  const parsedRestored = extractTopLevelGroups(restored);
  assert.equal(parsedRestored.layers.find((l) => l.id === 'layer_bimetallic')?.visible, true);
});

test('reorderSvgLayer moves a layer up and down accurately', () => {
  const movedUp = reorderSvgLayer(DEFAULT_BATSHIELD_SVG, 'layer_bimetallic', 'up');
  const ids = extractTopLevelGroups(movedUp).layers.map((l) => l.id);
  assert.equal(ids[2], 'layer_bimetallic');
  assert.equal(ids[3], 'layer_relay_cutoff');
});

test('updateSvgTextContent and recolorSvgLayer modify SVG cleanly', () => {
  const edited = updateSvgTextContent(DEFAULT_BATSHIELD_SVG, 1, 'CUSTOM CHARGER');
  const { texts } = extractTopLevelGroups(edited);
  assert.equal(texts[1].text, 'CUSTOM CHARGER');

  const recolored = recolorSvgLayer(edited, 'layer_bimetallic', '#EF4444', '#22C55E');
  const bimetallic = extractTopLevelGroups(recolored).layers.find((l) => l.id === 'layer_bimetallic');
  assert.equal(bimetallic?.primaryColor, '#22C55E');
});
