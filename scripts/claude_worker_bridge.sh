#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'USAGE'
Usage:
  scripts/claude_worker_bridge.sh --cwd <repo> --task <task.md> [--mode tmux|exec|print] [--session <tmux-name>]

Purpose:
  Run Claude Code as a bounded worker from a written task file, with project cwd,
  persistent logs, and a mandatory guardrail prompt.

Modes:
  print   Print the command that would run. No Claude process is started.
  exec    Run Claude in the current terminal and tee output to log.
  tmux    Start Claude in a detached tmux session and tee output to log.

Environment overrides:
  CLAUDE_BRIDGE_CLI   Claude CLI binary. Default: claude
  CLAUDE_BRIDGE_ARGS  Claude non-interactive args. Default: -p. Custom args use Python 3 shlex.

Examples:
  scripts/claude_worker_bridge.sh --cwd /path/to/repo --task /path/to/repo/tmp/task.md --mode print
  scripts/claude_worker_bridge.sh --cwd /path/to/repo --task /path/to/repo/tmp/task.md --mode tmux --session claude-p6c
USAGE
}

# Keep UTF-8 paths intact even when Bash 3.2 would escape individual bytes with %q.
xjb_bridge_quote_word() {
  local quote="'" escaped="'\\''"
  printf "'%s'" "${1//$quote/$escaped}"
}

mode="print"
session=""
cwd=""
task=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --cwd)
      cwd="${2:-}"; shift 2 ;;
    --task)
      task="${2:-}"; shift 2 ;;
    --mode)
      mode="${2:-}"; shift 2 ;;
    --session)
      session="${2:-}"; shift 2 ;;
    -h|--help)
      usage; exit 0 ;;
    *)
      echo "unknown arg: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [[ -z "$cwd" || -z "$task" ]]; then
  echo "--cwd and --task are required" >&2
  usage >&2
  exit 2
fi
if [[ ! -d "$cwd" ]]; then
  echo "cwd not found: $cwd" >&2
  exit 2
fi
cwd="$(CDPATH= cd -- "$cwd" && pwd -P)"
if [[ ! -f "$task" ]]; then
  echo "task file not found: $task" >&2
  exit 2
fi
case "$mode" in
  print|exec|tmux) ;;
  *) echo "invalid --mode: $mode" >&2; exit 2 ;;
esac

claude_cli="${CLAUDE_BRIDGE_CLI:-claude}"
claude_args="${CLAUDE_BRIDGE_ARGS:--p}"
if ! command -v -- "$claude_cli" >/dev/null 2>&1; then
  echo "Claude CLI not found: $claude_cli" >&2
  echo "Set CLAUDE_BRIDGE_CLI=/path/to/claude if needed." >&2
  exit 127
fi
case "$claude_cli" in
  /*|[A-Za-z]:[\\/]*) ;;
  */*) claude_cli="$PWD/$claude_cli" ;;
esac

claude_args_quoted=-p
if [[ "$claude_args" != -p ]]; then
  claude_args_quoted="$(python3 - "$claude_args" <<'PY'
import shlex, sys
sys.stdout.buffer.write(" ".join(shlex.quote(arg) for arg in shlex.split(sys.argv[1])).encode("utf-8"))
PY
)"
fi

repo_name="$(basename "$cwd")"
# Concurrent workers in the same project must not overwrite each other's prompts.
ts="$(date +%Y%m%d_%H%M%S)_$$"
bridge_dir="$cwd/.auto_coding/claude_bridge"
mkdir -p "$bridge_dir"
run_task="$bridge_dir/task_${ts}.md"
run_prompt="$bridge_dir/prompt_${ts}.md"
run_log="$bridge_dir/run_${ts}.log"
run_cmd="$bridge_dir/run_${ts}.sh"
cp -- "$task" "$run_task"

cat > "$run_prompt" <<PROMPT
You are a Claude Code worker controlled by a Codex architecture reviewer.

Repository cwd:
$cwd

Hard boundaries:
- Follow the supplied project rules and corrections. Past preferences do not grant permission.
- Use the project's authorized MCP, CLI and UI for debugging. Do not probe for system permissions, request broader access or start a separate test service. Report any missing capability.
- Do not change environment variables, shell profiles, global config, PATH, launch agents, system services, or login items.
- Do not install software or dependencies: no brew/apt/pip/npm/pnpm/bun/go get/go mod tidy unless explicitly stated in the task.
- Do not commit, tag, push, reset, rebase, or delete files unless explicitly stated in the task.
- Do not touch files outside the repository cwd.
- Keep changes minimal and scoped to the task.
- If requirements are ambiguous or blocked, stop and report. Do not invent architecture.
- Before finishing, report: git status --short, git diff --stat, changed files, tests run.

Task:
$(cat "$run_task")
PROMPT

{
  printf '#!/usr/bin/env bash\nset -euo pipefail\ncd -- %s\n' "$(xjb_bridge_quote_word "$cwd")"
  printf 'run_prompt=%s\nrun_log=%s\n' "$(xjb_bridge_quote_word "$run_prompt")" "$(xjb_bridge_quote_word "$run_log")"
  printf 'claude_command=(%s %s)\n' "$(xjb_bridge_quote_word "$claude_cli")" "$claude_args_quoted"
  cat <<'RUNNER'
printf '== claude worker started ==\n'
printf 'cwd: %s\n' "$(pwd)"
printf 'prompt: %s\n' "$run_prompt"
printf 'log: %s\n' "$run_log"
printf '\n== preflight git status ==\n'
git status --short || true
printf '\n== claude output ==\n'
"${claude_command[@]}" "$(cat "$run_prompt")"
printf '\n== postflight git status ==\n'
git status --short || true
printf '\n== postflight diff stat ==\n'
git diff --stat || true
RUNNER
} > "$run_cmd"
chmod +x "$run_cmd"

printf 'bridge_dir=%s\n' "$bridge_dir"
printf 'task=%s\n' "$run_task"
printf 'prompt=%s\n' "$run_prompt"
printf 'log=%s\n' "$run_log"
printf 'cmd=%s\n' "$run_cmd"

case "$mode" in
  print)
    printf '\nRun command:\n%s 2>&1 | tee %s\n' "$(xjb_bridge_quote_word "$run_cmd")" "$(xjb_bridge_quote_word "$run_log")"
    ;;
  exec)
    "$run_cmd" 2>&1 | tee "$run_log"
    ;;
  tmux)
    if ! command -v tmux >/dev/null 2>&1; then
      echo "tmux not found. Use --mode exec or install tmux yourself." >&2
      exit 127
    fi
    if [[ -z "$session" ]]; then
      session="claude_${repo_name}_${ts}"
    fi
    tmux new-session -d -s "$session" -c "$cwd" bash -c '
      "$1" 2>&1 | tee "$2"
      printf "\n[claude bridge done] log: %s\n" "$2"
      exec "$SHELL" -l
    ' bash "$run_cmd" "$run_log"
    printf 'tmux_session=%s\n' "$session"
    printf 'attach=tmux attach -t %s\n' "$(xjb_bridge_quote_word "$session")"
    ;;
esac
