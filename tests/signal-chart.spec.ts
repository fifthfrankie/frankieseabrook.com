import { test, expect } from '@playwright/test';

test('smoothing and raw data controls redraw the chart', async ({ page }) => {
	await page.goto('/');
	const chart = page.getByRole('region', { name: 'Signal & noise' });
	const canvas = chart.locator('canvas');
	const slider = chart.getByRole('slider', { name: 'Smoothing' });
	const rawData = chart.getByRole('button', { name: 'Raw data' });

	await expect(slider).toBeEnabled();
	const chartImage = () => canvas.evaluate((element) => element.toDataURL());
	const initial = await chartImage();

	await slider.press('ArrowRight');
	await expect(chart.locator('output')).toHaveText('7 points');
	const smoothed = await chartImage();
	expect(smoothed).not.toBe(initial);

	await rawData.click();
	await expect(rawData).toHaveAttribute('aria-pressed', 'false');
	expect(await chartImage()).not.toBe(smoothed);

	await rawData.click();
	await expect(rawData).toHaveAttribute('aria-pressed', 'true');
	expect(await chartImage()).toBe(smoothed);
});
