import { test, expect } from '@playwright/test';

test('shows the landing page and keeps the old routes retired', async ({ page, request }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frankie Seabrook');
	await expect(page.getByText('Data & AI Engineering Manager', { exact: true })).toBeVisible();
	await expect(page.getByRole('list', { name: 'Tech stack' }).getByRole('listitem')).toHaveText([
		'Databricks', 'SQL', 'Python', 'R', 'Kafka', 'Airflow', 'Terraform', 'Snowflake', 'dbt', 'Power BI', 'Qlik', 'SAS Viya',
	]);

	for (const path of ['/work/', '/portfolio/', '/cv/', '/blog/', '/blog/hello-world/', '/charles/', '/Frankie_Seabrook_CV.pdf']) {
		expect((await request.get(path)).status(), path).toBe(404);
	}
});

test('loads a single small local font and no external scripts or styles', async ({ page, request }) => {
	// Netlify injects its feedback toolbar into Deploy Previews.
	await page.route('**/.netlify/scripts/cdp', (route) => route.abort());
	await page.goto('/');
	const heading = page.getByRole('heading', { level: 1 });
	await expect(heading).toHaveCSS('font-family', /^Geist,/);
	await expect(heading).toHaveCSS('text-transform', 'lowercase');

	const assets = await page.evaluate(async () => {
		await document.fonts.ready;
		return performance.getEntriesByType('resource').map(({ name }) => new URL(name).pathname);
	});
	expect(assets.filter((name) => !['/brand-icon.png', '/.netlify/scripts/cdp'].includes(name))).toEqual(['/fonts/geist-latin-650.woff2']);
	const font = await request.get('/fonts/geist-latin-650.woff2');
	expect(font.ok()).toBe(true);
	expect((await font.body()).length).toBeLessThan(12_000);
});

for (const [width, height] of [[1280, 800], [1280, 620], [768, 700], [375, 667], [320, 568]]) {
	test(`the landing page fits ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
		expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);
		await expect(page.getByRole('list', { name: 'Tech stack' })).toBeInViewport({ ratio: 1 });
	});
}

test('the theme switch toggles and remembers the preference', async ({ page }) => {
	await page.goto('/');
	const theme = page.getByRole('button', { name: 'Dark theme, switch to light' });
	await theme.press('Enter');
	const light = page.getByRole('button', { name: 'Light theme, switch to dark' });
	await expect(light).toBeVisible();
	await page.reload();
	await expect(light).toBeVisible();
	await light.click();
	await expect(theme).toBeVisible();
});

test('the CV opens as a pop-up and shows one job at a time', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'View my CV' }).click();
	const cv = page.getByRole('dialog', { name: 'Curriculum vitae' });
	await expect(cv.getByText('took Databricks into production')).toBeVisible();
	await cv.getByText('BI Engineer / Developer').click();
	await expect(cv.getByText('around 4,000 colleagues')).toBeVisible();
	await expect(cv.getByText('took Databricks into production')).toBeHidden();
	await page.keyboard.press('Escape');
	await expect(cv).toBeHidden();
});

test('the About pop-up links out, and the initials lead home', async ({ page }) => {
	await page.goto('/#top');
	await page.getByRole('button', { name: 'About' }).click();
	const about = page.getByRole('dialog', { name: 'About' });
	await expect(about.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/fifthfrankie');
	await expect(about.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/frankieseabrook/');
	await about.getByRole('button', { name: 'Close' }).click();
	await expect(about).toBeHidden();
	await page.getByRole('link', { name: 'Home' }).click();
	await expect(page).toHaveURL(/\/$/);
});
