// Loaded on first open. The filters mirror the SQL shown, so DuckDB-WASM can
// later run that SQL against career.json in their place.
import career from '../career.json';

type Row = (typeof career)[number];
type Preset = { where?: string; test: (row: Row) => boolean; measure: 'count' | 'teamSpan' };

const presets: Record<string, Preset> = {
	all: { test: () => true, measure: 'count' },
	fast: { where: "daysToProd < 90 AND status = 'Production'", test: (r) => r.daysToProd !== null && r.daysToProd < 90 && r.status === 'Production', measure: 'count' },
	lead: { where: 'teamSpan IS NOT NULL', test: (r) => r.teamSpan !== null, measure: 'teamSpan' },
	bi: { where: "domain = 'BI & Data Marketplace'", test: (r) => r.domain === 'BI & Data Marketplace', measure: 'count' },
};
const domains = [...new Set(career.map((r) => r.domain))];
const haystack = (r: Row) => [r.title, r.domain, r.status, r.techStack.join(' '), r.summary, r.impactMetric].join(' ').toLowerCase();

function run(name: string, query: string) {
	const { where, test, measure } = presets[name];
	const rows = career
		.filter((r) => test(r) && haystack(r).includes(query))
		.sort((a, b) => (name === 'lead' ? b.teamSpan! - a.teamSpan! : b.year.localeCompare(a.year)) || a.id - b.id);
	const bars = domains.map((domain) => {
		const mine = rows.filter((r) => r.domain === domain);
		if (measure === 'count') return mine.length;
		const values = mine.map((r) => r.teamSpan).filter((v) => v !== null);
		return values.length ? Math.round(values.reduce((t, v) => t + v, 0) / values.length) : 0;
	});
	const search = query && `contains(lower(concat_ws(' ', title, domain, status, array_to_string(techStack, ' '), summary, impactMetric)), '${query.replaceAll("'", "''")}')`;
	const conditions = [where, search].filter(Boolean).join('\n  AND ');
	const sql = `SELECT title, domain, teamSpan, daysToProd, status, impactMetric, year\nFROM 'career.json'\n${conditions ? `WHERE ${conditions}\n` : ''}ORDER BY ${name === 'lead' ? 'teamSpan' : 'year'} DESC, id;`;
	return { rows, bars, sql, measure };
}

// The largest value a bar can show, so lengths stay comparable between filters.
const scale = { count: Math.max(...domains.map((d) => career.filter((r) => r.domain === d).length)), teamSpan: Math.max(...career.map((r) => r.teamSpan ?? 0)) };
const memo = new Map<string, ReturnType<typeof run>>();
let started = false;

export function start(panel: HTMLElement) {
	if (started) return;
	started = true;
	const find = <T extends Element>(selector: string) => panel.querySelector<T>(selector)!;
	const input = find<HTMLInputElement>('input');
	const body = find('tbody');
	const chips = [...panel.querySelectorAll<HTMLButtonElement>('[data-preset]')];
	const toggle = find<HTMLButtonElement>('[data-sql]');
	const drawer = find('pre');
	const bars = [...panel.querySelectorAll<HTMLElement>('.bar')];
	let preset = 'all';

	const cell = (label: string, text: string, note?: string) => {
		const td = document.createElement('td');
		td.dataset.label = label;
		td.textContent = text;
		if (note) td.append(Object.assign(document.createElement('small'), { textContent: note }));
		return td;
	};

	function render() {
		const query = input.value.trim().toLowerCase();
		const key = `${preset}|${query}`;
		const result = memo.get(key) ?? run(preset, query);
		memo.set(key, result);
		body.replaceChildren(...result.rows.map((r) => {
			const tr = document.createElement('tr');
			tr.append(
				cell('Project', r.title, `${r.summary} ${r.techStack.join(', ')}.`),
				cell('Domain', r.domain),
				cell('Team', r.teamSpan === null ? '–' : String(r.teamSpan)),
				cell('Days to prod', r.daysToProd === null ? '–' : String(r.daysToProd)),
				cell('Status', r.status),
				cell('Impact', r.impactMetric),
				cell('Year', r.year),
			);
			return tr;
		}));
		find('[role="status"]').textContent = result.rows.length ? `${result.rows.length} of ${career.length} projects` : preset === 'fast' ? 'No delivery times recorded yet' : 'Nothing matches';
		find('figcaption').textContent = result.measure === 'teamSpan' ? 'Average team span by domain' : 'Projects by domain';
		bars.forEach((bar, i) => {
			bar.querySelector<HTMLElement>('i')!.style.transform = `scaleX(${result.bars[i] / scale[result.measure]})`;
			bar.querySelector('b')!.textContent = result.bars[i] ? String(result.bars[i]) : '–';
		});
		drawer.textContent = result.sql;
		for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.preset === preset));
	}

	for (const chip of chips) chip.addEventListener('click', () => { preset = chip.dataset.preset!; render(); });
	input.addEventListener('input', render);
	toggle.addEventListener('click', () => toggle.setAttribute('aria-pressed', String(toggle.getAttribute('aria-pressed') !== 'true')));
	render();
}
