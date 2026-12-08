/** Browser mode (`pnpm dev` without Tauri): an in-memory studio, so the UI can be designed and checked anywhere. */
import type {
  AgentOptions,
  Asset,
  Item,
  ItemDraft,
  ItemPatch,
  Milestone,
  Project,
  PullRequest,
  Session,
  SyncStatus,
  UpdateStatus,
  Worktree,
} from "../domain/types";
import type { Api } from "./api";

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const projects: Project[] = [
  {
    id: "frostholm",
    name: "Frostholm",
    key: "FRO",
    color: "#8bd5ca",
    path: "~/code/frostholm",
    github: "ada/frostholm",
    base: "origin/main",
    assets: ["assets", "content", "ui"],
    setup: "",
    run: "",
    vision:
      "Survie coop en 2D (Godot). Un îlot, des saisons rudes, des maîtrises qui se gagnent en jouant.\n\n- Jouable à 4 en ligne\n- Une boucle survie → progression → donjon",
    present: true,
  },
  {
    id: "ember",
    name: "Ember",
    key: "EMB",
    color: "#ef9f76",
    path: "~/code/ember",
    github: "ada/ember",
    base: "origin/main",
    assets: ["assets"],
    setup: "",
    run: "",
    vision: "Jeu idle contemplatif : le lac à l'aube, la forêt l'après-midi, le feu de camp la nuit.",
    present: true,
  },
  {
    id: "neon-city",
    name: "Neon City",
    key: "NEO",
    color: "#ff79c6",
    path: "~/code/neon-city",
    github: "ada/neon-city",
    base: "origin/next",
    assets: ["packages/assets/src"],
    setup: "pnpm install --frozen-lockfile",
    run: "pnpm dev",
    vision: "City-builder géolocalisé : acheter des lieux réels, gagner Coins et Réputation, saisons classées.",
    present: true,
  },
];

const milestones: Record<string, Milestone[]> = {
  frostholm: [
    { id: "jalon-0-technique", title: "Jalon 0 : technique", status: "done", order: 0, target: "2026-08-15", goal: "Réseau, sauvegarde, base de contenu." },
    { id: "jalon-1-combat", title: "Jalon 1 : combat", status: "done", order: 1, target: "2026-09-10", goal: "On se bat à plusieurs contre des ennemis lisibles." },
    { id: "jalon-2-survie", title: "Jalon 2 : survie", status: "done", order: 2, target: "2026-10-01", goal: "Faim, froid, abri : on survit une semaine de jeu." },
    { id: "jalon-3-progression", title: "Jalon 3 : progression", status: "active", order: 3, target: "2026-11-15", goal: "**Fait quand** les maîtrises, arbres et armures donnent envie de rejouer une heure de plus." },
    { id: "jalon-4-v0-1", title: "Jalon 4 : v0.1", status: "planned", order: 4, target: "2026-12-20", goal: "Une version jouable à montrer à 10 amis." },
  ],
  ember: [
    { id: "lots-30", title: "Lots 30 à 40 : la veillée", status: "active", order: 0, target: "2026-11-05", goal: "Les récits du soir et le camp qui s'étoffe." },
    { id: "steam", title: "Page Steam", status: "planned", order: 1, goal: "Capsule, trailer, wishlist." },
  ],
  "neon-city": [{ id: "saison-12", title: "Saison 12", status: "active", order: 0, target: "2026-11-30", goal: "Gangs v2, économie revue." }],
};

const item = (project: string, n: number, title: string, kind: Item["kind"], status: Item["status"], extra: Partial<Item> = {}): Item => ({
  id: `${projects.find((p) => p.id === project)!.key}-${n}`,
  project,
  title,
  kind,
  status,
  priority: "normal",
  labels: [],
  created: ago(60 * 24 * (20 - n)),
  updated: ago(n * 37),
  body: "",
  ...extra,
});

