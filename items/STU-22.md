+++
title = "Fins de tour lisibles : une phrase qui tient seule, puis l'état git"
kind = "idea"
status = "inbox"
priority = "normal"
created = "2026-11-28T19:00:05Z"
updated = "2026-11-28T19:00:05Z"
+++

Repris des règles des workers de Shirk (rules.md, « How each turn ends »).

## Pourquoi
Studio montre le début du dernier message d'un agent (`message`, 400 caractères) sur les cartes, dans les notifications et dans les toasts. Avec beaucoup d'agents en parallèle, c'est souvent la seule chose que tu lis avant de décider où aller. Aujourd'hui, ce début est n'importe quoi : un titre markdown, « Parfait ! », un détail.

## Ce que ça fait
Ajouter aux briefs (WORKER_RULES, brief d'une session sur fiche, missions libres) :
- commencer le dernier message par une phrase qui tient seule et dit où on en est : « Fait : … », « Bloqué : … », « Plan prêt : …, une question sur … » ;
- finir par l'état du code : commité ou non, sur quelle branche (« Commité : 3 commits sur stu-12-… » / « Rien de commité »).

## Coût
Quelques lignes de brief, pour Claude, Codex et OpenCode. Aucun changement d'UI. On peut aussi l'imposer à l'orchestrateur (`guide_orchestrate.md`), dont les fins de tour remontent de la même façon.
