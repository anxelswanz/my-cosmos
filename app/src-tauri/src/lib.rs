mod runtime;
mod secrets;
mod storage;

use runtime::RunningProcesses;
use storage::Agent;
use tauri::State;

#[tauri::command]
fn list_agents() -> Result<Vec<Agent>, String> {
    storage::list_agents()
}

#[tauri::command]
fn save_agent(agent: Agent) -> Result<(), String> {
    storage::save_agent(&agent)
}

#[tauri::command]
fn delete_agent(id: String) -> Result<(), String> {
    storage::delete_agent(&id)
}

#[tauri::command]
fn set_api_key(id: String, key: String) -> Result<(), String> {
    secrets::set_api_key(&id, &key)
}

#[tauri::command]
fn has_api_key(id: String) -> Result<bool, String> {
    Ok(secrets::has_api_key(&id))
}

#[tauri::command]
fn talk_to_agent(
    app: tauri::AppHandle,
    state: State<RunningProcesses>,
    id: String,
    prompt: String,
) -> Result<(), String> {
    let agent = storage::list_agents()?
        .into_iter()
        .find(|a| a.id == id)
        .ok_or_else(|| format!("Agent '{id}' not found"))?;
    runtime::talk(app, state.inner(), agent, prompt)
}

#[tauri::command]
fn stop_agent(state: State<RunningProcesses>, id: String) -> Result<(), String> {
    runtime::stop(state.inner(), &id)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(RunningProcesses::default())
        .invoke_handler(tauri::generate_handler![
            list_agents,
            save_agent,
            delete_agent,
            set_api_key,
            has_api_key,
            talk_to_agent,
            stop_agent
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
