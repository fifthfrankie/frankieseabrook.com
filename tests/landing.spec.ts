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

test('uses the handwritten face, with no controls or motion', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family', /^Caveat,/);
	await expect.poll(() => page.evaluate(async () => {
		await document.fonts.ready;
		return [...document.fonts].some((face) => face.family.replaceAll('"', '') === 'Caveat' && face.status === 'loaded');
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
