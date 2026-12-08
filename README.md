# Studio

**English** | [Français](README.fr.md)

A macOS workbench for building software with coding agents: a game, a web app, a firmware, any project in a git
repo. The project's roadmap, tasks, bugs and ideas, the Claude Code or Codex sessions working on them with their
worktrees and pull requests, and its assets if it has any: one project at a time, in one window.

![Overview of a project: current milestone, agents waiting on you, tasks in progress, pull requests](docs/screenshots/overview.png)

> The interface is in French for now. Studio runs on Apple Silicon Macs.

## What it does

- **One project at a time.** A switcher (⌥1–9) moves between your projects; everything else belongs to the current one,
  and the window takes its color.
- **Roadmap.** The project's vision and objectives, then milestones with their "done when", due date and progress.
- **Tasks, bugs, ideas.** Drop an idea or a bug in one line, triage it later into the backlog or the plan, and follow
  what is in progress, in review and done.
- **Agents.** Start Claude Code, Codex, OpenCode or a plain terminal on a task, in the main checkout or a fresh worktree. Every
  worktree shows its branch, uncommitted changes and pull request; every agent shows whether it works, waits on you
  or rests. Terminals live in tmux, so agents keep running when you quit the app.
- **Orchestration.** Claude Opus picks from the roadmap what can move in parallel, hands it to agents in their own
  worktrees, reviews and merges their work on an integration branch, and opens one pull request.
