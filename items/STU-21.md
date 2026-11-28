+++
title = "Répondre et autoriser un agent depuis Studio, sans ouvrir son terminal"
kind = "idea"
status = "inbox"
priority = "normal"
created = "2026-11-28T19:00:04Z"
updated = "2026-11-28T19:00:04Z"
+++

Repris de Shirk (AgentService.answerPermission, QuickReply, ReplyField).

## Pourquoi
L'ambre dit « un agent t'attend », mais pour agir il faut encore ouvrir son terminal. Sur Studio on lance bien plus d'agents en parallèle que sur Shirk : quand plusieurs passent en ambre, ouvrir les terminaux un par un devient le goulot. Les workers tournent en `--permission-mode auto`, mais l'auto mode bloque encore sur certains outils : ces permissions s'empilent pendant une orchestration.

## Ce que ça fait
- Une permission en attente : « Autoriser » / « Refuser » sur la carte de session, dans le toast « Voir » et dans la notification (tmux `send-keys` Entrée ou Échap), avec l'outil et la commande demandés.
- Un tour fini : un champ de réponse et des réponses rapides (« Continue », « Commite », « Commite et pousse »), envoyés par le `send` qui existe déjà.
- Avec beaucoup d'agents en parallèle : une liste unique « t'attendent », la plus urgente en premier (permission, puis question, puis tour fini), pour tout traiter sans changer d'écran.

## Comment
- Distinguer une permission d'une fin de tour : le hook `PermissionRequest` (ou le `notification_type` `permission_prompt` de Notification), gardé sur la session (`wait_reason`).
- Ne rien taper pendant un tour en cours ni dans une session qui ne demande rien : la touche Entrée validerait autre chose. Vérifier l'état juste avant l'envoi.
- Un refus laisse Claude à son prompt sans qu'aucun hook ne le dise : le noter pour faire place au champ de réponse.

## À trancher
Autoriser d'un clic sans lire la commande en entier ? Sur Studio, c'est acceptable (projets perso, beaucoup de parallèle). Garder quand même la commande affichée sur le bouton.
