//! The subagents Studio gives a Claude session (`claude --agents`): read-only helpers that run inside a session Studio
//! follows, each with one angle and a context of its own. A review session gets three reviewers, a session on an item
//! gets a planner it starts three times, one per stance. They never stand in for a worker: a worker is a session of
//! its own, in Studio's sight.

use serde_json::{json, Map, Value};
use std::path::PathBuf;

use crate::paths;

struct Subagent {
    name: &'static str,
    /// What Claude reads to decide when to call it.
    description: &'static str,
    /// Its prompt, in these parts.
    prompt: &'static [&'static str],
    /// Fixed here, whatever the session runs on.
    model: &'static str,
}

/// They read and run checks; their prompts say they change nothing.
const TOOLS: [&str; 4] = ["Read", "Grep", "Glob", "Bash"];

/// What a finding is, how sure it must be, how to challenge another reviewer's: shared by the three.
const REVIEW_SHARED: &str = include_str!("agents/review-shared.md");

const REVIEWERS: [Subagent; 3] = [
    Subagent {
        name: "studio-review-bugs",
        description: "Relit un travail pour ce qui casse : logique, cas limites, erreurs avalées, concurrence, perte de \
                      données, sécurité aux frontières de confiance. Donne-lui la base, la fiche et le contexte. \
                      Lecture seule.",
        prompt: &[include_str!("agents/review-bugs.md"), REVIEW_SHARED],
        model: "opus",
    },
    Subagent {
        name: "studio-review-design",
        description: "Relit un travail pour sa construction : types, constantes et helpers copiés au lieu d'être \
                      réutilisés, code mal rangé, complexité inutile, et les règles du dépôt qui ont dégradé le code. \
                      Donne-lui la base, la fiche et le contexte. Lecture seule.",
        prompt: &[include_str!("agents/review-design.md"), REVIEW_SHARED],
        model: "opus",
    },
    Subagent {
        name: "studio-review-spec",
        description: "Relit un travail contre ce qui était demandé : la fiche et ses notes de décision (`studio item \
                      <id>`), les tests et le build qu'il lance, ce qui sort du périmètre. Donne-lui la base, l'id de \
                      l'élément et le contexte. Lecture seule.",
        prompt: &[include_str!("agents/review-spec.md"), REVIEW_SHARED],
        model: "sonnet",
    },
];

const PLANNERS: [Subagent; 1] = [Subagent {
    name: "studio-planner",
    description: "Propose une façon de construire un changement depuis le parti pris que tu nommes (reuse, minimal ou \
                  robust), puis contredit les propositions des autres quand tu les lui envoies. Lance-en trois à la \
                  fois, un par parti pris, avec la fiche et ce que ton exploration a trouvé. Lecture seule.",
    prompt: &[include_str!("agents/planner.md")],
    model: "opus",
}];

/// A review session's reviewers; any other Claude session on an item gets the planner. `--agents` is Claude's alone.
fn of(agent: &str, role: Option<&str>, item: bool) -> &'static [Subagent] {
    match (agent, role) {
        ("claude", Some("review")) => &REVIEWERS,
        ("claude", Some("qa")) => &[],
        ("claude", _) if item => &PLANNERS,
        _ => &[],
    }
}

/// The JSON `--agents` takes: one key per subagent, `{ description, prompt, tools, model }`.
fn definitions(set: &[Subagent]) -> Value {
    let agents: Map<String, Value> = set
        .iter()
        .map(|a| {
            let prompt: Vec<&str> = a.prompt.iter().map(|p| p.trim()).collect();
            let def = json!({ "description": a.description, "prompt": prompt.join("\n\n"), "tools": TOOLS, "model": a.model });
            (a.name.to_string(), def)
        })
        .collect();
    Value::Object(agents)
}

/// Beside the session's brief, removed with it (`sessions::stop`).
pub fn file(session: &str) -> PathBuf {
    paths::studio_dir().join("briefs").join(format!("{session}.agents.json"))
}

/// Writes the session's subagents, again at every launch, resumed or not: they come with the app, which may have been
/// updated since. `None` for a session that gets none.
pub fn write(session: &str, agent: &str, role: Option<&str>, item: bool) -> Result<Option<PathBuf>, String> {
    let set = of(agent, role, item);
    if set.is_empty() {
        return Ok(None);
    }
    let f = file(session);
    paths::write_atomic(&f, &serde_json::to_string_pretty(&definitions(set)).unwrap())?;
    Ok(Some(f))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_session_gets_its_own_subagents() {
        let names = |set: &[Subagent]| set.iter().map(|a| a.name).collect::<Vec<_>>();
        assert_eq!(names(of("claude", Some("review"), false)), ["studio-review-bugs", "studio-review-design", "studio-review-spec"]);
        assert_eq!(names(of("claude", None, true)), ["studio-planner"]);
        assert_eq!(names(of("claude", Some("worker"), true)), ["studio-planner"]);
        assert!(of("claude", Some("qa"), false).is_empty());
        assert!(of("claude", Some("orchestrator"), false).is_empty());
        assert!(of("claude", None, false).is_empty());
        assert!(of("codex", Some("worker"), true).is_empty());
        assert!(of("opencode", None, true).is_empty());
    }

    #[test]
    fn subagents_read_on_fixed_models() {
        let all = definitions(&REVIEWERS);
        let model = |name: &str| all[name]["model"].as_str().unwrap().to_string();
        assert_eq!(model("studio-review-bugs"), "opus");
        assert_eq!(model("studio-review-design"), "opus");
        assert_eq!(model("studio-review-spec"), "sonnet");
        assert_eq!(definitions(&PLANNERS)["studio-planner"]["model"], "opus");
        for a in REVIEWERS.iter().chain(&PLANNERS) {
            assert_ne!(a.model, "fable");
        }
        assert_eq!(all["studio-review-bugs"]["tools"], json!(["Read", "Grep", "Glob", "Bash"]));
        let bugs = all["studio-review-bugs"]["prompt"].as_str().unwrap();
        assert!(bugs.contains("pour ce qui casse") && bugs.contains("**Gravité**") && bugs.contains("Tu ne fais que lire"));
        assert!(all["studio-review-design"]["prompt"].as_str().unwrap().contains("exception à : <la règle>"));
        assert!(all["studio-review-spec"]["prompt"].as_str().unwrap().contains("`studio item <id>`"));
    }
}