const items: Item[] = [
  item("frostholm", 1, "Armures : slot de torse et de jambes", "task", "doing", { priority: "high", milestone: "jalon-3-progression", labels: ["progression"], body: "Les armures donnent de la défense et un malus de vitesse.\n\n- [x] Slots dans l'inventaire\n- [ ] Rendu sur le personnage\n- [ ] Réglages dans `content/armors/`" }),
  item("frostholm", 2, "Bâton de feu : la Nova repousse trop loin", "bug", "doing", { priority: "urgent", milestone: "jalon-3-progression", labels: ["combat"] }),
  item("frostholm", 3, "Arbre du bâton de glace", "task", "todo", { milestone: "jalon-3-progression" }),
  item("frostholm", 4, "Talents : afficher le coût en points", "task", "review", { milestone: "jalon-3-progression", priority: "high" }),
  item("frostholm", 5, "Refonte des gestes de combat", "idea", "backlog", { body: "Poses, rythme, contact. Après les systèmes." }),
  item("frostholm", 6, "Un corbeau qui vole les graines", "idea", "inbox"),
  item("frostholm", 7, "Le froid ralentit la régénération d'endurance", "idea", "inbox"),
  item("frostholm", 8, "Crash en rejoignant une partie pendant la nuit", "bug", "inbox", { priority: "high" }),
  item("frostholm", 9, "Maîtrise de l'arc", "task", "done", { milestone: "jalon-3-progression", closed: ago(60 * 30) }),
  item("frostholm", 10, "Bâton de feu : boules en crescendo", "task", "done", { milestone: "jalon-3-progression", closed: ago(60 * 8) }),
  item("frostholm", 11, "Écran titre", "task", "todo", { milestone: "jalon-4-v0-1", priority: "low" }),
  item("frostholm", 12, "Plus de choix dans les arbres de talents", "idea", "backlog"),
  item("frostholm", 13, "Inventaire : trier par poids", "task", "review", { milestone: "jalon-3-progression" }),
  item("ember", 1, "Le récit du troisième talisman", "task", "doing", { milestone: "lots-30" }),
  item("ember", 2, "La flûte joue faux la nuit de pluie", "bug", "todo", { priority: "high" }),
  item("ember", 3, "Un renard qui vient se chauffer au feu", "idea", "inbox"),
  item("neon-city", 1, "Gangs : le QG se pose une fois pour toutes", "task", "review", { milestone: "saison-12", priority: "high" }),
  item("neon-city", 2, "Le Neon Katana ignore la Surveillance", "bug", "done", { closed: ago(300) }),
];

const sessions: Session[] = [
  { id: "orchestration-0930", project: "frostholm", item: null, title: "Jalon 3 : armures et Nova (FRO-1, FRO-2)", agent: "claude", cwd: "/Users/ada/.studio/worktrees/frostholm/orchestration-2026-10-29-0930", branch: "orchestration-2026-10-29-0930", created: ago(60), claudeSession: null, status: "working", statusAt: ago(3), message: null, parent: null, role: "orchestrator", effort: "xhigh", workerEffort: null, model: null, parallel: 3, delegated: ["FRO-13", "FRO-1", "FRO-2"], workflow: false },
  { id: "fro-1-claude", project: "frostholm", item: "FRO-1", title: "Armures : slot de torse et de jambes", agent: "claude", cwd: "/Users/ada/.studio/worktrees/frostholm/fro-1-armures", branch: "fro-1-armures", created: ago(95), claudeSession: null, status: "waiting", statusAt: ago(4), message: "Claude a besoin de ta permission pour lancer godot --headless", parent: "orchestration-0930", role: "worker", effort: "high", workerEffort: null, model: null, parallel: null, delegated: [], workflow: false },
  { id: "fro-2-claude", project: "frostholm", item: "FRO-2", title: "Bâton de feu : la Nova repousse trop loin", agent: "claude", cwd: "/Users/ada/.studio/worktrees/frostholm/fro-2-nova-recul", branch: "fro-2-nova-recul", created: ago(40), claudeSession: null, status: "working", statusAt: ago(1), message: null, parent: "orchestration-0930", role: "worker", effort: "medium", workerEffort: null, model: null, parallel: null, delegated: [], workflow: false },
  { id: "fro-4-codex", project: "frostholm", item: "FRO-4", title: "Talents : afficher le coût en points", agent: "codex", cwd: "/Users/ada/code/frostholm", branch: null, created: ago(240), claudeSession: null, status: "working", statusAt: ago(1), message: null, parent: null, role: null, effort: null, workerEffort: null, model: null, parallel: null, delegated: [], workflow: false },
  { id: "frostholm-shell", project: "frostholm", item: null, title: "Terminal", agent: "shell", cwd: "/Users/ada/code/frostholm", branch: null, created: ago(30), claudeSession: null, status: "idle", statusAt: ago(30), message: null, parent: null, role: null, effort: null, workerEffort: null, model: null, parallel: null, delegated: [], workflow: false },
  { id: "sfx-forge", project: "frostholm", item: null, title: "Sons de la forge (ElevenLabs)", agent: "claude", cwd: "/Users/ada/code/frostholm", branch: null, created: ago(20), claudeSession: null, status: "working", statusAt: ago(2), message: null, parent: null, role: null, effort: null, workerEffort: null, model: null, parallel: null, delegated: [], workflow: false },
  { id: "emb-1-claude", project: "ember", item: "EMB-1", title: "Le récit du troisième talisman", agent: "claude", cwd: "/Users/ada/code/ember", branch: null, created: ago(50), claudeSession: null, status: "waiting", statusAt: ago(12), message: "J'ai fini le premier jet du récit, tu veux le relire ?", parent: null, role: null, effort: null, workerEffort: null, model: null, parallel: null, delegated: [], workflow: false },
];

