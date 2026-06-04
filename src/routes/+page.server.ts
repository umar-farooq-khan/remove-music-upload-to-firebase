import type { Actions } from './$types';
import { env } from '$env/dynamic/private';

const API_BASE = env.PUBLIC_API_BASE ?? 'http://localhost:8000';

export const actions: Actions = {
	submit: async ({ request }) => {
		const data = await request.formData();
		const url = data.get('url') as string;

		const res = await fetch(`${API_BASE}/api/jobs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ url })
		});

		if (!res.ok) {
			return { error: 'Failed to submit job' };
		}

		const job = await res.json();
		return { job_id: job.job_id };
	}
};
