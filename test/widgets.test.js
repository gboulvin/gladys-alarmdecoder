import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { ALARM_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { flush, keypad, setup } from './helpers.js';

const widget = WIDGETS[ALARM_STATUS_WIDGET];
const get = (ctx, settings = {}) =>
  widget.get(ctx.gladys, { settings, language: 'en', units: 'metric', service: ctx.service });
const buttons = (content) => content.components.filter((c) => c.type === 'button');

test('the content is valid before the panel spoke, and offline', async () => {
  assert.deepEqual(validateWidgetContent(await get(setup())), []);
});

test('the content is valid in an alarm situation', async () => {
  const ctx = setup();
  ctx.client.up();
  ctx.client.line(keypad([1, 10, 11, 13]));
  ctx.client.line(keypad([1, 10, 11, 13], '008', 'FAULT 08 '));
  await flush();
  const content = await get(ctx, { controls: true });
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.ok(status.items.some((item) => item.color === 'danger'));
});

test('the buttons only show when the instance enables them', async () => {
  const ctx = setup();
  assert.equal(buttons(await get(ctx)).length, 0);
  assert.equal(buttons(await get(ctx, { controls: true })).length, 3);
});

test('every button action is handled and answers a toast', async () => {
  const ctx = setup();
  ctx.client.up();
  for (const { action } of buttons(await get(ctx, { controls: true }))) {
    const message = await widget.action(ctx.gladys, {
      actionKey: action.key,
      params: {},
      settings: { controls: true },
      service: ctx.service,
    });
    assert.ok(message.en.length <= 200);
  }
  assert.deepEqual(ctx.client.sent, ['12342', '12343', '12341']);
});

test('the actions are refused when the controls are off, unknown or unsent', async () => {
  const ctx = setup();
  const act = (actionKey, settings) =>
    widget.action(ctx.gladys, { actionKey, params: {}, settings, service: ctx.service });
  await assert.rejects(act('arm_away', {}), /disabled/);
  await assert.rejects(act('arm_away', { controls: true }), /refused/, 'not connected');
  await assert.rejects(act('bogus', { controls: true }), /Unknown/);
});

test('refreshWidgets asks the core to refresh every widget', () => {
  const { gladys } = setup();
  const asked = [];
  gladys.requestWidgetRefresh = (key) => asked.push(key);
  refreshWidgets(gladys);
  assert.deepEqual(asked, [ALARM_STATUS_WIDGET]);
});
