import { expect, test } from '@playwright/test';
import saved from '../src/registry/saved.json' with { type: 'json' };

const studies = saved.studies as { protocolSection: { identificationModule: { nctId: string } } }[];

test('the example goes from a reading to a message with a detail kept private', async ({ page }) => {
  await page.goto('/?example&lang=en&theme=light');
  await expect(page.getByText('Every statement is traced to the record.')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.statement')).toHaveCount(7);
  await expect(page.locator('.record mark')).toHaveCount(7);

  await page.getByRole('button', { name: /dose has to be steady/ }).click();
  await expect(page.locator('.record mark.lit')).toHaveText(/must be stable for at least 3 months/);
  await expect(page.locator('.record mark.lit')).toBeInViewport();
  await expect(page.locator('.thread path')).toHaveAttribute('d', /^M/);

  await page.getByRole('button', { name: 'Write to the study team' }).click();
  await page.getByRole('button', { name: 'Strike out: Medication' }).click();
  // The panes scroll, never the page around them.
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
  await page.getByRole('button', { name: 'Use this message' }).click();
  await expect(page.getByText('Your message is ready')).toBeVisible();
  await expect(page.locator('.message pre')).toContainText('I am 34 years old.');
  await expect(page.locator('.message pre')).not.toContainText('propranolol');
  await expect(page.getByRole('link', { name: 'Open in my email app' })).not.toHaveAttribute('href', /propranolol/);
});

test('search works with no account, and a connected wallet reads the study with its quotes checked', async ({ page }) => {
  await page.route('https://clinicaltrials.gov/api/v2/studies?**', (route) => route.fulfill({
    json: { totalCount: saved.total, studies }, headers: { 'access-control-allow-origin': '*' },
  }));
  await page.route('https://clinicaltrials.gov/api/v2/studies/NCT*', (route) => route.fulfill({
    json: studies.find((study) => route.request().url().endsWith(study.protocolSection.identificationModule.nctId)),
    headers: { 'access-control-allow-origin': '*' },
  }));
  // A stand-in for AI Wallet, as the SDK's own tests play it. Its first reading has a wrong quote.
  await page.addInitScript(() => {
    const link = { connected: true, providerName: 'Claude', model: 'claude-test' };
    let allowed = sessionStorage.getItem('approved') === 'yes';
    const id = 'NCT06641466';
    const good = { kind: 'fits', plain: 'You need a year of migraines.', quote: 'A minimum 1-year history of migraine' };
    const wrong = { kind: 'check', plain: 'A made-up rule.', quote: 'Participants must live within 10 km of the site' };
    const steps = [
      { name: 'read_study', arguments: { study_id: id } },
      { name: 'show_reading', arguments: { study_id: id, points: [good, wrong] } },
    ];
    const asked: unknown[] = [];
    Object.assign(window, { asked, aiwallet: {
      isAIWallet: true, host: 'extension', onLink: () => () => undefined,
      request: async (method: string, params: { messages: { role: string }[] }, onEvent?: (event: unknown) => void) => {
        if (method === 'status') {
          return allowed ? link : { connected: false };
        }
        if (method === 'connect') {
          allowed = true;
          sessionStorage.setItem('approved', 'yes');
          return link;
        }
        if (method !== 'chat') {
          return {};
        }
        asked.push(params.messages.at(-1));
        onEvent?.({ kind: 'start', providerName: 'Claude', model: 'claude-test' });
        const step = steps.shift();
        const message = step
          ? { role: 'assistant', content: '', toolCalls: [{ id: `call-${steps.length}`, ...step }] }
          : { role: 'assistant', content: 'Ask how many visits there are.' };
        if (!step) {
          onEvent?.({ kind: 'text', delta: message.content });
        }
        return { message, finishReason: step ? 'toolCalls' : 'stop', model: 'claude-test' };
      },
    } });
  });
  await page.goto('/?lang=en&theme=light');
  await page.getByLabel('Condition').fill('Migraine');
  await page.getByLabel('Country or city').fill('Italy');
  await page.getByRole('button', { name: 'Find studies' }).click();
  await expect(page.getByRole('heading', { name: /26 recruiting/ })).toBeVisible();
  expect(page.url()).not.toContain('igraine');
  await page.getByRole('button', { name: /Rimegepant in Women/ }).click();
  await page.locator('.aic-connect-button').click();
  await page.getByRole('button', { name: 'Connect AI Wallet' }).click();
  await page.getByRole('button', { name: 'Read this study with me' }).click();
  await expect(page.getByText('1 of 2 statements are traced to the record.')).toBeVisible();
  await expect(page.getByText('This line isn’t in the record, so don’t rely on it.')).toBeVisible();
  const told = await page.evaluate(() => JSON.stringify((window as unknown as { asked: unknown[] }).asked));
  expect(told).toContain('quotes_not_in_record');

  await page.reload();
  await expect(page.getByText('1 of 2 statements are traced to the record.')).toBeVisible();
});

for (const lang of ['fr', 'he', 'ar', 'zh']) {
  test(`the example traces every statement in ${lang}`, async ({ page }) => {
    await page.goto(`/?example&lang=${lang}&theme=light`);
    await expect(page.locator('.reading > .small')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.untraced')).toHaveCount(0);
    await expect(page.locator('.statement')).toHaveCount(7);
  });
}
