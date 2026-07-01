// S1 — Storage layer. Local-first: agent configs live as JSON under
// ~/.my-cosmos/agents/{sanitized-id}.json. Process can crash and recover from files.

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Agent {
    pub id: String, // name@team
    pub name: String,
    pub team: String,
    pub avatar: String,
    pub backend: String,
    #[serde(default)]
    pub provider: String,
    pub model: String,
    pub personality: String,
    pub memory: String,
    pub x: f64,
    pub y: f64,
}

pub fn root_dir() -> PathBuf {
    let mut dir = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
    dir.push(".my-cosmos");
    dir
}

fn agents_dir() -> PathBuf {
    root_dir().join("agents")
}

// Filenames must be filesystem-safe; the real id is always kept inside the JSON.
fn sanitize(id: &str) -> String {
    id.chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
        .collect()
}

fn agent_path(id: &str) -> PathBuf {
    agents_dir().join(format!("{}.json", sanitize(id)))
}

pub fn list_agents() -> Result<Vec<Agent>, String> {
    let dir = agents_dir();
    if !dir.exists() {
        return Ok(vec![]);
    }
    let mut agents = Vec::new();
    for entry in fs::read_dir(&dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.extension().and_then(|s| s.to_str()) != Some("json") {
            continue;
        }
        let raw = fs::read_to_string(&path).map_err(|e| e.to_string())?;
        match serde_json::from_str::<Agent>(&raw) {
            Ok(agent) => agents.push(agent),
            Err(_) => continue, // skip corrupt files rather than fail the whole list
        }
    }
    agents.sort_by(|a, b| a.id.cmp(&b.id));
    Ok(agents)
}

pub fn save_agent(agent: &Agent) -> Result<(), String> {
    fs::create_dir_all(agents_dir()).map_err(|e| e.to_string())?;
    let json = serde_json::to_string_pretty(agent).map_err(|e| e.to_string())?;
    fs::write(agent_path(&agent.id), json).map_err(|e| e.to_string())
}

pub fn delete_agent(id: &str) -> Result<(), String> {
    let path = agent_path(id);
    if path.exists() {
        fs::remove_file(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}
