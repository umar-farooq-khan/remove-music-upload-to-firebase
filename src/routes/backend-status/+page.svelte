<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import '../../app.css';

	let { data } = $props();
</script>

<main>
	<h1>Backend Status</h1>
	<p class="subtitle">Check if the MusicMute backend is running</p>

	<div class="info">
		<p><strong>API Base:</strong> {data.apiBase}</p>
		{#if data.error}
			<div class="status down">
				<span class="indicator"></span>
				<p>Backend is not reachable</p>
				<p class="error-msg">{data.error}</p>
			</div>
		{:else}
			<div class="status {data.ok ? 'up' : 'down'}">
				<span class="indicator"></span>
				<p>{data.ok ? 'Backend is running' : 'Backend returned error'}</p>
				{#if data.statusCode !== null}
					<p class="status-code">HTTP {data.statusCode}</p>
				{/if}
			</div>
		{/if}
	</div>

	<div class="actions">
		<button class="btn" onclick={() => invalidateAll()}>Refresh</button>
		<a href="/" class="btn secondary">Back to app</a>
	</div>
</main>

<style>
	main {
		max-width: 480px;
		width: 100%;
		padding: 2rem;
		text-align: center;
	}

	h1 {
		font-size: 2rem;
		font-weight: 700;
		margin-bottom: 0.5rem;
		background: linear-gradient(135deg, #7c6aef, #c084fc);
		background-clip: text;
		-webkit-background-clip: text;
		-webkit-text-fill-color: transparent;
	}

	.subtitle {
		color: #888;
		margin-bottom: 2rem;
	}

	.info {
		background: #1a1a1a;
		border-radius: 8px;
		padding: 1.5rem;
		margin-bottom: 1.5rem;
		text-align: left;
	}

	.status {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		margin-top: 1rem;
	}

	.indicator {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		animation: pulse 2s ease-in-out infinite;
	}

	.status.up .indicator {
		background: #22c55e;
	}

	.status.down .indicator {
		background: #ef4444;
	}

	@keyframes pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.5;
		}
	}

	.error-msg,
	.status-code {
		color: #888;
		font-size: 0.9rem;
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

	.btn:hover {
		background: #6a56e0;
	}

	.btn.secondary {
		background: #333;
	}

	.btn.secondary:hover {
		background: #444;
	}

	.actions {
		display: flex;
		gap: 0.75rem;
		justify-content: center;
		flex-wrap: wrap;
	}
</style>
