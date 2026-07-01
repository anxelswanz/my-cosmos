// S4 + S5 — Runtime & adapter. Spawns a backend CLI for an agent, normalizes its
// output into agent events, and emits them on the Tauri bus. v0.1.0 wires claude-code only.

use crate::secrets;
use crate::storage::Agent;
use serde_json::json;
use std::collections::HashMap;
use std::io::{BufRead, BufReader};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use tauri::{AppHandle, Emitter};

#[derive(Default)]
pub struct RunningProcesses(pub Mutex<HashMap<String, Child>>);

fn emit(app: &AppHandle, payload: serde_json::Value) {
    let _ = app.emit("agent://event", payload);
}

pub fn talk(
    app: AppHandle,
    procs: &RunningProcesses,
    agent: Agent,
    prompt: String,
) -> Result<(), String> {
    if agent.backend != "claude-code" {
        let msg = format!(
            "Backend '{}' is not wired up in v0.1.0 — only claude-code is available.",
            agent.backend
        );
        emit(
            &app,
            json!({ "agentId": agent.id, "kind": "error", "status": "error", "text": msg }),
        );
        return Err(msg);
    }

    // claude-code adapter: drive the CLI in stream-json mode so we get structured events.
    let mut cmd = Command::new("claude");
    cmd.arg("-p")
        .arg(&prompt)
        .arg("--output-format")
        .arg("stream-json")
        .arg("--verbose");
    if !agent.model.is_empty() {
        cmd.arg("--model").arg(&agent.model);
    }
    if !agent.personality.trim().is_empty() {
        cmd.arg("--append-system-prompt").arg(&agent.personality);
    }
    if let Some(key) = secrets::get_api_key(&agent.id) {
        cmd.env("ANTHROPIC_API_KEY", key);
    }
    cmd.stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .stdin(Stdio::null());

    emit(
        &app,
        json!({ "agentId": agent.id, "kind": "status", "status": "thinking" }),
    );

    let mut child = match cmd.spawn() {
        Ok(child) => child,
        Err(e) => {
            let msg = format!(
                "Failed to launch 'claude': {e}. Is the Claude Code CLI on your PATH?"
            );
            emit(
                &app,
                json!({ "agentId": agent.id, "kind": "error", "status": "error", "text": msg }),
            );
            return Err(msg);
        }
    };

    // stdout: normalize claude stream-json lines into agent events.
    let stdout = child.stdout.take().ok_or("no stdout handle")?;
    {
        let app = app.clone();
        let id = agent.id.clone();
        thread::spawn(move || {
            let reader = BufReader::new(stdout);
            for line in reader.lines().map_while(Result::ok) {
                if line.trim().is_empty() {
                    continue;
                }
                let v: serde_json::Value = match serde_json::from_str(&line) {
                    Ok(v) => v,
                    Err(_) => continue,
                };
                match v["type"].as_str() {
                    Some("assistant") => {
                        emit(&app, json!({ "agentId": id, "kind": "status", "status": "running" }));
                        if let Some(content) = v["message"]["content"].as_array() {
                            for c in content {
                                match c["type"].as_str() {
                                    Some("text") => {
                                        if let Some(t) = c["text"].as_str() {
                                            emit(&app, json!({ "agentId": id, "kind": "token", "text": t }));
                                        }
                                    }
                                    Some("tool_use") => {
                                        let name = c["name"].as_str().unwrap_or("tool");
                                        emit(&app, json!({ "agentId": id, "kind": "tool", "text": name }));
                                    }
                                    _ => {}
                                }
                            }
                        }
                    }
                    Some("result") => {
                        let text = v["result"].as_str().unwrap_or("");
                        let cost = v["total_cost_usd"].as_f64();
                        emit(&app, json!({ "agentId": id, "kind": "result", "text": text, "costUsd": cost, "status": "idle" }));
                    }
                    _ => {}
                }
            }
            emit(&app, json!({ "agentId": id, "kind": "status", "status": "idle" }));
        });
    }

    // stderr: surface launch/runtime errors to the canvas.
    if let Some(stderr) = child.stderr.take() {
        let app = app.clone();
        let id = agent.id.clone();
        thread::spawn(move || {
            let reader = BufReader::new(stderr);
            for line in reader.lines().map_while(Result::ok) {
                if !line.trim().is_empty() {
                    emit(&app, json!({ "agentId": id, "kind": "error", "text": line }));
                }
            }
        });
    }

    procs.0.lock().unwrap().insert(agent.id.clone(), child);
    Ok(())
}

pub fn stop(procs: &RunningProcesses, id: &str) -> Result<(), String> {
    if let Some(mut child) = procs.0.lock().unwrap().remove(id) {
        let _ = child.kill();
    }
    Ok(())
}
