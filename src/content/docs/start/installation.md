---
title: Installation
description: Install the lumvar toolchain on macOS, Windows, or Linux.
---

## With a coding agent

If a coding agent (Claude Code, Codex, Cursor) will write your Lumvar, you don't need to install anything first. Run this in your project:

```sh
npx lumvar init
```

It adds `AGENTS.md`, `LUMVAR.md` (the language guide), a Claude Code skill and an MCP server entry. `uvx lumvar init` does the same with Python tooling. See [Get started with your agent](/agents/).

## With a package manager

```sh
npm i -g lumvar          # Node.js
pip install lumvar       # Python
uv tool install lumvar   # uv
```

## With the installer

The [Download page](/download/) detects your OS. Or use a one-line installer:

**macOS and Linux**

```sh
curl --proto '=https' --tlsv1.2 -LsSf https://github.com/veermshah/veer-site/releases/latest/download/lumvar-cli-installer.sh | sh
```

**Windows (PowerShell)**

```powershell
powershell -ExecutionPolicy Bypass -c "irm https://github.com/veermshah/veer-site/releases/latest/download/lumvar-cli-installer.ps1 | iex"
```

Windows users can also download the `.msi` installer from the [Download page](/download/).

## Check it works

```sh
lumvar --version
lumvar explain L0101
```

## Editor support

Lumvar files use the `.lum` extension. There is no language server yet. Rust or TypeScript syntax highlighting is a reasonable stand-in until there is (see the [roadmap](/reference/limitations/)).

## Running against a real model

`lumvar run` uses the built-in **simulated engine** by default, so you can learn the language with no GPU. To use a real model, start any OpenAI-compatible server and pass `--engine http`. See [Engines](/reference/engines/). For example, on a Mac with [llama.cpp](https://github.com/ggml-org/llama.cpp):

```sh
llama-server -m qwen2.5-0.5b-instruct-q8_0.gguf --port 8080
lumvar run hello.lum --engine http --endpoint http://localhost:8080 --dialect llamacpp
```