- **Assets.** When the project declares asset folders (a game's art and sounds, say), its images, sounds and videos,
  newest first, so what a background agent just generated shows up.
- **GitHub.** The repo's pull requests, their checks and reviews, linked to the tasks they close.
- **Data that travels with the project.** The tracker lives on a `studio` branch of the project's own repo, one
  Markdown file per item. Clone the project on another Mac, add it, and its roadmap is back.
- **Built for agents.** The `studio` command gives an agent its task and lets it log progress or park an idea, and
  "Configurer avec Claude" lets Claude read a project's repo and fill the roadmap once you approve.

## A tour

| | |
| --- | --- |
| ![Roadmap with milestones and their progress](docs/screenshots/roadmap.png) **Roadmap.** The vision, then milestones on a rail: done, current, next. | ![Task list with a task open on the side](docs/screenshots/tasks.png) **Tasks.** Status, priority and milestone change in place; a task opens on the side with its description and the work linked to it. |
| ![Agents view: worktrees, sessions and a terminal](docs/screenshots/agents.png) **Agents.** Worktrees with their state and sessions; the selected agent's terminal, and what it waits for. | ![Ideas and backlog with a one-line capture box](docs/screenshots/backlog.png) **Ideas and backlog.** One-line capture, then triage: backlog, plan, or drop. |
| ![Asset gallery with recent files flagged](docs/screenshots/assets.png) **Assets.** Optional: images on a checkerboard, crisp for a game's pixel art; sounds play in place. | ![Command palette](docs/screenshots/palette.png) **⌘K.** Any task, view, project or action, from the keyboard. |

## How it works

### The tracker lives in your project's repo

Each project's data sits on an orphan `studio` branch of its repo: it shares no history with your code and never
touches your working tree or `main`. Studio keeps a small clone of that branch in `~/.studio/data/<project>`:

```
project.md            name, item key, color, asset folders, the project's vision and objectives
milestones/demo.md    a milestone: status, due date, "done when"
items/FRO-12.md       a task, bug or idea
```

An item is plain Markdown with a TOML header, readable and editable by hand:

```markdown
+++
title = "Armor: chest and legs slots"
kind = "task"
status = "doing"
priority = "high"
milestone = "milestone-3"
+++

Armor adds defense and slows you down.

- [x] Inventory slots
- [ ] Shown on the character
```

Changes are committed and pushed a few seconds after you make them, and other machines' changes come in every three
minutes. When two Macs edit the same item, git merges them line by line; where they disagree on a line, the machine
syncing wins and the other version stays in the history. Where the repo sits on each Mac is kept locally
(`~/.studio/repos.json`).

### Agents run in tmux

Every session runs in Studio's own tmux server, shown in the app through xterm.js. Quitting or updating the app
leaves agents running; `tmux -L studio attach` reaches them from any terminal. An agent started on a task gets the
task as its brief, and a session in a new worktree gets a branch named after the task (`fro-12-armor`), so its pull
request links back. Claude Code is launched with hooks (through `--settings`, your global settings stay untouched)
that tell the app when it works, waits for you or is done: a waiting agent pulses amber and counts on the Dock icon.
After a reboot, one click resumes a session's Claude conversation.

The project runs the same way ("Lancer le projet", <kbd>P</kbd>, or from any worktree to try an agent's branch): its
`run` command (a dev server, a game…) starts in a terminal where its output stays, and running it again restarts it
on the current code. Set the command in Settings; for a Godot game, Studio reads it from the repo.

### The `studio` command

The app's binary doubles as a command line, for you and for agents. Sessions started from the app have it on their
PATH:

```sh
studio items                        # what is open in the project of the current folder
studio item FRO-12                  # one task, in full
studio note FRO-12 "chest slot done, legs next"
studio status FRO-12 review
studio idea "a raven that steals seeds"
studio import plan.json --dry-run   # a whole plan (milestones, items, settings), previewed
studio wait                         # for an agent: until one of the agents it started is done or asks something
studio help                         # everything else
```

### Let Claude set a project up

"Configurer avec Claude" starts a Claude session in the project's repo that follows `studio guide setup`. Claude reads
the repo (plans, design docs, git history, pull requests, TODOs, asset folders), asks you the questions that change
the plan, shows a preview with `studio import --dry-run`, and writes nothing until you agree.

### Let Claude orchestrate agents

"Orchestrer" (<kbd>O</kbd>, or in the agents view) starts Claude Opus (`xhigh` effort unless you pick another) in a
worktree of its own, on a new `orchestration-…` branch, following `studio guide orchestrate`. It reads the roadmap and the code, plans waves
of planned tasks and bugs that touch separate parts of the project, and starts a Claude agent on each one with
`studio start`, each in a worktree branched from its integration branch, at the effort it judges the task needs, or
at the one you set for all of them. It waits on them with `studio wait`, reads
their screen with `studio peek`, answers them with `studio send`, names what it works on with `studio title`, reviews each branch as it lands (beyond a file or two, through Studio's
review: three read-only reviewers, on what breaks, how it is built and what the task asked, who challenge one another
before one settles), merges it,
resolves the conflicts, runs the project's checks after every merge, then pushes its branch and opens a pull request
whose title names every task. It never pushes to the base branch.

Everyone runs unattended, in Claude's auto mode. Agents started by the orchestrator get rules on top of their task
(decide and log it, commit without pushing, end with a note and `review`); when more than one way to build a task
is reasonable, three planners argue it (reuse what exists, change the least, hold against edge cases) before the agent
picks one and logs it. They stay out of your way: one finishing
its turn waits on the orchestrator, not on you. Only a permission Claude will not grant itself turns an agent amber,
and only you can answer it: an agent drives only the agents it launched, and never answers a permission. Anything
that needs your decision (an idea, a vague task, a design call) is left aside with a note. Merged tasks stay in
review until you have tried them. A Claude agent you start on a task yourself holds the same debate, then shows you
the approach it picked and the ones it set aside before writing code.

You choose how many agents it runs at once (1 to 8), and can change it while it runs, from its card in the agents
view: `studio start` holds it to the limit, and `studio wait` tells it as soon as you change it. The card lists every
task it took on with where it stands (working, waiting on you, to review, merged, set aside) and what each agent
said last, so you can follow it without opening a terminal.

### Free sessions: groom and brainstorm

"Lancer un agent" (<kbd>A</kbd>) also starts a session without a task, in the main checkout — no worktree, no branch.
Pick a mission and the free session leaves with a brief of its own, in Claude's auto mode, touching the tracker, not
the code:

- **Trier et organiser** clears the inbox: rewrites vague titles and bodies, splits what is too big for one agent,
  merges duplicates, sets kinds, priorities, milestones and statuses, and leaves you a note for every decision that
  is yours to make.
- **Brainstormer** reads the vision and the roadmap, digs a few concrete ideas with their cost and risk, keeps the
  good ones as `studio idea`, and brings the calls back to you.

Without a mission, a free prompt stays what it was: Claude in the main checkout, waiting for what you ask. From a
terminal, the same missions are `studio start --preset groom` and `studio start --preset brainstorm`.

With Claude, on a task or with a prompt, the "Workflow" box asks it to run the work as a Claude Code workflow: it
splits it, hands the parts to its own subagents in parallel, checks what they return and sums up. Those subagents
live inside its session, without a terminal of their own in Studio, and cost more; the session is marked
"workflow". For work that should stay in sight, agent by agent, use the orchestration.

### Updates

Releases are built by GitHub Actions. The installed app looks for a new one at startup and every six hours (through
`gh`), installs it in place and sends a notification asking you to restart; agents keep running meanwhile.

## Requirements

- An Apple Silicon Mac
- `git`, `tmux`, and the [GitHub CLI](https://cli.github.com) signed in (`gh auth login`)
- [Claude Code](https://claude.com/claude-code) and/or Codex for the agents
- Your projects in git repos

## Install

```sh
curl -fsSL https://raw.githubusercontent.com/nihiloproxima/gamestudio/main/scripts/install.sh | bash
```

This installs the latest release in `/Applications`, the `studio` command in `~/.local/bin` and the Claude Code skill
in `~/.claude/skills`. Both point inside the app, so updates carry them along. From a clone, `pnpm app:install`
builds and installs from source instead.

## First steps

1. **Add a project.** Point at its repo, and give it a name and a key for its items (`FRO` gives `FRO-1`, `FRO-2`…).
   If the repo already has a `studio` branch, its data comes back as it is.
2. **Fill it.** Let Claude do it from the repo ("Configurer avec Claude"), or create milestones in the roadmap,
   tasks with <kbd>C</kbd>, bugs with <kbd>B</kbd> and ideas with <kbd>I</kbd>.
3. **Start an agent** on a task with <kbd>A</kbd>: Claude (at its default effort or the one you pick), Codex or a
   terminal, in the main checkout or a new worktree. When it needs you, its dot turns amber.
4. **Add your other projects** in Settings, "Nouveau projet", or with `studio project add` from their repo.

| Shortcut | |
| --- | --- |
| <kbd>⌘K</kbd> | search and actions |
| <kbd>⌘1</kbd>–<kbd>⌘7</kbd> | overview, roadmap, tasks, ideas, agents, assets, GitHub |
| <kbd>⌥1</kbd>–<kbd>⌥9</kbd> | switch project |
| <kbd>C</kbd> <kbd>B</kbd> <kbd>I</kbd> | new task, bug, idea |
| <kbd>A</kbd> | start an agent |
| <kbd>O</kbd> | orchestrate agents |
| <kbd>P</kbd> | run the project |
| <kbd>J</kbd> <kbd>K</kbd> <kbd>Enter</kbd> | move through a list, open |
| <kbd>/</kbd> | filter |

## Development

```sh
pnpm install
pnpm tauri dev                 # the app
pnpm dev                       # the UI alone in a browser, on fictional demo games
pnpm exec vue-tsc --noEmit && (cd src-tauri && cargo test)
scripts/screenshots.sh         # regenerates these screenshots from the demo
pnpm release 0.2.0             # from main: bumps, tags and pushes; CI publishes the release
```

Tauri 2 with a Rust core and a Vue 3 interface. The architecture is described in [CLAUDE.md](CLAUDE.md).

## License

[MIT](LICENSE)
