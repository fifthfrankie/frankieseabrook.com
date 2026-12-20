import { test, expect } from '@playwright/test';

test('shows only the landing page and retires the old routes', async ({ page, request }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frankie Seabrook');
	await expect(page.getByRole('main').locator('p')).toHaveText('AI Engineering Lead');
	await expect(page.getByRole('link')).toHaveCount(0);

	for (const path of ['/portfolio/', '/cv/', '/blog/', '/blog/hello-world/', '/charles/', '/Frankie_Seabrook_CV.pdf']) {
		expect((await request.get(path)).status(), path).toBe(404);
	}
});

test('switches through all four Geist themes with the keyboard', async ({ page }) => {
	await page.goto('/');
	const heading = page.getByRole('heading');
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
