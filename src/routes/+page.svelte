<script lang="ts">
	import { enhance } from '$app/forms';
	import { env } from '$env/dynamic/public';
	import '../app.css';

	const API_BASE = env.PUBLIC_API_BASE ?? 'http://localhost:8000';

	let url = $state('');
	let jobId = $state<string | null>(null);
	let job = $state<{ status: string; result_url?: string; error?: string } | null>(null);
	let submitting = $state(false);
	let formEl: HTMLFormElement | undefined;
	let shareableUrl = $state<string | null>(null);
	let uploadingToFirebase = $state(false);

	let status = $derived(job?.status ?? 'idle');
	let isPolling = $derived(status === 'pending' || status === 'processing');

	let pollTimer: ReturnType<typeof setInterval> | undefined;

	async function pollJob(id: string) {
		clearInterval(pollTimer);
		pollTimer = setInterval(async () => {
			try {
				const res = await fetch(`${API_BASE}/api/jobs/${id}`);
				if (res.ok) {
					job = await res.json();
					if (job && (job.status === 'done' || job.status === 'error')) {
						clearInterval(pollTimer);
						if (job.status === 'done' && job.result_url && !shareableUrl && !uploadingToFirebase) {
							uploadingToFirebase = true;
							try {
								const uploadRes = await fetch('/api/upload-to-firebase', {
									method: 'POST',
									headers: { 'Content-Type': 'application/json' },
									body: JSON.stringify({ job_id: id })
								});
								if (uploadRes.ok) {
									const data = await uploadRes.json();
									shareableUrl = data.shareableUrl ?? null;
								}
							} finally {
								uploadingToFirebase = false;
							}
						}
					}
				}
			} catch {
			}
		}, 2000);
	}

	let uploading = $state(false);

	async function handleUpload(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		uploading = true;
		try {
			const formData = new FormData();
			formData.append('file', file);
			const res = await fetch(`${API_BASE}/api/jobs/upload`, {
				method: 'POST',
				body: formData
			});
			if (res.ok) {
				const data = await res.json();
				jobId = data.job_id;
				job = { status: 'pending' };
				pollJob(jobId);
			}
		} finally {
			uploading = false;
			input.value = '';
		}
	}

	function reset() {
		clearInterval(pollTimer);
		url = '';
		jobId = null;
		job = null;
		submitting = false;
		uploading = false;
		shareableUrl = null;
		uploadingToFirebase = false;
	}

	function useTestVideo() {
		url = 'https://www.youtube.com/shorts/9BSuHetUXHg';
		formEl?.requestSubmit();
	}

	async function copyShareableUrl() {
		const urlToCopy = shareableUrl;
		if (!urlToCopy) return;
		await navigator.clipboard.writeText(urlToCopy);
	}
</script>

