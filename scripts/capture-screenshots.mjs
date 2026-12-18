/**
 * Captures UI screenshots from the real running ReqSense app (production
 * build, adapter-node) driven by the local mock LLM endpoint. No real API.
 *
 * Prerequisites:
 *   node scripts/mock-llm.mjs 8899
 *   PORT=4175 OPENAI_API_URL=http://127.0.0.1:8899 OPENAI_API_KEY=mock-key \
 *     OPENAI_MODEL=mock-model node build/index.js
 *
 * Usage: node scripts/capture-screenshots.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const APP = process.env.APP_URL ?? 'http://127.0.0.1:4175';
const OUT = 'docs/screenshots';
mkdirSync(OUT, { recursive: true });

const SAMPLE_REQUIREMENTS = `The system shall authenticate users via username and password within 2 seconds.
The system shall log all failed login attempts.
The system should handle errors efficiently.`;

const SAMPLE_INPUT =
	'Users need to log in with their email and password. The dashboard should show a list of recent orders. It would be nice if customers could export their order history as a PDF.';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });

const settle = (ms) => new Promise((r) => setTimeout(r, ms));

/** Submit the single-text form for a given tab and wait for the result. */
async function runSingle(operation, text) {
	await page.goto(`${APP}/`);
	await page.getByRole('button', { name: operation }).click();
	const textarea = page.locator('textarea');
	await textarea.fill(text);
	await page.locator('form button[type="submit"]').click();
	// SvelteKit enhance() submits via fetch; wait until the form leaves the
	// busy state (submit button re-enabled and status shows a result).
	await page
		.getByText(/complete|No contradictions found|detected/)
		.first()
		.waitFor({ timeout: 30_000 });
	await settle(400);
}

/** Submit the batch form in paste-text mode and wait for the result. */
async function runBatch(operation, text) {
	await page.goto(`${APP}/batch`);
	await page.getByRole('button', { name: operation }).first().click();
	await page.getByRole('button', { name: 'Paste text' }).click();
	const textarea = page.locator('textarea');
	await textarea.fill(text);
	await page.locator('form button[type="submit"]').click();
	await page
		.getByText(/complete|No contradictions found|detected|Estimated|Prioritized/)
		.first()
		.waitFor({ timeout: 60_000 });
	await settle(600);
}

// 1. Landing page (single text, analyze tab, empty form)
await page.goto(`${APP}/`);
await settle(500);
await page.screenshot({ path: `${OUT}/01-single-analyze-form.png`, fullPage: false });

// 2. Analyze result
await runSingle('Analyze quality', SAMPLE_REQUIREMENTS.split('\n')[0]);
await page.screenshot({ path: `${OUT}/02-single-analyze-result.png`, fullPage: true });

// 3. Generate requirements result
await runSingle('Generate requirements', SAMPLE_INPUT);
await page.screenshot({ path: `${OUT}/03-single-generate-result.png`, fullPage: true });

// 4. Classification result
await runSingle('Classify (FR / NFR)', SAMPLE_REQUIREMENTS.split('\n')[2]);
await page.screenshot({ path: `${OUT}/04-single-classify-result.png`, fullPage: true });

// 5. EARS compliance result
await runSingle('EARS Compliance', SAMPLE_REQUIREMENTS.split('\n')[0]);
await page.screenshot({ path: `${OUT}/05-single-ears-result.png`, fullPage: true });

// 6. Batch analyze dashboard
await runBatch('Analyze quality', SAMPLE_REQUIREMENTS);
await page.screenshot({ path: `${OUT}/06-batch-analyze-dashboard.png`, fullPage: true });

// 7. Batch requirements list view
await page.getByRole('button', { name: 'Requirements', exact: true }).click();
await settle(400);
await page.screenshot({ path: `${OUT}/07-batch-analyze-list.png`, fullPage: true });

// 8. Batch MoSCoW prioritization
await runBatch('MoSCoW Prioritization', SAMPLE_REQUIREMENTS);
await page.screenshot({ path: `${OUT}/08-batch-moscow.png`, fullPage: true });

// 9. Batch effort estimation
await runBatch('Effort Estimation', SAMPLE_REQUIREMENTS);
await page.screenshot({ path: `${OUT}/09-batch-estimation.png`, fullPage: true });

await browser.close();
console.log('Screenshots written to', OUT);
