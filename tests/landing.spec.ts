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
	const tools = page.getByRole('group', { name: 'Tech stack' });
	await expect(tools.locator('.name')).toHaveText(['Databricks', 'SQL', 'Python', 'R', 'Kafka', 'Airflow', 'Terraform', 'Snowflake', 'dbt']);
	for (const logo of await tools.locator('.logo').all()) {
		const path = (await logo.getAttribute('style'))!.match(/\/logos\/\w+\.svg/)![0];
		expect((await request.get(path)).status(), path).toBe(200);
	}
});

test('picking a tool describes it by click and keyboard', async ({ page }) => {
	await page.goto('/');
	const caption = page.getByRole('status');
	const kafka = page.getByRole('radio', { name: 'Kafka' });
	await kafka.click();
	await expect(caption).toHaveText('Streams events between systems as they happen.');

	await kafka.press('ArrowRight');
	await expect(page.getByRole('radio', { name: 'Airflow' })).toBeChecked();
	await expect(caption).toHaveText('Schedules and monitors pipelines.');
});

test('orbs lean towards the pointer until motion is paused', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/');
	const orb = page.locator('.tools label').filter({ hasText: 'Kafka' });
	const lean = () => orb.evaluate((label) => (label as HTMLElement).style.getPropertyValue('--dx'));
	const box = (await orb.boundingBox())!;

	await page.mouse.move(box.x + box.width + 30, box.y + box.height / 2);
	await expect.poll(async () => parseFloat(await lean())).toBeGreaterThan(0);

	await page.getByRole('checkbox', { name: 'Pause motion' }).check();
	await expect(page.locator('.liquid i').first()).toHaveCSS('animation-play-state', 'paused');
	const held = await lean();
	await page.mouse.move(box.x - 30, box.y + box.height / 2);
	expect(await lean()).toBe(held);
});