const worktrees: Record<string, Worktree[]> = {
  frostholm: [
    { path: "/Users/ada/code/frostholm", branch: "main", head: "437344a", main: true, locked: false, dirty: 3, ahead: 0, behind: 0, lastCommit: "Plan : refonte du combat après les systèmes", lastCommitAt: ago(80) },
    { path: "/Users/ada/.studio/worktrees/frostholm/fro-1-armures", branch: "fro-1-armures", head: "9f1c2e0", main: false, locked: false, dirty: 7, ahead: 4, behind: 1, lastCommit: "3.9 Armures : slots de torse et jambes", lastCommitAt: ago(15) },
    { path: "/Users/ada/.studio/worktrees/frostholm/fro-4-talents-cout", branch: "fro-4-talents-cout", head: "a02b77d", main: false, locked: false, dirty: 0, ahead: 2, behind: 0, lastCommit: "Talents : le coût en points sous chaque nœud", lastCommitAt: ago(200) },
    { path: "/Users/ada/.studio/worktrees/frostholm/orchestration-2026-10-29-0930", branch: "orchestration-2026-10-29-0930", head: "437344a", main: false, locked: false, dirty: 0, ahead: 0, behind: 0, lastCommit: "Plan : refonte du combat après les systèmes", lastCommitAt: ago(80) },
    { path: "/Users/ada/.studio/worktrees/frostholm/fro-2-nova-recul", branch: "fro-2-nova-recul", head: "5be0f12", main: false, locked: false, dirty: 2, ahead: 1, behind: 0, lastCommit: "Nova : recul proportionnel à la charge", lastCommitAt: ago(6) },
  ],
};

const prs: Record<string, PullRequest[]> = {
  frostholm: [
    { number: 42, title: "FRO-4 Talents : afficher le coût en points", state: "merged", branch: "fro-4-talents-cout", base: "main", url: "https://github.com/ada/frostholm/pull/42", author: "ada", updatedAt: ago(190), mergedAt: ago(30), additions: 184, deletions: 22, review: "approved", checks: "pass" },
    { number: 41, title: "FRO-1 Armures (brouillon)", state: "draft", branch: "fro-1-armures", base: "main", url: "https://github.com/ada/frostholm/pull/41", author: "ada", updatedAt: ago(20), mergedAt: null, additions: 512, deletions: 40, review: "none", checks: "pending" },
    { number: 39, title: "Maîtrise de l'arc", state: "merged", branch: "fro-9-arc", base: "main", url: "https://github.com/ada/frostholm/pull/39", author: "ada", updatedAt: ago(1800), mergedAt: ago(1800), additions: 930, deletions: 120, review: "approved", checks: "pass" },
  ],
  "neon-city": [
    { number: 812, title: "feat(gangs): say where the HQ goes (NEO-1)", state: "open", branch: "feature/neo-1", base: "next", url: "https://github.com/ada/neon-city/pull/812", author: "ada", updatedAt: ago(60), mergedAt: null, additions: 240, deletions: 31, review: "changes", checks: "fail" },
  ],
};

