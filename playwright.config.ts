import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './tests',
	use: {
		baseURL: 'http://localhost:4321',
	},
	webServer: {
		// Tests the built site. --ignore-lock stops Astro moving to the background under an AI agent.
		command: 'npm run build && npm run preview -- --ignore-lock',
		url: 'http://localhost:4321',
		reuseExistingServer: true,
	},
	projects: [
		{ name: 'chromium', use: { browserName: 'chromium' } },
	],
});
