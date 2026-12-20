import { test, expect } from '@playwright/test';

test('shows only the landing page and retires the old routes', async ({ page, request }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frankie Seabrook');
	await expect(page.locator('.role')).toBeVisible();
	// Internal links are the three pages; everything else leaves for documentation.
	await expect(page.getByRole('navigation', { name: 'Pages' }).getByRole('link')).toHaveText(['Home', 'Work']);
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

test('lists the tech stack with a logo for each', async ({ page }) => {
	await page.goto('/');
	const items = page.getByRole('list', { name: 'Tech stack' }).getByRole('listitem');
	await expect(items).toHaveText(['Databricks', 'SQL', 'Python', 'R', 'Kafka', 'Airflow', 'Terraform', 'Snowflake', 'dbt']);
	// Inline artwork, so the outline can be drawn.
	await expect(items.locator('.mark svg')).toHaveCount(9);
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
	await expect(page).toHaveURL(/\/work\/#ingest$/);
	await expect(page.getByRole('heading', { name: 'Ingest' })).toBeInViewport();

	await page.keyboard.press('Control+k');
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
	for (const path of ['/', '/work/']) {
		await page.goto(path);
		await page.mouse.wheel(2000, 0);
		expect(await page.evaluate(() => [document.documentElement.scrollWidth, scrollX]), path).toEqual([320, 0]);
	}
});

test('the thesis stays pinned and a tag reveals its note', async ({ page }) => {
	await page.goto('/work/');
	const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
	const [thesis, rows] = [await box('#pipeline .thesis'), await box('#pipeline .rows')];
	expect(rows.x).toBeGreaterThan(thesis.x + thesis.width);
	await page.locator('#analyse').scrollIntoViewIfNeeded();
	await expect(page.getByRole('heading', { name: 'How data moves' })).toBeInViewport();

	const note = page.getByText('Models live in version control', { exact: false });
	await expect(note).toBeHidden();
	await page.getByText('[tested]').focus();
	await expect(note).toBeVisible();
});

test('hovering the name charges it', async ({ page }) => {
	await page.goto('/');
	const charge = page.locator('.charge');
	await expect(charge).toHaveCSS('opacity', '0');
	await page.getByRole('heading', { level: 1 }).hover();
	await expect(charge).toHaveCSS('opacity', '1');
	await expect(charge).toHaveAttribute('style', /--hx/);
});

test('a tool links to its docs, and the dots stay off logos', async ({ page }) => {
	await page.goto('/');
	const tool = page.getByRole('list', { name: 'Tech stack' }).getByRole('link', { name: 'Databricks' });
	await expect(tool).toHaveAttribute('href', 'https://docs.databricks.com/');
	const dots = page.locator('.dots');
	await tool.hover();
	await expect(dots).toBeHidden();
	await page.getByRole('heading', { level: 1 }).hover();
	await expect(dots).toBeHidden();
	await page.mouse.move(5, 5);
	await expect(dots).toBeVisible();
});

test('the navbar opens each page and leads home', async ({ page }) => {
	await page.goto('/');
	const nav = page.getByRole('navigation', { name: 'Pages' });
	await nav.getByRole('link', { name: 'Work' }).press('Enter');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Semantic layers');
	await expect(page.getByRole('heading', { name: 'How data moves' })).toBeAttached();
	await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('aria-current', 'page');
	await nav.getByRole('link', { name: 'Home' }).press('Enter');
	await expect(page.locator('#terminal')).toContainText('whoami');
});

test('the waves move, even under Reduce Motion, and can be paused', async ({ page }) => {
	const moving = () => page.evaluate(async () => {
		const sea = document.querySelector<HTMLCanvasElement>('.waves')!;
		const first = sea.toDataURL();
		await new Promise((done) => setTimeout(done, 300));
		return sea.toDataURL() !== first;
	});
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await expect.poll(moving).toBe(true);
	await page.keyboard.press('Control+k');
	await page.getByRole('button', { name: 'Pause or play the motion' }).click();
	await expect.poll(moving).toBe(false);
	const arcsPaused = () => page.locator('.zap').evaluate((svg: SVGSVGElement) => svg.animationsPaused());
	expect(await arcsPaused()).toBe(true);
	await page.reload();
	expect(await arcsPaused()).toBe(true);
	expect(await moving()).toBe(false);
});

for (const [width, height] of [[1280, 800], [1280, 620], [375, 812], [375, 667], [320, 568]]) {
	test(`the home page fits one ${width}x${height} screen`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);
		expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);
		await expect(page.getByRole('list', { name: 'Tech stack' })).toBeInViewport({ ratio: 1 });
	});
}

test('the outline rests between bursts and crackles on hover', async ({ page }) => {
	await page.goto('/');
	const resting = () => page.locator('.zap').evaluate((svg: SVGSVGElement) => svg.animationsPaused());
	await expect.poll(resting).toBe(true);
	await page.getByRole('heading', { level: 1 }).hover();
	await expect.poll(resting).toBe(false);
	await page.mouse.move(5, 5);
	await expect.poll(resting).toBe(true);
});

test('a tool turns into a dashed outline on focus', async ({ page }) => {
	await page.goto('/');
	const tool = page.getByRole('list', { name: 'Tech stack' }).getByRole('link', { name: 'Python' });
	const art = tool.locator('svg');
	await expect(art).toHaveCSS('stroke-dasharray', 'none');
	await tool.focus();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(art).toHaveCSS('stroke-dasharray', '3px, 1.5px');
});