const swatch = (hue: number, shape: number) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="none"/>${
      shape % 3 === 0
        ? `<rect x="4" y="2" width="8" height="12" fill="hsl(${hue} 60% 55%)"/><rect x="5" y="3" width="3" height="3" fill="hsl(${hue} 70% 80%)"/>`
        : shape % 3 === 1
          ? `<circle cx="8" cy="8" r="5" fill="hsl(${hue} 65% 60%)"/><rect x="6" y="5" width="2" height="2" fill="#fff8"/>`
          : `<path d="M8 1 L15 8 L8 15 L1 8 Z" fill="hsl(${hue} 55% 50%)"/>`
    }</svg>`,
  );

const assets: Asset[] = [
  ...["armor_chest_iron", "armor_legs_leather", "fire_staff", "ice_staff", "bow_wood", "raven", "seed_wheat", "torch", "chest", "campfire", "ore_iron", "potion_red"].map(
    (name, i): Asset => ({ path: swatch(i * 31, i), rel: `content/items/${name}.png`, kind: "image", size: 1200 + i * 90, modified: Date.now() - i * 3_600_000 * (i > 3 ? 30 : 1) }),
  ),
  ...["forge_hammer_1", "forge_hammer_2", "fire_whoosh", "raven_caw"].map(
    (name, i): Asset => ({ path: "", rel: `assets/sounds/${name}.wav`, kind: "audio", size: 88_000 + i * 4000, modified: Date.now() - i * 600_000 }),
  ),
  { path: "", rel: "assets/models/house.blend", kind: "model", size: 2_400_000, modified: Date.now() - 86_400_000 * 6 },
  { path: "", rel: "assets/sprites/player.aseprite", kind: "source", size: 54_000, modified: Date.now() - 86_400_000 * 2 },
];

let sync: SyncStatus = {
  syncing: false,
  lastSync: ago(2),
  error: null,
  pending: 0,
  notice: null,
  remotes: Object.fromEntries(projects.map((p) => [p.id, `git@github.com:${p.github}.git`])),
};

let update: UpdateStatus = { current: "0.1.0", state: "idle", latest: "v0.1.0", error: null, checkedAt: ago(30) };

// What a demo terminal shows: an agent mid-task, or a shell, in the Mocha colors of the real ones.
const c = (rgb: string, text: string) => `\x1b[38;2;${rgb}m${text}\x1b[0m`;
const dim = (text: string) => c("127;132;156", text);
const dot = (text: string) => `${c("166;227;161", "●")} ${text}`;

function transcript(s: Session | undefined): string {
  if (s?.agent === "game") {
    return [
      `Godot Engine v4.3.stable.official.77dcf97d8 - ${c("137;180;250", "https://godotengine.org")}`,
      dim("Metal 3.1 - Forward+ - Using Device #0: Apple - Apple M2 Pro"),
      "",
      "[Réseau] hôte prêt sur le port 7777",
      "[Monde] îlot généré en 412 ms, saison : hiver",
      `${c("249;226;175", "WARNING:")} res://features/combat/fire_staff.gd:88 - la Nova ignore la charge`,
    ].join("\r\n");
  }
  if (!s || s.agent === "shell") {
    const prompt = `${c("137;180;250", "~/code/frostholm")} ${c("203;166;247", "main*")} ${c("166;227;161", "❯")} `;
    return [
      `${prompt}git status --short`,
      ` ${c("249;226;175", "M")} features/combat/fire_staff.gd`,
      ` ${c("249;226;175", "M")} content/abilities/fire_nova.tres`,
      `${c("243;139;168", "??")} assets/sounds/forge_hammer_2.wav`,
      prompt,
    ].join("\r\n");
  }
  const lines =
    s.role === "orchestrator"
      ? [
          c("205;214;244", "> Tu orchestres le travail sur Frostholm en autonomie. Lance d'abord `studio guide orchestrate`…"),
          "",
          dot("Plan, d'après le jalon 3 et le code :"),
          `  ${dim("Vague 1")}  FRO-1 Armures ${dim("(inventaire, sprite du personnage)")}`,
          `           FRO-2 Nova ${dim("(combat, bâton de feu)")}`,
          `  ${dim("Vague 2")}  FRO-3 Arbre du bâton de glace ${dim("(après FRO-4, même arbre de talents)")}`,
          `  ${dim("Écarté")}   FRO-8 ${dim("le crash est encore à trier")}`,
          dot(`studio title "Jalon 3 : armures et Nova (FRO-1, FRO-2)"`),
          dot(`studio start FRO-1 --branch fro-1-armures --prompt "…"`),
          dot(`studio start FRO-2 --branch fro-2-nova-recul --prompt "…"`),
          dot("studio wait"),
          `  ${dim("└")} fro-1-claude  waiting  ${dim("« Claude a besoin de ta permission pour lancer godot --headless »")}`,
          dot("FRO-1 attend ta permission : c'est à toi d'y répondre. J'attends FRO-2."),
          dot("studio wait"),
          `  ${dim("…")}`,
        ]
      : s.id === "fro-1-claude"
      ? [
          c("205;214;244", "> Tu travailles sur FRO-1 (une tâche de Frostholm) : Armures : slot de torse et de jambes"),
          "",
          dot("Je relis la fiche, puis le code de l'inventaire."),
          `  ${dim("└")} studio item FRO-1`,
          dot(`Read ${c("137;180;250", "features/inventory/equipment.gd")}`),
          dot(`Read ${c("137;180;250", "content/items/armor_chest_iron.tres")}`),
          dot("Les slots existent déjà : il manque le rendu sur le personnage et les réglages."),
          dot(`Edit ${c("137;180;250", "features/character/character_sprite.gd")}  ${c("166;227;161", "+38")} ${c("243;139;168", "−4")}`),
          dot(`Edit ${c("137;180;250", "content/armors/iron_chest.tres")}  ${c("166;227;161", "+12")}`),
          `  ${dim("└")} studio note FRO-1 "Rendu des armures branché sur les calques du sprite"`,
          "",
          dot("Je lance les tests sans fenêtre :"),
          `  ${c("249;226;175", "$")} godot --headless --script tests/run.gd`,
          "",
          `  ${c("249;199;79", "Autoriser cette commande ?")}  ${c("205;214;244", "1. Oui")}   ${dim("2. Oui, toujours")}   ${dim("3. Non")}`,
        ]
      : [
          c("205;214;244", `> ${s.item ? `Tu travailles sur ${s.item} : ` : ""}${s.title}`),
          "",
          dot("Je regarde comment c'est fait aujourd'hui."),
          dot(`Read ${c("137;180;250", "features/progression/talent_tree.gd")}`),
          dot(`Edit ${c("137;180;250", "ui/hud/talent_node.tscn")}  ${c("166;227;161", "+21")} ${c("243;139;168", "−6")}`),
          `  ${dim("…")}`,
        ];
  return lines.join("\r\n");
}

