import { test, expect } from '@playwright/test';

test('a shared link has preview tags and a working image', async ({ page, request }) => {
	await page.goto('/');
	const tag = (name: string) => page.locator(`head meta[property="${name}"], head meta[name="${name}"]`);
	const home = 'https://frankieseabrook.com/';
	await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute('href', home);
	for (const [name, content] of [
		['og:type', 'website'],
		['og:url', home],
		['og:title', 'Frankie Seabrook'],
		['og:description', 'Frankie Seabrook, Data & AI Engineering Manager.'],
		['og:image', `${home}preview.png`],
		['og:image:width', '1200'],
		['og:image:height', '630'],
		['twitter:card', 'summary_large_image'],
	]) await expect(tag(name), name).toHaveAttribute('content', content);

	// The tag names the live site, so fetch the same path from this server.
	const { pathname } = new URL((await tag('og:image').getAttribute('content'))!);
	expect((await request.get(pathname)).headers()['content-type']).toBe('image/png');
	const size = await page.evaluate(async (src) => {
		const image = new Image();
		image.src = src;
		await image.decode();
		return [image.naturalWidth, image.naturalHeight];
	}, pathname);
	expect(size).toEqual([1200, 630]);
});
