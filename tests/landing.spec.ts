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

test('lists the tech stack with a logo for each', async ({ page, request }) => {
	await page.goto('/');
	const list = page.getByRole('list', { name: 'Tech stack' });
	await expect(list.locator('.name')).toHaveText(['Databricks', 'SQL', 'Python', 'R', 'Kafka', 'Airflow', 'Terraform', 'Snowflake', 'dbt']);
	for (const logo of await list.locator('.logo').all()) {
		const path = (await logo.getAttribute('style'))!.match(/\/logos\/\w+\.svg/)![0];
		expect((await request.get(path)).status(), path).toBe(200);
	}
});

test('expands one tool at a time by click and keyboard', async ({ page }) => {
	await page.goto('/');
	const databricks = page.getByText('Lakehouse for data pipelines and models.');
	const kafka = page.getByText('Streams events between systems as they happen.');
	await expect(databricks).toBeVisible();
	await expect(kafka).toBeHidden();

	await page.locator('summary', { hasText: 'Kafka' }).click();
	await expect(kafka).toBeVisible();
	await expect(databricks).toBeHidden();

	await page.locator('summary', { hasText: 'Databricks' }).press('Enter');
	await expect(databricks).toBeVisible();
	await expect(kafka).toBeHidden();
});
