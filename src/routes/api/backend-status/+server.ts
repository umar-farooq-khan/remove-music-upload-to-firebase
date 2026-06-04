import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';

const API_BASE = env.PUBLIC_API_BASE ?? 'http://localhost:8000';

export const GET: RequestHandler = async () => {
	try {
		const res = await fetch(`${API_BASE}/`, { method: 'HEAD' });
		const ok = res.ok || res.status < 500;
		if (ok) {
			return json({ status: 'ok', message: 'backend is working' });
		}
		return json({ status: 'error', message: 'backend returned error', statusCode: res.status }, { status: 502 });
	} catch (e) {
		const error = e instanceof Error ? e.message : String(e);
		return json({ status: 'error', message: 'backend is not reachable', error }, { status: 503 });
	}
};
