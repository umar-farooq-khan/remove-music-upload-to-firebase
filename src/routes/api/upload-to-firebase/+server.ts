import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getSupabaseAdmin } from '$lib/server/supabase';

const PYTHON_API_BASE = env.PUBLIC_API_BASE ?? 'http://localhost:8000';
const STORAGE_BUCKET = 'videos';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { job_id } = await request.json();
		if (!job_id || typeof job_id !== 'string') {
			return json({ error: 'job_id required' }, { status: 400 });
		}

		const videoRes = await fetch(`${PYTHON_API_BASE}/api/media/${job_id}.mp4`);
		if (!videoRes.ok) {
			return json({ error: 'Video not found from backend' }, { status: 404 });
		}

		const buffer = await videoRes.arrayBuffer();
		const supabase = getSupabaseAdmin();

		const { error: uploadError } = await supabase.storage
			.from(STORAGE_BUCKET)
			.upload(`${job_id}.mp4`, buffer, {
				contentType: 'video/mp4',
				upsert: true
			});

		if (uploadError) throw uploadError;

		const { data: urlData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(`${job_id}.mp4`);
		const publicUrl = urlData.publicUrl;

		const { error: dbError } = await supabase
			.from('videos')
			.upsert({ job_id, url: publicUrl }, { onConflict: 'job_id' });

		if (dbError) throw dbError;

		return json({ shareableUrl: publicUrl, job_id });
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'Upload failed';
		return json({ error: message }, { status: 500 });
	}
};
