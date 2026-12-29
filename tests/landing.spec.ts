import { test, expect } from '@playwright/test';

test('shows only the landing page and retires the old routes', async ({ page, request }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frankie Seabrook');
	await expect(page.locator('.role')).toBeVisible();
	// Every link but Halfspace leaves for documentation.
	const halfspace = page.getByRole('main').getByRole('link', { name: 'Halfspace' });
	await expect(halfspace).toHaveAttribute('href', '/halfspace/');
	for (const link of await page.getByRole('main').getByRole('link').all()) {
		if ((await link.textContent()) === 'Halfspace') continue;
		await expect(link).toHaveAttribute('href', /^https:\/\//);
		await expect(link).toHaveAttribute('rel', 'noopener');
	}

	for (const path of ['/work/', '/portfolio/', '/cv/', '/blog/', '/blog/hello-world/', '/charles/', '/Frankie_Seabrook_CV.pdf']) {
		expect((await request.get(path)).status(), path).toBe(404);
	}
});

test('sets headings in Geist, with only the name in lowercase', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family', /^Geist,/);
	await expect(page.locator('body')).toHaveCSS('text-transform', 'none');
	await expect(page.locator('h1')).toHaveCSS('text-transform', 'lowercase');
	await expect.poll(() => page.evaluate(async () => {
		await document.fonts.ready;
		return [...document.fonts].some((face) => face.family.replaceAll('"', '') === 'Geist' && face.status === 'loaded');
	})).toBe(true);
});

test('lists the tech stack with a logo for each', async ({ page }) => {
	await page.goto('/');
	const items = page.getByRole('list', { name: 'Tech stack' }).getByRole('listitem');
	await expect(items).toHaveText(['Databricks', 'SQL', 'Python', 'R', 'Kafka', 'Airflow', 'Terraform', 'Snowflake', 'dbt', 'Power BI', 'Qlik', 'SAS Viya']);
	// Inline artwork, so the outline can be drawn.
	await expect(items.locator('.mark svg')).toHaveCount(12);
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

test('pulses fade on time on a slow screen', async ({ page }) => {
	// Ten frames a second.
	await page.addInitScript(() => {
		window.requestAnimationFrame = (draw) => window.setTimeout(() => draw(performance.now()), 100);
	});
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/');
	const painted = () => page.evaluate(() => {
		const canvas = document.querySelector('canvas')!;
		return canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.some((v) => v > 0);
	});
	await page.mouse.click(40, 40);
	await expect.poll(painted).toBe(true);
	await expect.poll(painted, { timeout: 5000 }).toBe(false);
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
	await page.goto('/');
	await page.mouse.wheel(2000, 0);
	expect(await page.evaluate(() => [document.documentElement.scrollWidth, scrollX])).toEqual([320, 0]);
});

test('hovering the name charges it', async ({ page }) => {
	await page.goto('/');
	const charge = page.locator('.charge');
	await expect(charge).toHaveCSS('opacity', '0');
	await page.getByRole('heading', { level: 1 }).hover();
	await expect(charge).toHaveCSS('opacity', '1');
	await expect(charge).toHaveAttribute('style', /--hx/);
});

test('a tool is not a link, and the target cursor locks onto it', async ({ page }) => {
	await page.goto('/');
	const list = page.getByRole('list', { name: 'Tech stack' });
	await expect(list.getByRole('link')).toHaveCount(0);
	const tool = list.locator('.tool', { hasText: 'Databricks' });
	const reticle = page.locator('.reticle');
	await page.mouse.move(900, 100);
	await expect(reticle).toBeVisible();
	await expect(page.locator('html')).toHaveClass('targeting');
	// It comes to rest once the pointer stops.
	const transform = () => reticle.evaluate((e) => e.style.transform);
	await page.waitForTimeout(800);
	const resting = await transform();
	await page.waitForTimeout(200);
	expect(await transform()).toBe(resting);
	await tool.hover();
	const { width } = (await tool.boundingBox())!;
	await expect.poll(async () => Math.round((await reticle.boundingBox())!.width)).toBe(Math.round(width + 12));
	// The command menu gets the normal cursor back.
	await page.keyboard.press('Control+k');
	await expect(reticle).toBeHidden();
	await expect(page.locator('html')).not.toHaveClass('targeting');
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
		// The four buttons share one row.
		const boxes = await page.locator('.open > *').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().toJSON()));
		expect(boxes).toHaveLength(4);
		expect(new Set(boxes.map((box) => box.top)).size).toBe(1);
		for (const box of boxes) {
			expect(box.height).toBeLessThan(50);
			expect(box.right).toBeLessThanOrEqual(width);
		}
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

test('a tool turns into a dashed outline on hover', async ({ page }) => {
	await page.goto('/');
	const tool = page.getByRole('list', { name: 'Tech stack' }).locator('.tool', { hasText: 'Python' });
	const art = tool.locator('svg');
	await expect(art).toHaveCSS('stroke-dasharray', 'none');
	await tool.hover();
	await expect(art).toHaveCSS('stroke-dasharray', '3px, 1.5px');
});

test('the command menu opens, filters and closes', async ({ page }) => {
	await page.goto('/');
	const menu = page.getByRole('dialog', { name: 'Command menu' });
	await page.keyboard.press('Control+k');
	await page.keyboard.type('pause');
	await expect(menu.getByRole('button')).toHaveText(['Pause or play the motion']);
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
});

test('the switch changes theme, names it and remembers it', async ({ page }) => {
	await page.goto('/');
	const theme = page.locator('.theme');
	const paper = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
	await expect(theme).toHaveText('Dark');
	const dark = await paper();
	await theme.press('Enter');
	await expect(theme).toHaveText('Light');
	await expect(theme).toHaveAccessibleName('Light theme, switch to dark');
	expect(await paper()).not.toBe(dark);
	await page.reload();
	await expect(theme).toHaveText('Light');
	await theme.click();
	await expect(theme).toHaveText('Dark');
	expect(await paper()).toBe(dark);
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

test('the CV timeline places each job in order, ending today', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await page.getByRole('button', { name: 'View my CV' }).click();
	const bars = await page.locator('#cv summary').evaluateAll((all) => all.map((summary) => {
		const { left, width } = getComputedStyle(summary, '::before');
		return [parseFloat(left), parseFloat(left) + parseFloat(width), summary.clientWidth];
	}));
	expect(bars[0][1]).toBeCloseTo(bars[0][2], 0);
	expect(bars.at(-1)![0]).toBe(0);
	// Newest first, with no overlaps.
	for (let i = 1; i < bars.length; i++) expect(bars[i][1]).toBeLessThanOrEqual(bars[i - 1][0] + 1);
});

test('the About pop-up links out, and the initials lead home', async ({ page }) => {
	await page.goto('/#top');
	await page.getByRole('button', { name: 'About' }).click();
	const about = page.getByRole('dialog', { name: 'About' });
	await expect(about.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/fifthfrankie');
	await expect(about.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/frankieseabrook/');
	await about.getByRole('button', { name: 'Close' }).click();
	await page.getByRole('link', { name: 'Home' }).click();
	await expect(page).toHaveURL(/\/$/);
});

test('the terminal shows results, and Contact opens LinkedIn', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('.terminal')).toContainText('~4,000 used a BI model I helped build');
	await expect(page.getByRole('main').getByRole('link', { name: 'Contact' })).toHaveAttribute('href', 'https://www.linkedin.com/in/frankieseabrook/');
});
