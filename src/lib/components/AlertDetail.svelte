<script lang="ts">
  import { SEVERITY_COLOR, severityLabel } from '$lib/severity';
  import { formatNzTime } from '$lib/time';
  import type { Alert } from '$lib/types';

  let { alert, onback }: { alert: Alert; onback: () => void } = $props();
</script>

{#snippet location()}
  {#if alert.areas[0]?.description}
    <p class="area">{alert.areas.map((a) => a.description).join(' · ')}</p>
  {/if}
{/snippet}

<article style:--color={SEVERITY_COLOR[alert.severity]}>
  <button class="back" onclick={onback}>← All alerts</button>
  <h2>{alert.title}</h2>

  {#if !alert.quake}
    {@render location()}
  {/if}
  {#if severityLabel(alert)}
    <p class="badge">{severityLabel(alert)}</p>
  {/if}

  {#if alert.quake}
    <p>Magnitude {alert.quake.magnitude} · depth {alert.quake.depthKm} km</p>
  {/if}

  <p>{alert.description}</p>

  {#if alert.instruction}
    <h3>What to do</h3>
    <p>{alert.instruction}</p>
  {/if}

  <dl>
    {#if alert.onset}
      <dt>{alert.quake ? 'Occurred' : 'Starts'}</dt>
      <dd>{formatNzTime(alert.onset)}</dd>
    {/if}
    {#if alert.expires}
      <dt>Expires</dt>
      <dd>{formatNzTime(alert.expires)}</dd>
    {/if}
    <dt>Updated</dt>
    <dd>{formatNzTime(alert.updated)}</dd>
  </dl>

  {#if alert.quake}
    {@render location()}
  {/if}

  {#if alert.sourceUrl}
    <!-- External source link, not an app route: resolve() does not apply. -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a href={alert.sourceUrl} target="_blank" rel="noopener noreferrer">View at source ↗</a>
  {/if}
</article>

<style>
  article {
    padding: 1rem;
    border-top: 6px solid var(--color);
  }
  h2 {
    margin: 0.75rem 0 0.25rem;
    font-size: 1.15rem;
  }
  h3 {
    margin: 1rem 0 0.25rem;
    font-size: 0.95rem;
  }
  .badge {
    margin: 0 0 0.75rem;
    color: var(--color);
    font-weight: 600;
  }
  .back {
    background: none;
    border: 0;
    color: #9ecae1;
    font: inherit;
    padding: 0;
    cursor: pointer;
  }
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.25rem 0.75rem;
    font-size: 0.9rem;
  }
  dt {
    color: #aaa;
  }
  dd {
    margin: 0;
  }
  .area {
    margin: 0 0 0.75rem;
    color: #aaa;
    font-size: 0.85rem;
  }
  a {
    color: #9ecae1;
  }
</style>