<main>
	<h1>MusicMute</h1>
	<p class="subtitle">Remove background music from any video. Keep the voices.</p>

	{#if status === 'done' && job?.result_url}
		<div class="result">
			<video controls src="{shareableUrl ?? API_BASE + job.result_url}" width="100%">
				<track kind="captions" />
			</video>
			{#if uploadingToFirebase}
				<p class="upload-status">Uploading to cloud...</p>
			{:else if shareableUrl}
				<div class="shareable-url">
					<label>Shareable link:</label>
					<div class="url-row">
						<input type="text" readonly value={shareableUrl} />
						<button class="btn" onclick={copyShareableUrl}>Copy</button>
					</div>
				</div>
			{/if}
			<div class="actions">
				<a href="{API_BASE}{job.result_url}" download class="btn">Download</a>
				<button class="btn secondary" onclick={reset}>Process another</button>
			</div>
		</div>
	{:else}
		<form
			bind:this={formEl}
			method="POST"
			action="?/submit"
			use:enhance={() => {
				submitting = true;
				return async ({ result }) => {
					submitting = false;
					if (result.type === 'success' && result.data?.job_id) {
						jobId = result.data.job_id as string;
						job = { status: 'pending' };
						pollJob(jobId);
					}
				};
			}}
		>
			<div class="input-group">
				<input
					type="url"
					name="url"
					bind:value={url}
					placeholder="Paste YouTube or Instagram link..."
					required
					disabled={isPolling || submitting}
				/>
				<button type="submit" class="btn" disabled={!url || isPolling || submitting}>
					{#if submitting}
						Submitting...
					{:else}
						Remove Music
					{/if}
				</button>
			</div>
			<button type="button" class="btn test-btn" onclick={useTestVideo} disabled={isPolling || submitting}>
				Quick test (YouTube Shorts)
			</button>
		</form>

		<div class="divider">or</div>

		<label class="upload-btn btn secondary" class:disabled={isPolling || submitting || uploading}>
			{#if uploading}
				Uploading...
			{:else}
				Upload a video file
			{/if}
			<input
				type="file"
				accept="video/*"
				onchange={handleUpload}
				disabled={isPolling || submitting || uploading}
				hidden
			/>
		</label>

		{#if isPolling}
			<div class="status">
				<div class="spinner"></div>
				<p>
					{#if status === 'pending'}
						Queued... waiting to start
					{:else if status === 'processing'}
						Processing... removing background music
					{/if}
				</p>
			</div>
		{/if}

		{#if status === 'error'}
			<div class="error">
				<p>Something went wrong: {job?.error ?? 'Unknown error'}</p>
				<button class="btn secondary" onclick={reset}>Try again</button>
			</div>
		{/if}
	{/if}
</main>

<style>
	main {
		max-width: 600px;
		width: 100%;
		padding: 2rem;
		text-align: center;
	}

	h1 {
		font-size: 2.5rem;
		font-weight: 700;
		margin-bottom: 0.5rem;
		background: linear-gradient(135deg, #7c6aef, #c084fc);
		-webkit-background-clip: text;
		-webkit-text-fill-color: transparent;
	}

	.subtitle {
		color: #888;
		margin-bottom: 2rem;
	}

	.input-group {
		display: flex;
		gap: 0.5rem;
	}

	input[type='url'] {
		flex: 1;
		padding: 0.75rem 1rem;
		border-radius: 8px;
		border: 1px solid #333;
		background: #1a1a1a;
		color: #e0e0e0;
		font-size: 1rem;
	}

	input[type='url']::placeholder {
		color: #555;
	}

	input[type='url']:focus {
		outline: none;
		border-color: #7c6aef;
	}

	.btn {
		padding: 0.75rem 1.5rem;
		border-radius: 8px;
		border: none;
		background: #7c6aef;
		color: white;
		font-size: 1rem;
		font-weight: 600;
		cursor: pointer;
		text-decoration: none;
		display: inline-block;
	}

	.btn:hover:not(:disabled) {
		background: #6a56e0;
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn.secondary {
		background: #333;
	}

	.btn.secondary:hover {
		background: #444;
	}

	.status {
		margin-top: 2rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
	}

	.spinner {
		width: 32px;
		height: 32px;
		border: 3px solid #333;
		border-top-color: #7c6aef;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.error {
		margin-top: 2rem;
		color: #ef4444;
	}

	.result {
		margin-top: 1rem;
	}

	.result video {
		border-radius: 8px;
		margin-bottom: 1rem;
	}

	.actions {
		display: flex;
		gap: 0.75rem;
		justify-content: center;
	}

	.upload-status {
		color: #888;
		margin: 0.5rem 0;
		font-size: 0.9rem;
	}

	.shareable-url {
		text-align: left;
		margin: 1rem 0;
	}

	.shareable-url label {
		display: block;
		color: #888;
		font-size: 0.85rem;
		margin-bottom: 0.25rem;
	}

	.url-row {
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}

	.url-row input {
		flex: 1;
		padding: 0.5rem 0.75rem;
		border-radius: 8px;
		border: 1px solid #333;
		background: #1a1a1a;
		color: #e0e0e0;
		font-size: 0.85rem;
	}

	.divider {
		margin: 1rem 0;
		color: #555;
		font-size: 0.9rem;
	}

	.upload-btn {
		cursor: pointer;
		display: inline-block;
	}

	.upload-btn.disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.test-btn {
		margin-top: 0.75rem;
		font-size: 0.9rem;
		background: #333;
	}

	.test-btn:hover:not(:disabled) {
		background: #444;
	}
</style>
