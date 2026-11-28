/** The contract with the Rust core (`src-tauri/src/*.rs`); field names follow its camelCase serialization. */

export type ItemKind = "task" | "bug" | "idea";
export type ItemStatus = "inbox" | "backlog" | "todo" | "doing" | "review" | "done" | "dropped";
export type Priority = "urgent" | "high" | "normal" | "low";
export type MilestoneStatus = "planned" | "active" | "done";

export interface ProjectMeta {
  name: string;
  key: string;
  color: string;
  path: string;
  github: string;
  base: string;
  assets: string[];
  setup: string;
  /** Runs the game; when empty, the core reads it from the repo (Godot). */
  run: string;
}

export interface Project extends ProjectMeta {
  id: string;
  vision: string;
  /** The repo is checked out at `path` on this machine. */
  present: boolean;
}

export interface MilestoneMeta {
  title: string;
  status: MilestoneStatus;
  target?: string;
  order: number;
}

export interface Milestone extends MilestoneMeta {
  id: string;
  goal: string;
}

export interface Item {
  id: string;
  project: string;
  title: string;
  kind: ItemKind;
  status: ItemStatus;
  priority: Priority;
  milestone?: string;
  labels: string[];
  created: string;
  updated: string;
  closed?: string;
  body: string;
}

export interface ItemDraft {
  title: string;
  kind: ItemKind;
  status?: ItemStatus;
  priority?: Priority;
  milestone?: string;
  labels?: string[];
  body?: string;
}

export interface ItemPatch {
  title?: string;
  kind?: ItemKind;
  status?: ItemStatus;
  priority?: Priority;
  /** "" detaches the item from its milestone. */
  milestone?: string;
  labels?: string[];
  body?: string;
  baseUpdated?: string;
}

/** Ordered from most to least urgent: the first one found wins. */
export type AgentStatus = "waiting" | "working" | "idle" | "offline";
export const STATUS_PRIORITY: AgentStatus[] = ["waiting", "working", "idle", "offline"];

/** `game` is the game itself, running (`sessionPlay`): not an agent one can start from the launch sheet. */
export type AgentKind = "claude" | "codex" | "opencode" | "shell" | "game";

/** An agent's effort level, as its model takes it (`agentOptions`). */
export type Effort = string;
/** Claude Code's effort levels, lowest first (`claude --effort`); the orchestrator sets them for its agents. */
export const EFFORTS: Effort[] = ["low", "medium", "high", "xhigh", "max"];

/** A model an agent can run; `id` goes to the agent as `--model` (Claude) or `-m` (Codex). */
export interface AgentModel {
  id: string;
  label: string;
  efforts: Effort[];
}

/** What an agent can run: its models, and the efforts available when no model is picked. */
export interface AgentOptions {
  models: AgentModel[];
  efforts: Effort[];
}

export interface Session {
  /** Also its tmux session name. */
  id: string;
  project: string;
  item: string | null;
  title: string;
  agent: AgentKind;
  cwd: string;
  branch: string | null;
  created: string;
  claudeSession: string | null;
  status: AgentStatus;
  statusAt: string;
  message: string | null;
  /** The session that launched this one with `studio start`. */
  parent: string | null;
  /** Unattended sessions: the orchestrator, and the agents it launched. A free session's mission otherwise. */
  role: "orchestrator" | "worker" | "groom" | "brainstorm" | "review" | "qa" | null;
  /** The model the agent runs; its own default when null. */
  model: string | null;
  /** The agent's effort; its own default when null. */
  effort: Effort | null;
  /** An orchestrator's: the effort the user set for all its agents; null when it picks each agent's. */
  workerEffort: Effort | null;
  /** An orchestrator's: how many of its agents may run at once; the user can change it while it runs. */
  parallel: number | null;
  /** An orchestrator's: the items its agents were started on, in order. */
  delegated: string[];
  /** A Claude session running its work as a Claude Code workflow: its own subagents, out of Studio's sight. */
  workflow: boolean;
}

