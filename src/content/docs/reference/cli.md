---
title: CLI
description: Every lumvar subcommand and flag.
---

```text
lumvar check <file>                 type-check + plan; exit 1 on errors
lumvar plan  <file> [--entry F] [--json]
lumvar run   <file> [--entry main] [--engine sim|http] [--endpoint URL]
                  [--dialect sglang|vllm|llamacpp|openai] [--model ID]
                  [--tool NAME=CMD]... [--arg NAME=VALUE]... [--stats]
lumvar types <file>                 inferred signatures (with tensor bounds)
lumvar audit <file> [--entry F] [--json]
                                  information-flow certificate; exit 1 on a violation
lumvar explain [CODE] [--markdown-dir DIR]
lumvar --version
```

## `lumvar run`

- `--arg doc=@notes.txt` reads a file. `--arg n=3` parses by the parameter's type. String arguments must fit their declared bound.
- `--tool search='python search.py'` binds a declared tool to a shell command. Arguments are passed as a JSON object on stdin and as `LUMVAR_ARG_<NAME>` environment variables, and stdout is the result (truncated to the declared bound). Unbound tools return a deterministic placeholder.
- `--stats` prints measured engine statistics next to the plan: peak KV, prefill and decode tokens, reused tokens, and (HTTP) server-reported prompt and cached tokens.
- `LUMVAR_API_KEY` or `OPENAI_API_KEY` is sent as a bearer token if set.

Exit codes: `0` ok, `1` compile error, `2` usage/IO error, `3` runtime error.

## `lumvar audit`

Prints, for each entry function (or `--entry F`), the untrusted and secret sources it reads, every `@privileged` and `@egress` tool call with the labels of its arguments and of the control path that decides it, and every `endorse` with its bits and run count. See [Information flow](/reference/information-flow/).

`--json` emits `{ file, violations, functions: [{ function, sources, sinks, casts, endorsed_bits, budget_bits, ok }] }`, where each label is `{ trusted, public }`. Exit code `1` if any flow is unsafe, so it works as a CI gate.

## `lumvar plan --json`

An array of plans (one per planned function) with fields `entry`, `peak_kv_bytes`, `live_at_peak`, `prefill_tokens`, `decode_tokens`, `models`, `forks`, `splices`, `trace` (the context DAG), `reuse_hints`, and `segments`. Intended for engines, dashboards, and CI checks.
