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

for (const lang of ['it', 'fr', 'he', 'ar', 'zh']) {
  test(`the example traces every statement in ${lang}`, async ({ page }) => {
    await page.goto(`/?example&lang=${lang}&theme=light`);
    await expect(page.locator('.reading > .small')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.untraced')).toHaveCount(0);
    await expect(page.locator('.statement')).toHaveCount(7);
  });
}

test('an Italian visitor finds studies from the map', async ({ page }) => {
  const asked: URL[] = [];
  await page.route('https://clinicaltrials.gov/api/v2/studies?**', (route) => {
    asked.push(new URL(route.request().url()));
    return route.fulfill({ json: { totalCount: studies.length, studies }, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('/?lang=it&theme=light');
  await page.getByRole('button', { name: 'Mappa', exact: true }).click();
  await expect(page.getByText(/studi in 175 Paesi/)).toBeVisible();
  expect(asked).toHaveLength(0);
  await page.getByRole('button', { name: 'Emicrania', exact: true }).click();
  await expect(page.getByText('Emicrania. Studi: 12. Paesi: 1')).toBeVisible();
  expect(asked[0]!.searchParams.get('query.cond')).toBe('Migraine');

  await page.getByRole('button', { name: /^Italia/ }).click();
  await expect(page.locator('.dot.lit')).toHaveCount(1);
  await expect(page.locator('.thread path')).toHaveAttribute('d', /^M/);
  await page.getByRole('button', { name: 'Vedi gli studi' }).click();
  await expect(page.getByRole('heading', { name: /12 studi aperti/ })).toContainText('Emicrania, Italia');
  expect(asked.at(-1)!.searchParams.get('query.locn')).toContain('AREA[LocationCountry]"Italy"');
  expect(page.url()).not.toContain('igr');

  await page.getByRole('button', { name: 'Mappa', exact: true }).click();
  await expect(page.locator('.country h2')).toHaveText('Italia');
});

test('nothing goes to PubMed until the visitor asks for papers', async ({ page }) => {
  const asked: string[] = [];
  await page.route('https://eutils.ncbi.nlm.nih.gov/**', (route) => {
    const url = new URL(route.request().url());
    asked.push(url.searchParams.get('term') ?? url.searchParams.get('id') ?? '');
    const json = url.pathname.includes('esearch')
      ? { esearchresult: asked.at(-1)!.includes('[si]') ? { count: '0', idlist: [] } : { count: '22', idlist: ['7'] } }
      : { result: { 7: { title: 'Rimegepant: &lt;i&gt;A Review&lt;/i&gt;.', source: 'Drugs', pubdate: '2024 Jan' } } };
    return route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('/?example&lang=en&theme=light');
  await expect(page.locator('.reading > .small')).toBeVisible({ timeout: 15000 });
  expect(asked).toHaveLength(0);
  await page.getByRole('button', { name: 'Look for papers on PubMed' }).click();
  await expect(page.getByRole('heading', { name: 'Reviews of rimegepant for Migraine' })).toBeVisible();
  await expect(page.locator('.papers-list a')).toHaveAttribute('href', 'https://pubmed.ncbi.nlm.nih.gov/7/');
  await expect(page.getByRole('link', { name: 'See all 22 on PubMed' })).toBeVisible();
  expect(asked[0]).toBe('NCT06641466[si]');
});

test('on a phone the globe turns, zooms and takes a tap, and a country opens in sight', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto('/?lang=it&theme=light');
  await page.getByRole('button', { name: 'Mappa', exact: true }).tap();
  await expect(page.getByText(/studi in 175 Paesi/)).toBeInViewport();
  await expect(page.locator('.globe-frame')).toBeInViewport({ ratio: 1 });

  const box = (await page.locator('.globe-frame').boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const touch = await context.newCDPSession(page);
  const gesture = async (from: [number, number][], to: [number, number][]) => {
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: [number, number][]) => touch.send(
      'Input.dispatchTouchEvent', { type, touchPoints: points.map(([px, py], id) => ({ x: px, y: py, id })) });
    await send('touchStart', from);
    for (let step = 1; step <= 8; step += 1) {
      await send('touchMove', from.map(([px, py], i) => [px + ((to[i]![0] - px) * step) / 8, py + ((to[i]![1] - py) * step) / 8]));
    }
    await send('touchEnd', []);
  };
  const land = () => page.locator('.land').getAttribute('d');
  const size = async () => Number(await page.locator('.sea').getAttribute('r'));

  const before = await land();
  await gesture([[x, y + 60]], [[x, y - 60]]);
  await expect.poll(land).not.toBe(before);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await gesture([[x, y - 60]], [[x, y + 60]]);

  const small = await size();
  await gesture([[x - 30, y], [x + 30, y]], [[x - 75, y], [x + 75, y]]);
  await expect.poll(async () => (await size()) / small).toBeCloseTo(2.5, 1);
  await expect(page.locator('.country')).toHaveCount(0);

  const dot = (await page.locator('.dot').evaluateAll((dots, frame) => dots.map((each) => each.getBoundingClientRect())
    .map((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2, width: r.width }))
    .filter((r) => r.x > 40 && r.x < 300 && r.y > frame.y + 40 && r.y < frame.y + frame.height - 40)
    .sort((a, b) => b.width - a.width)[0]!, box));
  // A fingertip that rolls a few pixels is still a tap.
  await gesture([[dot.x, dot.y]], [[dot.x + 5, dot.y + 4]]);
  await expect(page.locator('.country h2')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.dot.lit')).toBeInViewport();
  await context.close();
});
