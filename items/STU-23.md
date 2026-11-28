+++
title = "Jauge d'usage Claude, et un orchestrateur qui se bride près de la limite"
kind = "idea"
status = "inbox"
priority = "normal"
created = "2026-11-28T19:00:05Z"
updated = "2026-11-28T19:00:05Z"
+++

Repris de Shirk (StatusLine.flag, UsageService, UsageGauge, `shirk statusline`).

## Pourquoi
Studio lance beaucoup plus d'agents en parallèle que Shirk : une orchestration de 8 workers en xhigh vide la fenêtre de 5 h du forfait sans que rien ne le montre, et les workers finissent coupés au milieu d'un tour. C'est la conséquence directe de la façon dont on utilise Studio.

## Ce que ça fait
- `claude-hooks.json` (déjà passé en `--settings` à chaque session Claude) prend un `statusLine` qui lance `studio statusline` : la commande transmet le rapport à l'app puis relaie le `statusLine` de l'utilisateur, pour qu'il ne perde rien.
- L'app garde les fenêtres 5 h et semaine (`~/.studio/usage.json`, propre à la machine) et les montre au pied de la barre latérale et sous les choix de modèle et d'effort des feuilles Lancer et Orchestrer.
- `studio usage` les donne aux agents. L'orchestrateur (`guide_orchestrate.md`, et `studio start` lui-même) ne lance plus de worker au-delà d'un seuil (90 % par défaut) : il attend que la fenêtre se libère, ou baisse l'effort des workers suivants, et le dit dans sa fin de tour.
- Une alerte quand la semaine est presque épuisée alors que les 5 h ont encore de la marge (Shirk ne le signale pas).

## Risques
- Le format des `rate_limits` appartient à Claude Code et n'est pas garanti : le lire prudemment, ne rien afficher plutôt qu'un chiffre faux.
- Une clé API n'a pas de fenêtre, seulement une dépense : rien à montrer.
- Codex et OpenCode ne passent pas par là : leur usage reste invisible.
- Les sessions lancées hors de Studio n'envoient rien : la jauge ne se met à jour qu'avec celles de Studio.

## À trancher
Est-ce que `studio start` refuse lui-même un worker au-delà du seuil, ou est-ce seulement une consigne du guide ? Un refus dans le code est plus sûr quand plusieurs orchestrations tournent en même temps.
