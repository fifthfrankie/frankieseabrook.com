import { test, expect } from '@playwright/test';

test('shows only the landing page and retires the old routes', async ({ page, request }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frankie Seabrook');
	await expect(page.locator('.role')).toBeVisible();
	// Internal links are the three pages; everything else leaves for documentation.
	await expect(page.getByRole('navigation', { name: 'Pages' }).getByRole('link')).toHaveText(['Home', 'Semantic layers', 'How data moves']);
	for (const link of await page.getByRole('main').getByRole('link').all()) {
		await expect(link).toHaveAttribute('href', /^https:\/\//);
		await expect(link).toHaveAttribute('rel', 'noopener');
	}

	for (const path of ['/portfolio/', '/cv/', '/blog/', '/blog/hello-world/', '/charles/', '/Frankie_Seabrook_CV.pdf']) {
		expect((await request.get(path)).status(), path).toBe(404);
	}
});

test('sets headings in Geist, in lowercase', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family', /^Geist,/);
	await expect(page.locator('body')).toHaveCSS('text-transform', 'lowercase');
	await expect.poll(() => page.evaluate(async () => {
		await document.fonts.ready;
		return [...document.fonts].some((face) => face.family.replaceAll('"', '') === 'Geist' && face.status === 'loaded');
	})).toBe(true);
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
		if (reducedMotion === 'reduce') expect(await painted()).toBe(false);
		else await expect.poll(painted).toBe(true);
		// Pulses are short-lived: the canvas is empty again without any input.
		await expect.poll(painted, { timeout: 8000 }).toBe(false);
	});
}

test('the command menu filters and jumps to a section', async ({ page }) => {
	await page.goto('/');
	const menu = page.getByRole('dialog', { name: 'Command menu' });
	await page.keyboard.press('Control+k');
	await page.keyboard.type('kfk');
	await expect(menu.getByRole('button')).toHaveText(['Kafka: ingest']);
	await page.keyboard.press('Enter');
	await expect(menu).toBeHidden();
	await expect(page).toHaveURL(/\/how-data-moves\/#ingest$/);
	await expect(page.getByRole('heading', { name: 'Ingest' })).toBeInViewport();

	await page.getByRole('button', { name: /Search/ }).click();
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
});

test('the slug settles after decoding', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/');
	const slug = page.locator('.slug');
	await slug.hover();
	await expect(slug).toHaveText('>> ingest-transform-analyse');
});

test('does not scroll sideways on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	for (const path of ['/', '/semantic-layers/', '/how-data-moves/']) {
		await page.goto(path);
		await page.mouse.wheel(2000, 0);
		expect(await page.evaluate(() => [document.documentElement.scrollWidth, scrollX]), path).toEqual([320, 0]);
	}
});

test('the thesis stays pinned and a tag reveals its note', async ({ page }) => {
	await page.goto('/how-data-moves/');
	const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
	const [thesis, rows] = [await box('.thesis'), await box('.rows')];
	expect(rows.x).toBeGreaterThan(thesis.x + thesis.width);
	await page.locator('#analyse').scrollIntoViewIfNeeded();
	await expect(page.getByRole('heading', { name: 'How data moves' })).toBeInViewport();

	const note = page.getByText('Models live in version control', { exact: false });
	await expect(note).toBeHidden();
	await page.getByText('[tested]').focus();
	await expect(note).toBeVisible();
});

test('a tool links to its docs and shapes the spotlight', async ({ page }) => {
	await page.goto('/');
	const tool = page.getByRole('list', { name: 'Tech stack' }).getByRole('link', { name: 'Databricks' });
	await expect(tool).toHaveAttribute('href', 'https://docs.databricks.com/');
	await tool.hover();
	await expect(page.locator('body')).toHaveClass('marked');
	await page.mouse.move(0, 0);
	await expect(page.locator('body')).not.toHaveClass('marked');
	await tool.focus();
	await expect(page.locator('body')).toHaveClass('marked');
});

test('the navbar opens each page and leads home', async ({ page }) => {
	await page.goto('/');
	const nav = page.getByRole('navigation', { name: 'Pages' });
	for (const name of ['Semantic layers', 'How data moves']) {
		// Keyboard activation: the dev server's toolbar covers the bottom of the screen.
		await nav.getByRole('link', { name }).press('Enter');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
		await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
	}
	await nav.getByRole('link', { name: 'Home' }).press('Enter');
	await expect(page.locator('#terminal')).toContainText('whoami');
});
