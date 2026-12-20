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

test('learns the pattern and adapts to a clicked point, then starts over', async ({ page }) => {
	await page.goto('/');
	const demo = page.getByRole('region', { name: 'Watch a neural network learn' });
	const score = demo.getByRole('status');
	const field = demo.getByRole('application');
	await expect(score).toHaveText('Gets 60 of 60 points right.', { timeout: 20_000 });

	await field.click({ position: { x: 20, y: 20 } });
	await expect(score).toHaveText(/of 61 points right/, { timeout: 20_000 });

	await demo.getByRole('button', { name: 'Start over' }).click();
	await expect(score).toHaveText('Gets 60 of 60 points right.', { timeout: 20_000 });
});

test('adds a point from the keyboard', async ({ page }) => {
	await page.goto('/');
	const demo = page.getByRole('region', { name: 'Watch a neural network learn' });
	const field = demo.getByRole('application');

	await demo.getByRole('radio', { name: 'Circle' }).focus();
	await page.keyboard.press('ArrowRight');
	await expect(demo.getByRole('radio', { name: 'Square' })).toBeChecked();
	await field.focus();
	await field.press('ArrowLeft');
	await field.press('Enter');
	await expect(demo.getByRole('status')).toHaveText(/of 61 points right/, { timeout: 20_000 });
});
