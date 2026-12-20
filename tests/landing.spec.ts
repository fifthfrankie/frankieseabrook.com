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
	expect((await response!.body()).length).toBeLessThan(20_000);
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

test('opens About and CV from the nav with JavaScript disabled', async ({ page }) => {
	await page.goto('/');
	const nav = page.getByRole('navigation', { name: 'Profile' });
	const aboutButton = nav.getByRole('button', { name: 'About' });
	const about = page.getByRole('dialog', { name: 'About' });
	await expect(about).toBeHidden();
	await aboutButton.press('Enter');
	await expect(about.getByText(/I build data and AI products/)).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(about).toBeHidden();
	await expect(aboutButton).toBeFocused();

	await nav.getByRole('button', { name: 'CV' }).click();
	const cv = page.getByRole('dialog', { name: 'CV' });
	await expect(cv.getByText('took Databricks into production')).toBeVisible();
	await cv.getByText('BI Engineer / Developer').click();
	await expect(cv.getByText('around 4,000 colleagues')).toBeVisible();
	await expect(cv.getByText('took Databricks into production')).toBeHidden();
	await cv.getByRole('button', { name: 'Close' }).click();
	await expect(cv).toBeHidden();
});

test('Christmas effects loop by default and can be hidden from About', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/');
	const runner = page.locator('.runner');
	const snow = page.locator('.snowfall');
	await expect(page.getByRole('checkbox', { name: 'Pause runner' })).toHaveCount(0);
	await expect(runner).toHaveCSS('animation-iteration-count', 'infinite');
	await expect(runner).toHaveCSS('animation-play-state', 'running');
	await expect(snow).toHaveCSS('pointer-events', 'none');

	const positions = await runner.evaluate((element) => {
		const [animation] = element.getAnimations();
		animation.pause();
		return [0, 2000, 4700, 6800].map((time) => {
			animation.currentTime = time;
			return element.getBoundingClientRect().x;
		});
	});
	expect(positions[1] - positions[0]).toBeGreaterThan(10);
	expect(positions[2]).toBeLessThan(positions[1]);
	expect(positions[3]).toBeCloseTo(positions[1]);

	const snowLayers = await snow.evaluate((element) => ['::before', '::after'].map((layer) => {
		const style = getComputedStyle(element, layer);
		return [style.animationName, style.animationIterationCount];
	}));
	expect(snowLayers).toEqual([['snowfall', 'infinite'], ['snowfall', 'infinite']]);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.reload();
	await expect(runner).toHaveCSS('animation-duration', '4.8s');
	await expect(runner).toHaveCSS('animation-play-state', 'running');
	await expect(snow).toBeVisible();
	await expect.poll(() => snow.evaluate((element) => getComputedStyle(element, '::before').animationDuration)).toBe('26s');

	await page.getByRole('button', { name: 'About' }).click();
	const about = page.getByRole('dialog', { name: 'About' });
	const hideEffects = about.getByRole('checkbox', { name: 'Hide Christmas effects' });
	await hideEffects.check();
	await expect(runner).toBeHidden();
	await expect(snow).toBeHidden();
	await hideEffects.uncheck();
	await expect(runner).toBeVisible();
	await expect(snow).toBeVisible();
});
