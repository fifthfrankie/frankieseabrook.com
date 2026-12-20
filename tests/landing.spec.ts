import { test, expect } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('shows the landing page and keeps the old routes retired', async ({ page, request }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frankie Seabrook');
	await expect(page.getByText('Data & AI Engineering Manager', { exact: true })).toBeVisible();
	const stack = page.getByRole('list', { name: 'Tech stack' });
	await expect(stack.getByRole('listitem').locator('> span:first-child')).toHaveText([
		'Databricks', 'SQL', 'Python', 'R', 'Kafka', 'Airflow', 'Terraform', 'Snowflake', 'dbt', 'Power BI', 'Qlik', 'SAS Viya',
	]);
	await expect(stack.getByRole('img', { name: /[1-5] out of 5 stars/ })).toHaveCount(12);
	await expect(stack.getByRole('listitem').filter({ hasText: 'Databricks' }).getByRole('img')).toHaveAccessibleName('5 out of 5 stars');
	await expect(stack.getByRole('listitem').filter({ hasText: 'SAS Viya' }).getByRole('img')).toHaveAccessibleName('3 out of 5 stars');
	await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/fifthfrankie');
	await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/frankieseabrook/');

	for (const path of ['/work/', '/portfolio/', '/cv/', '/blog/', '/blog/hello-world/', '/charles/', '/Frankie_Seabrook_CV.pdf']) {
		expect((await request.get(path)).status(), path).toBe(404);
	}
});

test('serves a single small document with no site-owned scripts or subresources', async ({ page }) => {
	const response = await page.goto('/');
	expect((await response!.body()).length).toBeLessThan(12_500);
	// Deploy Previews can include Netlify's feedback toolbar.
	await expect(page.locator('script:not([src="/.netlify/scripts/cdp"]), link[rel="stylesheet"], link[as="font"]')).toHaveCount(0);
	const assets = await page.evaluate(() => performance.getEntriesByType('resource')
		.map(({ name }) => new URL(name))
		.filter(({ protocol, pathname }) => protocol !== 'data:' && pathname !== '/.netlify/scripts/cdp')
		.map(({ pathname }) => pathname));
	expect(assets).toEqual([]);
});

for (const [width, height] of [[1280, 620], [375, 667], [320, 568]]) {
	test(`the folded receipt fits ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
		const paper = await page.getByRole('main').boundingBox();
		expect(paper?.width).toBe(width);
		expect(paper?.height).toBeGreaterThanOrEqual(height);
		await expect(page.getByRole('link', { name: 'LinkedIn' })).toBeInViewport({ ratio: 1 });
	});
}

test('follows the system colour scheme', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/');
	const paper = page.getByRole('main');
	await expect(paper).toHaveCSS('background-color', 'rgb(255, 255, 255)');
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect(paper).toHaveCSS('background-color', 'rgb(36, 38, 34)');
});

test('expands About and the CV with native keyboard controls', async ({ page }) => {
	await page.goto('/');
	const about = page.getByText('About', { exact: true });
	await expect(page.locator('details.profile-section')).toHaveCount(2);
	const blurb = page.getByText(/I build data and AI products/);
	await expect(blurb).toBeHidden();
	await about.press('Enter');
	await expect(blurb).toBeVisible();
	await about.press('Space');
	await expect(blurb).toBeHidden();

	const cv = page.getByText('CV', { exact: true });
	await cv.press('Enter');
	await expect(page.getByText('took Databricks into production')).toBeVisible();
	await page.getByText('BI Engineer / Developer').click();
	await expect(page.getByText('around 4,000 colleagues')).toBeVisible();
	await expect(page.getByText('took Databricks into production')).toBeHidden();
	await cv.press('Enter');
	await expect(page.getByText('around 4,000 colleagues')).toBeHidden();
});
