import type { PageServerLoad } from './$types';
import { env } from '$env/dynamic/private';

const API_BASE = env.PUBLIC_API_BASE ?? 'http://localhost:8000';

export const load: PageServerLoad = async () => {
	let ok = false;
	let statusCode: number | null = null;
	let error: string | null = null;
	try {
		const res = await fetch(`${API_BASE}/`, { method: 'HEAD' });
		ok = res.ok || res.status < 500;
		statusCode = res.status;
	} catch (e) {
		error = e instanceof Error ? e.message : String(e);
	}
	return {
		apiBase: API_BASE,
		ok,
		statusCode,
		error
	};
};
