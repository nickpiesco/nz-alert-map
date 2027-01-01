<script lang="ts">
  import { SEVERITY_COLOR, severityLabel } from '$lib/severity';
  import { formatNzTime } from '$lib/time';
  import type { Alert } from '$lib/types';

  let {
    alerts,
    selectedId,
    onselect,
    emptyText = 'No current alerts.'
  }: {
    alerts: Alert[];
    selectedId?: string;
    onselect: (id: string) => void;
    emptyText?: string;
  } = $props();

  function meta(alert: Alert): string {
    return [
      severityLabel(alert),
      alert.quake && `M${alert.quake.magnitude}`,
      alert.expires ? `until ${formatNzTime(alert.expires)}` : formatNzTime(alert.updated)
    ]
      .filter(Boolean)
      .join(' · ');
  }
</script>

{#if alerts.length === 0}
  <p class="empty">{emptyText}</p>
{:else}
  <ul>
    {#each alerts as alert (alert.id)}
      <li>
        <button
          class:selected={alert.id === selectedId}
          onclick={() => onselect(alert.id)}
          style:--color={SEVERITY_COLOR[alert.severity]}
        >
          <span class="title">{alert.title}</span>
          <span class="meta">{meta(alert)}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  button {
    display: block;
    width: 100%;
    text-align: left;
    background: transparent;
    color: inherit;
    font: inherit;
    border: 0;
    border-left: 6px solid var(--color);
    border-bottom: 1px solid #333;
    padding: 0.75rem 1rem;
    cursor: pointer;
  }
  button:hover,
  button.selected {
    background: #2a2a2a;
  }
  button.selected {
    outline: 2px solid #fff;
    outline-offset: -2px;
  }
  .title {
    display: block;
    font-weight: 600;
  }
  .meta {
    display: block;
    font-size: 0.8rem;
    color: #aaa;
    margin-top: 0.2rem;
  }
  .empty {
    padding: 1rem;
    color: #aaa;
  }
</style>
