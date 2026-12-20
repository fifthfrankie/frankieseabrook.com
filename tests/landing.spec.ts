import { test, expect } from '@playwright/test';

test('shows only the landing page and retires the old routes', async ({ page, request }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frankie Seabrook');
	await expect(page.getByRole('main').getByText('AI Engineering Lead', { exact: true })).toHaveText('AI Engineering Lead');
	await expect(page.getByRole('link')).toHaveCount(0);

	for (const path of ['/portfolio/', '/cv/', '/blog/', '/blog/hello-world/', '/charles/', '/Frankie_Seabrook_CV.pdf']) {
		expect((await request.get(path)).status(), path).toBe(404);
	}
});

test('switches through all four Geist themes with the keyboard', async ({ page }) => {
	await page.goto('/');
	const heading = page.getByRole('heading', { level: 1 });
	const themes = [
		['Sans', 'Geist', 'rgb(22, 26, 44)'],
		['Serif', 'Geist Serif', 'rgb(243, 239, 228)'],
		['Mono', 'Geist Mono', 'rgb(20, 37, 31)'],
		['Pixel', 'Geist Pixel', 'rgb(37, 33, 108)'],
	];

	const sans = page.getByRole('radio', { name: 'Sans' });
	await sans.focus();
	for (const [index, [name, font, background]] of themes.entries()) {
		if (index > 0) await page.keyboard.press('ArrowRight');
		await expect(page.getByRole('radio', { name })).toBeChecked();
		await expect(page.locator('body')).toHaveCSS('background-color', background);
		await expect(heading).toHaveCSS('font-family', new RegExp('^"?' + font + '"?,'));
		await expect.poll(() => page.evaluate(async (family) => {
			await document.fonts.ready;
			return [...document.fonts].some((face) => face.family.replaceAll('"', '') === family && face.status === 'loaded');
		}, font)).toBe(true);
	}
	await sans.click();
	await expect(sans).toBeChecked();
});

test('inspects a token and recalculates attention with temperature', async ({ page }) => {
	await page.goto('/');
	const demo = page.getByRole('region', { name: 'Attention map' });
	const reading = demo.getByRole('status').filter({ hasText: 'attends most to' });
	await expect(reading).toContainText('“learn” attends most to “systems” (48%)');

	await demo.getByRole('button', { name: 'Build', exact: true }).click();
	await expect(reading).toContainText('“Build” attends most to “systems” (43%)');

	const temperature = demo.getByRole('slider', { name: 'Temperature' });
	await temperature.press('Home');
	await expect(demo.locator('output')).toHaveText('0.5');
	await expect(reading).toContainText('“Build” attends most to “systems” (55%)');
	await expect(demo.getByRole('row').filter({ has: page.getByRole('button', { name: 'Build', exact: true }) }).getByRole('cell').nth(1)).toHaveText('55%');
});
