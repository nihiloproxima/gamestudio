<script setup lang="ts">
import { computed } from "vue";
import { Minus, Network, Plus } from "lucide-vue-next";
import StatusDot from "./StatusDot.vue";
import StatusIcon from "./StatusIcon.vue";
import type { Session } from "../domain/types";
import { go, itemsById, setParallel, statusOf, store } from "../state/store";

/**
 * An orchestration at a glance: how many agents it runs against the limit the user set (changeable here, while it
 * runs), and every item it took on with where it stands, so the work stays in sight once an agent is merged and gone.
 * Its worktree lanes follow in the slot.
 */
const props = defineProps<{ orchestrator: Session; sessions: Session[]; selectedId?: string }>();

const MAX = 8;
const workers = computed(() => props.sessions.filter((s) => s.role === "worker"));
const running = computed(() => workers.value.filter((s) => s.status !== "offline").length);

/** What it took on, in order; an orchestrator started before Studio kept the list falls back on its agents' items. */
const taken = computed(() => {
  const ids = [...props.orchestrator.delegated];
  for (const w of workers.value) if (w.item && !ids.includes(w.item)) ids.push(w.item);
  return ids;
});

const STATUS_TEXT = { waiting: "attend ta réponse", working: "travaille", idle: "au repos", offline: "arrêté" };

interface Row {
  id: string;
  title: string;
  /** Its live agent, or the last one, stopped. */
  agent?: Session;
  state: string;
  /** What the agent said last when its turn ended, or what it asks. */
  said?: string;
}

/**
 * Where an item stands in the orchestration. Without an agent any more, the guide says what happened: merged
 * items stay in review, those set aside go back to todo.
 */
const rows = computed<Row[]>(() =>
  taken.value.map((id) => {
    const item = itemsById.value.get(id);
    const mine = workers.value.filter((w) => w.item === id);
    const agent = mine.find((w) => w.status !== "offline") ?? mine[0];
    let state: string;
    if (agent && agent.status !== "offline") {
      state = agent.status === "idle" && item?.status === "review" ? "à relire" : STATUS_TEXT[agent.status];
    } else if (agent) state = "arrêté";
    else if (item?.status === "review") state = "fusionné";
    else if (item?.status === "done") state = "terminé";
    else if (item?.status === "dropped") state = "abandonné";
    else if (item && ["inbox", "backlog", "todo"].includes(item.status)) state = "laissé de côté";
    else state = "arrêté";
    const live = agent && (agent.status === "idle" || agent.status === "waiting");
    return { id, title: item?.title ?? agent?.title ?? id, agent, state, said: live ? agent.message ?? undefined : undefined };
  }),
);

const limit = computed(() => props.orchestrator.parallel);
const live = computed(() => props.orchestrator.status !== "offline");

function change(by: number) {
  const next = Math.min(MAX, Math.max(1, (limit.value ?? Math.max(running.value, 1)) + by));
  if (next !== limit.value) setParallel(props.orchestrator.id, next);
}

function open(row: Row) {
  if (row.agent && row.agent.status !== "offline") go({ name: "agents", session: row.agent.id });
  else store.drawer = row.id;
}

const orchestratorSaid = computed(() =>
  props.orchestrator.status === "idle" || props.orchestrator.status === "waiting" ? props.orchestrator.message : null,
);
</script>

