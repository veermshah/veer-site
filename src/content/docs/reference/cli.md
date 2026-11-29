---
title: CLI
description: Every lumvar subcommand and flag.
---

```text
lumvar init  [DIR] [--force] [--no-mcp] [--no-example]
                                  set a project up for coding agents
lumvar check <files or dirs> [--json | --format human|json|sarif]
                                  type-check + plan; exit 1 on errors
lumvar plan  <file> [--entry F] [--json]
lumvar run   <file> [--entry main] [--engine sim|http|anthropic] [--endpoint URL]
                  [--dialect sglang|vllm|llamacpp|openai|openai-chat|anthropic]
                  [--model ID] [--tool NAME=CMD]... [--mock-tools]
                  [--arg NAME=VALUE]... [--stats]
lumvar audit <files or dirs> [--entry F] [--json | --format human|json|sarif|markdown]
                  [--baseline FILE --fail-on-new]
                                  information-flow certificate; exit 1 on a violation
lumvar types <file>                 inferred signatures (with tensor bounds)
lumvar explain [CODE] [--markdown-dir DIR]
lumvar guide                        print the language guide for coding agents
lumvar mcp                          Model Context Protocol server on stdio
lumvar --version
```

`check`, `run` and `audit` also take the policy flags: `--policy PATH` adds a policy file, `--require-policy` fails if none applies, and `--strict` treats unlabelled tool arguments as egress sinks when there is no policy. See [Security policy](/reference/policy/).

Exit codes: `0` ok, `1` compile error, information-flow violation or (with `--fail-on-new`) new risk, `2` usage or I/O error, `3` runtime error.

## `lumvar run`

- `--arg doc=@notes.txt` reads a file. `--arg n=3` parses by the parameter's type. String arguments must fit their declared bound.
- `--tool search='python search.py'` binds a declared tool to a shell command. Arguments arrive as a JSON object on stdin, and stdout is the result (truncated to the declared bound). `--tool-env-args` also passes them as `LUMVAR_ARG_<NAME>` environment variables, for old scripts. Each call is killed after `--tool-timeout` seconds (default 60, `0` for no limit).
- The runtime fails closed: calling a tool with no `--tool` binding is an error. `--mock-tools` answers unbound tools with placeholder text instead, for simulated runs.
- `--engine anthropic` runs on Claude with `ANTHROPIC_API_KEY`. `--engine http` talks to a model server picked by `--dialect`; `LUMVAR_API_KEY` or `OPENAI_API_KEY` is sent as a bearer token if set. `--timeout`, `--max-retries`, `--request-deadline`, `--temperature`, `--effort` and `--reasoning-headroom` tune requests. See [Hosted models](/reference/providers/) and [Engines](/reference/engines/).
- `--stats` prints measured engine statistics next to the plan: peak KV, prefill and decode tokens, reused tokens, and for servers the provider-reported prompt, cached and output tokens.

## `lumvar audit`

Prints, for each entry function (or `--entry F`), the policy files it applied, the untrusted and secret sources it reads, every `@privileged` and `@egress` tool call with the labels of its arguments and of the control path that decides it, the step-by-step path for any unsafe flow, and every `endorse` with its bits and run count. See [Information flow](/reference/information-flow/).

`--json` (or `--format json`) adds a deterministic certificate with source hashes, every sink and every `endorse` and `declassify` site. `--format sarif` writes GitHub code scanning output. `--baseline old.json --fail-on-new` fails when a change makes the program riskier than the baseline. Exit code `1` if any flow is unsafe, so it works as a CI gate. See [CI gate](/reference/ci/).

## `lumvar plan --json`

An array of plans (one per planned function) with fields `entry`, `peak_kv_bytes`, `live_at_peak`, `prefill_tokens`, `decode_tokens`, `models`, `forks`, `splices`, `trace` (the context DAG), `reuse_hints`, and `segments`. Intended for engines, dashboards, and CI checks.