export interface StartRequest {
  project: string;
  item?: string;
  agent: AgentKind;
  place: "main" | "worktree" | "path";
  branch?: string;
  path?: string;
  prompt?: string;
  /** A free session's mission, no item: groom the roadmap or brainstorm it. */
  preset?: "groom" | "brainstorm" | null;
  /** One of the agent's models (`agentOptions`); its default without one. */
  model?: string;
  /** An effort the model takes; the agent's default without one. */
  effort?: Effort;
  /** Claude only, with an item or a prompt: it runs the work as a workflow of its own subagents. */
  workflow?: boolean;
}

export interface OrchestrateRequest {
  project: string;
  parallel: number;
  prompt: string;
  /** The orchestrator's own; xhigh by default. */
  effort: Effort;
  /** Every agent's; null leaves each one to the orchestrator. */
  workerEffort: Effort | null;
}

export interface Worktree {
  path: string;
  branch: string | null;
  head: string;
  main: boolean;
  locked: boolean;
  dirty: number;
  ahead: number;
  behind: number;
  lastCommit: string | null;
  lastCommitAt: string | null;
}

export type CheckState = "pass" | "fail" | "pending" | "none";

export interface PullRequest {
  number: number;
  title: string;
  state: "draft" | "open" | "merged" | "closed";
  branch: string;
  base: string;
  url: string;
  author: string;
  updatedAt: string;
  mergedAt: string | null;
  additions: number;
  deletions: number;
  review: "approved" | "changes" | "required" | "none";
  checks: CheckState;
}

export interface Asset {
  path: string;
  rel: string;
  kind: "image" | "audio" | "video" | "model" | "source" | "font";
  size: number;
  /** Milliseconds since the epoch. */
  modified: number;
}

export interface SyncStatus {
  syncing: boolean;
  lastSync: string | null;
  /** One line per game in error, prefixed by its name. */
  error: string | null;
  pending: number;
  /** Where each game's data is pushed (its repo's `studio` branch), by project id. */
  remotes: Record<string, string>;
  /** What the last sync merged that is worth knowing. */
  notice: string | null;
}

export interface UpdateStatus {
  current: string;
  /** `disabled` when not running from an installed app (dev build); `ready` once installed, until a restart. */
  state: "disabled" | "idle" | "checking" | "installing" | "ready" | "error";
  latest: string | null;
  error: string | null;
  checkedAt: string | null;
}

export const STATUSES: { id: ItemStatus; label: string }[] = [
  { id: "inbox", label: "À trier" },
  { id: "backlog", label: "Backlog" },
  { id: "todo", label: "À faire" },
  { id: "doing", label: "En cours" },
  { id: "review", label: "En revue" },
  { id: "done", label: "Fait" },
  { id: "dropped", label: "Abandonné" },
];

export const KINDS: { id: ItemKind; label: string }[] = [
  { id: "task", label: "Tâche" },
  { id: "bug", label: "Bug" },
  { id: "idea", label: "Idée" },
];

export const PRIORITIES: { id: Priority; label: string }[] = [
  { id: "urgent", label: "Urgent" },
  { id: "high", label: "Haute" },
  { id: "normal", label: "Normale" },
  { id: "low", label: "Basse" },
];

export const MILESTONE_STATUSES: { id: MilestoneStatus; label: string }[] = [
  { id: "planned", label: "À venir" },
  { id: "active", label: "En cours" },
  { id: "done", label: "Atteint" },
];

export const AGENTS: { id: AgentKind; label: string }[] = [
  { id: "claude", label: "Claude" },
  { id: "codex", label: "Codex" },
  { id: "opencode", label: "OpenCode" },
  { id: "shell", label: "Terminal" },
];

export const label = <T extends string>(list: { id: T; label: string }[], id: T) =>
  list.find((x) => x.id === id)?.label ?? id;
