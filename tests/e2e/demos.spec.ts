import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { demoPaths } from '../content/helpers';

/** Everything that would show a demo is broken: errors, refused loads, and requests that leave this site. */
function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    // Chrome notes a skipped page-to-page animation as an error; nothing is wrong.
    if (message.type() === 'error' && !/ViewTransition/.test(message.text())) problems.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });
  page.on('request', (request) => {
    if (!/^(blob:|data:|http:\/\/localhost:4321\/)/.test(request.url())) problems.push(`outside request: ${request.url()}`);
  });
  return problems;
}

test('every demo page loads cleanly, fits the screen and leads back to the site', async ({ page }) => {
  const problems = watch(page);
  for (const path of demoPaths()) {
    await page.goto(path);
    await expect(page.locator('h1'), path).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link').first(), path).toHaveAttribute('href', '/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
  expect(problems).toEqual([]);
});

test('each report draws its charts and links back to its project', async ({ page }) => {
  const problems = watch(page);
  for (const path of demoPaths().filter((path) => path.includes('/reports/'))) {
    await page.goto(path);
    await expect(page.locator('.js-plotly-plot .main-svg').first(), path).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('link', { name: /Back to/ }), path).toHaveAttribute('href', path.replace(/\/reports\/.*/, ''));
  }
  expect(problems).toEqual([]);
});

test('PDF Merger merges the sample files in the chosen order, and says so when a file cannot be read', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/projects/pdf-merger');
  await expect(page.getByRole('button', { name: 'Merge PDFs' })).toBeDisabled();
  await page.getByRole('button', { name: 'Use sample PDFs' }).click();
  await page.getByRole('button', { name: 'Move Appendix.pdf up' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#file-list li').first()).toContainText('Appendix.pdf');
  // The list is drawn again after a move; the keyboard stays on the file that moved.
  await expect(page.getByRole('button', { name: 'Move Appendix.pdf down' })).toBeFocused();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Merge PDFs' }).click();
  const file = readFileSync(await (await download).path(), 'latin1');
  expect(file.startsWith('%PDF-')).toBe(true);
  await expect(page.getByRole('status')).toHaveText('Merged 2 files into merged.pdf (3 pages).');
  expect(problems).toEqual([]);

  await page.locator('#file-input').setInputFiles({ name: 'bad.pdf', mimeType: 'application/pdf', buffer: Buffer.from('nope') });
  await page.getByRole('button', { name: 'Merge PDFs' }).click();
  await expect(page.getByRole('status')).toHaveText('Couldn’t read bad.pdf.');
});

test('ScheduleScoop exports the sample timetable as a calendar file and to both simulated calendars', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/projects/schedule-scoop');
  const popup = page.frameLocator('#popup');
  for (const [calendar, word] of [['ics', '.ics'], ['google', 'Google'], ['outlook', 'Outlook']] as const) {
    await popup.locator(`input[name=calendar][value=${calendar}]`).check({ force: true });
    const download = calendar === 'ics' ? page.waitForEvent('download') : null;
    await expect(popup.locator('#export')).toBeEnabled({ timeout: 15_000 });
    await popup.locator('#export').click();
    if (download) {
      const text = readFileSync(await (await download).path(), 'utf8');
      expect(text.split('BEGIN:VEVENT').length - 1).toBe(6);
      expect(text.split('EXDATE').length - 1).toBe(6);
    }
    await expect(page.locator('#result-title')).toContainText(word, { timeout: 15_000 });
    await expect(page.locator('#result-title')).toContainText('6 events');
    await expect(page.locator('#events tr')).toHaveCount(6);
  }
  expect(problems).toEqual([]);
});