<template>
  <section class="orchestration">
    <button class="orch-head" :class="{ on: orchestrator.id === selectedId }" @click="go({ name: 'agents', session: orchestrator.id })">
      <Network :size="15" class="orch-icon" />
      <span class="orch-title">{{ orchestrator.title }}</span>
      <StatusDot :status="statusOf(sessions)" />
    </button>
    <p v-if="orchestratorSaid" class="said lead" :class="{ asks: orchestrator.status === 'waiting' }" :title="orchestratorSaid">
      {{ orchestratorSaid }}
    </p>

    <div class="places">
      <span class="count">
        <strong>{{ running }}</strong> agent{{ running > 1 ? "s" : "" }} en cours<template v-if="limit"> sur {{ limit }}</template>
      </span>
      <span class="grow" />
      <div v-if="live" class="stepper" title="Agents en parallèle : l'orchestrateur suit la nouvelle limite dès son prochain studio wait">
        <button type="button" :disabled="(limit ?? running) <= 1" aria-label="Un agent de moins" @click="change(-1)"><Minus :size="12" /></button>
        <span class="code">{{ limit ?? "–" }}</span>
        <button type="button" :disabled="(limit ?? 0) >= MAX" aria-label="Un agent de plus" @click="change(1)"><Plus :size="12" /></button>
      </div>
    </div>

    <ol v-if="rows.length" class="taken">
      <li v-for="r in rows" :key="r.id">
        <button
          class="row"
          :class="{ on: r.agent?.id === selectedId, quiet: !r.agent || r.agent.status === 'offline' }"
          :title="r.title"
          @click="open(r)"
        >
          <StatusDot v-if="r.agent && r.agent.status !== 'offline'" :status="r.agent.status" />
          <StatusIcon v-else :status="itemsById.get(r.id)?.status ?? 'todo'" :size="12" />
          <span class="id code" @click.stop="store.drawer = r.id">{{ r.id }}</span>
          <span class="title">{{ r.title }}</span>
          <span class="state" :class="r.agent?.status">{{ r.state }}</span>
        </button>
        <p v-if="r.said" class="said" :class="{ asks: r.agent?.status === 'waiting' }" :title="r.said">{{ r.said }}</p>
      </li>
    </ol>
    <p v-else class="none muted">Aucun agent lancé pour l'instant</p>

    <slot />
  </section>
</template>

<style scoped>
.orchestration {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 4px 4px 4px 7px;
  border-radius: var(--radius-md);
  background: color-mix(in oklab, var(--accent) 5%, transparent);
  border: 1px solid var(--accent-line);
  box-shadow: inset 2px 0 0 var(--accent);
}
.orch-head {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 6px;
  border-radius: var(--radius-sm);
  text-align: left;
}
.orch-head:hover {
  background: var(--surface-0);
}
.orch-head.on {
  background: var(--accent-soft);
}
.orch-head .dot {
  margin-top: 5px;
}
.orch-icon {
  flex: none;
  margin-top: 1px;
  color: var(--accent);
}
.orch-title {
  flex: 1;
  min-width: 0;
  color: var(--bright);
  font-size: var(--text-sm);
  font-weight: 600;
  font-stretch: 125%;
  line-height: 1.35;
}
.places {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 6px 0 28px;
  font-size: var(--text-xs);
}
.count {
  color: var(--subtext);
  white-space: nowrap;
}
.count strong {
  color: var(--bright);
  font-weight: 650;
}
.grow {
  flex: 1;
}
.stepper {
  display: inline-flex;
  align-items: center;
  padding: 1px;
  border-radius: var(--radius-sm);
  background: var(--crust);
  border: 1px solid var(--line);
}
.stepper button {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 18px;
  border-radius: 3px;
  color: var(--subtext);
}
.stepper button:hover:not(:disabled) {
  background: var(--surface-0);
  color: var(--bright);
}
.stepper button:disabled {
  opacity: 0.35;
}
.stepper span {
  min-width: 16px;
  color: var(--bright);
  font-size: var(--text-xs);
  text-align: center;
}
.taken {
  display: flex;
  flex-direction: column;
  padding: 0 0 2px 20px;
  list-style: none;
}
.row {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  height: 26px;
  padding: 0 6px 0 8px;
  border-radius: var(--radius-sm);
  text-align: left;
  font-size: var(--text-xs);
}
.row:hover {
  background: var(--surface-0);
}
.row.on {
  background: var(--accent-soft);
}
.row.quiet .title {
  color: var(--subtext);
}
.id {
  flex: none;
  color: var(--accent);
  font-size: var(--text-2xs);
  font-weight: 600;
}
.id:hover {
  text-decoration: underline;
}
.title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--text);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.state {
  flex: none;
  color: var(--overlay);
  font-size: var(--text-2xs);
}
.state.working {
  color: var(--st-doing);
}
.state.waiting {
  color: var(--attention);
}
.said {
  margin: -2px 6px 4px 29px;
  overflow: hidden;
  color: var(--subtext);
  font-size: var(--text-2xs);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.said.lead {
  margin: -4px 8px 2px 28px;
}
.said.asks {
  color: var(--attention);
}
.none {
  padding: 0 6px 4px 28px;
  font-size: var(--text-xs);
}
</style>