const wait = <T>(value: T, ms = 120) => new Promise<T>((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));
const fail = (text: string) => Promise.reject(text);

function findItem(id: string) {
  const it = items.find((i) => i.id === id.toUpperCase());
  if (!it) throw `Élément inconnu : ${id}`;
  return it;
}

export const demoApi: Api = {
  syncStatus: () => wait(sync),
  syncNow: () => wait((sync = { ...sync, lastSync: new Date().toISOString() }), 600),

  projects: () => wait(projects),
  projectSave(id, meta, vision) {
    const existing = projects.find((p) => p.id === id);
    if (!existing) return fail(`Projet inconnu : ${id}`);
    Object.assign(existing, meta, { vision });
    return wait(existing);
  },
  projectAttach(meta) {
    const project: Project = { ...meta, base: meta.base || "origin/main", vision: "", id: meta.name.toLowerCase(), present: true };
    projects.push(project);
    return wait(project, 500);
  },

  milestones: (project) => wait(milestones[project] ?? []),
  milestoneSave(project, id, meta, goal) {
    const list = (milestones[project] ??= []);
    const existing = list.find((m) => m.id === id);
    if (existing) Object.assign(existing, meta, { goal });
    else list.push({ ...meta, goal, id: meta.title.toLowerCase().replace(/\W+/g, "-") });
    list.sort((a, b) => a.order - b.order);
    return wait(existing ?? list[list.length - 1]);
  },
  milestoneDelete(project, id) {
    milestones[project] = (milestones[project] ?? []).filter((m) => m.id !== id);
    items.filter((i) => i.milestone === id).forEach((i) => delete i.milestone);
    return wait(undefined);
  },

  items: (project) => wait(items.filter((i) => i.project === project)),
  itemCreate(project, draft: ItemDraft) {
    const p = projects.find((x) => x.id === project)!;
    const n = Math.max(0, ...items.filter((i) => i.project === project).map((i) => Number(i.id.split("-")[1]))) + 1;
    const now = new Date().toISOString();
    const created: Item = {
      id: `${p.key}-${n}`,
      project,
      title: draft.title,
      kind: draft.kind,
      status: draft.status ?? (draft.kind === "task" ? "todo" : "inbox"),
      priority: draft.priority ?? "normal",
      milestone: draft.milestone || undefined,
      labels: draft.labels ?? [],
      created: now,
      updated: now,
      body: draft.body ?? "",
    };
    items.push(created);
    return wait(created);
  },
  itemUpdate(id, patch: ItemPatch) {
    const it = findItem(id);
    if (patch.body !== undefined && patch.baseUpdated && patch.baseUpdated !== it.updated) return fail(`${id} a changé entre-temps`);
    const { baseUpdated: _, milestone, ...rest } = patch;
    Object.assign(it, rest);
    if (milestone !== undefined) it.milestone = milestone || undefined;
    if (patch.status) it.closed = ["done", "dropped"].includes(patch.status) ? new Date().toISOString() : undefined;
    it.updated = new Date().toISOString();
    return wait(it);
  },
  itemDelete(id) {
    items.splice(items.indexOf(findItem(id)), 1);
    return wait(undefined);
  },

  sessions: () => wait(sessions, 40),
  sessionStart(req) {
    const it = req.item ? findItem(req.item) : undefined;
    const s: Session = {
      id: `${(req.item ?? req.project).toLowerCase()}-${req.agent}-${sessions.length}`,
      project: req.project,
      item: req.item ?? null,
      title:
        it?.title ??
        (req.preset === "groom"
          ? "Trier et organiser"
          : req.preset === "brainstorm"
            ? "Brainstorm"
            : req.agent === "shell"
              ? "Terminal"
              : `${req.agent} libre`),
      agent: req.agent,
      cwd: req.path ?? "/Users/ada/code/frostholm",
      branch: req.branch ?? null,
      created: new Date().toISOString(),
      claudeSession: null,
      status: req.agent === "shell" ? "idle" : "working",
      statusAt: new Date().toISOString(),
      message: null,
      parent: null,
      role: req.preset ?? null,
      model: req.model ?? null,
      effort: req.effort ?? null,
      workerEffort: null,
      parallel: null,
      delegated: [],
      workflow: req.workflow ?? false,
    };
    sessions.push(s);
    if (it && ["inbox", "backlog", "todo"].includes(it.status)) it.status = "doing";
    return wait(s, 500);
  },
  agentOptions(agent) {
    const claude = ["low", "medium", "high", "xhigh", "max"];
    const options: AgentOptions =
      agent === "claude"
        ? {
            models: [
              { id: "fable", label: "Fable", efforts: claude },
              { id: "opus", label: "Opus", efforts: claude },
              { id: "sonnet", label: "Sonnet", efforts: claude },
              { id: "haiku", label: "Haiku", efforts: claude },
            ],
            efforts: claude,
          }
        : agent === "codex"
          ? {
              models: [
                { id: "gpt-6.1-sol", label: "GPT-6.1-Sol", efforts: ["low", "medium", "high", "xhigh", "max", "ultra"] },
                { id: "gpt-6-luna", label: "GPT-6-Luna", efforts: ["low", "medium", "high", "xhigh", "max"] },
              ],
              efforts: ["low", "medium", "high", "xhigh", "max", "ultra"],
            }
          : agent === "opencode"
            ? {
                models: [
                  { id: "opencode-go/minimax-m3.1-flash", label: "MiniMax M3.1 Flash (opencode-go)", efforts: ["low", "medium", "high", "xhigh", "max"] },
                  { id: "opencode-go/glm-5", label: "GLM 5 (opencode-go)", efforts: [] },
                ],
                efforts: [],
              }
            : { models: [], efforts: [] };
    return wait(options);
  },
  sessionSetup(project) {
    return demoApi.sessionStart({ project, agent: "claude", place: "main" }).then((s) => {
      const live = sessions.find((x) => x.id === s.id)!;
      live.title = "Configuration de Studio";
      return { ...s, title: live.title };
    });
  },
  sessionOrchestrate({ project, parallel, effort, workerEffort }) {
    if (sessions.some((s) => s.project === project && s.role === "orchestrator")) return fail("Un orchestrateur tourne déjà");
    return demoApi.sessionStart({ project, agent: "claude", place: "worktree", branch: "orchestration-demo", effort }).then((s) => {
      const live = sessions.find((x) => x.id === s.id)!;
      Object.assign(live, { title: "Orchestration", role: "orchestrator", workerEffort, parallel });
      return { ...live };
    });
  },
  sessionPlay(project, path) {
    const p = projects.find((x) => x.id === project)!;
    // Frostholm is a Godot game, Neon City has its command: Ember shows what happens when neither is known.
    if (project === "ember") return fail(`Studio ne sait pas lancer ${p.name} : indique la commande qui le lance dans les réglages`);
    const cwd = path ?? worktrees[project]?.find((w) => w.main)?.path ?? p.path;
    const live = sessions.find((s) => s.agent === "game" && s.project === project && s.cwd === cwd);
    if (live) {
      live.statusAt = new Date().toISOString();
      return wait(live);
    }
    const branch = worktrees[project]?.find((w) => w.path === cwd)?.branch ?? "main";
    const s: Session = {
      id: `${project}-run-${sessions.length}`,
      project,
      item: null,
      title: `Lancement sur ${branch}`,
      agent: "game",
      cwd,
      branch,
      created: new Date().toISOString(),
      claudeSession: null,
      status: "idle",
      statusAt: new Date().toISOString(),
      message: null,
      parent: null,
      role: null,
      model: null,
      effort: null,
      workerEffort: null,
      parallel: null,
      delegated: [],
      workflow: false,
    };
    sessions.push(s);
    return wait(s, 500);
  },
  sessionResume(id) {
    const s = sessions.find((x) => x.id === id)!;
    s.status = "working";
    return wait(s);
  },
  sessionInspect(id, kind) {
    const w = sessions.find((x) => x.id === id)!;
    const what = w.item ? `${w.item} : ${w.title}` : w.title;
    const s: Session = {
      ...w,
      id: `${id}-${kind}`,
      title: `${kind === "qa" ? "QA" : "Revue"} de ${what}`,
      agent: "claude",
      item: null,
      created: new Date().toISOString(),
      status: "working",
      statusAt: new Date().toISOString(),
      message: null,
      parent: id,
      role: kind,
      effort: null,
      workerEffort: null,
      parallel: null,
      delegated: [],
      workflow: false,
      model: null,
    };
    const at = sessions.findIndex((x) => x.id === s.id);
    if (at >= 0) sessions.splice(at, 1);
    sessions.push(s);
    return wait(s, 500);
  },
  sessionHandOver(id) {
    const parent = sessions.find((x) => x.id === id)?.parent;
    return parent ? wait(parent) : Promise.reject(new Error(`${id} ne relit le travail de personne`));
  },
  sessionSetParallel(id, parallel) {
    const s = sessions.find((x) => x.id === id)!;
    s.parallel = parallel;
    return wait({ ...s });
  },
  sessionStop(id) {
    sessions.splice(
      sessions.findIndex((s) => s.id === id),
      1,
    );
    return wait(undefined);
  },

  worktrees: (project) => wait(worktrees[project] ?? [{ path: projects.find((p) => p.id === project)!.path, branch: "main", head: "0000000", main: true, locked: false, dirty: 0, ahead: 0, behind: 0, lastCommit: "Premier commit", lastCommitAt: ago(600) }]),
  worktreeRemove(project, path) {
    worktrees[project] = (worktrees[project] ?? []).filter((w) => w.path !== path);
    return wait(undefined);
  },
  worktreeArchive(project, path) {
    worktrees[project] = (worktrees[project] ?? []).filter((w) => w.path !== path);
    return wait(undefined, 600);
  },

  prs: (project) => wait(prs[project] ?? [], 400),
  assets: (project) => wait(project === "frostholm" ? assets : [], 200),
  assetUrl: (path) => path,
  openPath: () => wait(undefined),
  openInVscode: () => wait(undefined),

  updateStatus: () => wait(update),
  updateCheck: () => wait((update = { ...update, state: "ready", latest: "v0.2.0", checkedAt: new Date().toISOString() }), 900),
  restart() {
    update = { ...update, current: "0.2.0", state: "idle" };
    return wait(undefined);
  },

  async ptyAttach(id, _cols, _rows, onData) {
    const text = transcript(sessions.find((s) => s.id === id));
    setTimeout(() => onData(new TextEncoder().encode(text)), 50);
    return 1;
  },
  ptyWrite: () => wait(undefined, 0),
  ptyResize: () => wait(undefined, 0),
  ptyDetach: () => wait(undefined, 0),
};
