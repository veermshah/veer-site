---
title: "Hello, Lumvar"
description: "Lumvar cookbook: hello, lumvar."
sidebar:
  order: 7
---

The smallest complete program, also used in the [Quickstart](/start/quickstart/).

File: `examples/hello.lum` (included in every [release download](/download/))

```lumvar
// The smallest Lumvar program: open a context, generate, release it.
model tiny = "Qwen/Qwen2.5-0.5B-Instruct" { layers: 24, kv_heads: 2, head_dim: 64, kv: bf16 }

fn main() {
  let c = open tiny ++ "Say hello to Lumvar in five words:"
  let (c, reply) = gen c max 16
  print(reply)
  drop c
}
```

## Static plan

```text
$ lumvar plan examples/hello.lum --entry main
plan for `main`
  model tiny       kv=bf16 · 12.00 KiB/token · page 16 tok
  peak KV memory    960.00 KiB  at line 6
  live at peak      c (51 tok)
  prefill tokens    ≤ 35
  decode tokens     ≤ 16
  longest context   ≤ 51 tokens (tiny)
  context DAG (first 4 of 4 ops):
      0  L5    open                   -> c2           1 tok model tiny
      1  L5    append              c2 -> c4           34 tok 
      2  L6    gen                 c4 -> c6           16 tok max 16
      3  L8    drop                c6 ->              51 tok 
  reuse hints       seg1 (bos, 1 tok) used at steps [0, 1, 2]
                    seg3 (text, 34 tok) used at steps [1, 2]
```

## Simulated run

```text
$ lumvar run examples/hello.lum --stats --mock-tools
fix context

── engine: sim ──
  peak KV              960.00 KiB   planned ≤ 960.00 KiB     ✓
  prefill tokens               35   planned ≤ 35             ✓
  decode tokens                11   planned ≤ 16             ✓
  reused tokens                 0
  gen calls                     1
```




