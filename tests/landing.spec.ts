import { test, expect } from '@playwright/test';

test('shows only the landing page and retires the old routes', async ({ page, request }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frankie Seabrook');
	await expect(page.getByRole('main').getByText('Data & AI Engineering Manager', { exact: true })).toBeVisible();
	await expect(page.getByRole('link')).toHaveCount(0);

	for (const path of ['/portfolio/', '/cv/', '/blog/', '/blog/hello-world/', '/charles/', '/Frankie_Seabrook_CV.pdf']) {
		expect((await request.get(path)).status(), path).toBe(404);
	}
});

test('uses the mono face, with no controls', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family', /^"Geist Mono",/);
	await expect.poll(() => page.evaluate(async () => {
		await document.fonts.ready;
		return [...document.fonts].some((face) => face.family.replaceAll('"', '') === 'Geist Mono' && face.status === 'loaded');
	})).toBe(true);
	await expect(page.locator('input, button')).toHaveCount(0);
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('lists the tech stack with a logo for each', async ({ page, request }) => {
	await page.goto('/');
	const items = page.getByRole('list', { name: 'Tech stack' }).getByRole('listitem');
	await expect(items).toHaveText(['Databricks', 'SQL', 'Python', 'R', 'Kafka', 'Airflow', 'Terraform', 'Snowflake', 'dbt']);
	for (const logo of await items.locator('span').all()) {
		const path = (await logo.getAttribute('style'))!.match(/\/logos\/\w+\.svg/)![0];
		expect((await request.get(path)).status(), path).toBe(200);
	}
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
	test(`tapping the background with motion set to ${reducedMotion}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion });
		await page.goto('/');
		await page.mouse.click(40, 40);
		const painted = () => page.evaluate(async () => {
			await new Promise((done) => setTimeout(done, 100));
			const canvas = document.querySelector('canvas')!;
			return canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.some((v) => v > 0);
		});
		expect(await painted()).toBe(reducedMotion === 'no-preference');
		// Pulses are short-lived: the canvas is empty again without any input.
		await expect.poll(painted, { timeout: 8000 }).toBe(false);
	});
}
