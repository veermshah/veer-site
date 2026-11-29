---
title: Error index
description: Every diagnostic Lumvar can emit.
sidebar:
  order: 0
---

Every error and warning has a code. Run `lumvar explain CODE` in a terminal, or open its page here. Codes `L00xx` are syntax, `L01xx` types and linearity, `L02xx` planner budgets, `L03xx` the precision layer, `L04xx` information flow, and `W` codes are warnings.

| Code | Meaning |
|---|---|
| [L0001](/errors/l0001/) | invalid token |
| [L0002](/errors/l0002/) | syntax error |
| [L0003](/errors/l0003/) | loops must be bounded |
| [L0100](/errors/l0100/) | unknown name |
| [L0101](/errors/l0101/) | use of moved context |
| [L0102](/errors/l0102/) | context is never consumed |
| [L0103](/errors/l0103/) | branches disagree about a context |
| [L0104](/errors/l0104/) | loop changes context state |
| [L0105](/errors/l0105/) | context cannot be duplicated |
| [L0106](/errors/l0106/) | model mismatch |
| [L0110](/errors/l0110/) | type mismatch |
| [L0111](/errors/l0111/) | wrong number of arguments |
| [L0112](/errors/l0112/) | string bound exceeded |
| [L0113](/errors/l0113/) | unbounded loop |
| [L0114](/errors/l0114/) | recursion is not allowed |
| [L0115](/errors/l0115/) | unknown field |
| [L0116](/errors/l0116/) | structured output does not fit |
| [L0117](/errors/l0117/) | unbounded string appended to a context |
| [L0118](/errors/l0118/) | invalid declaration |
| [L0119](/errors/l0119/) | duplicate definition |
| [L0120](/errors/l0120/) | unknown span |
| [L0121](/errors/l0121/) | duplicate span label |
| [L0130](/errors/l0130/) | speculation must end in commit or rollback |
| [L0131](/errors/l0131/) | outer context used inside speculation |
| [L0132](/errors/l0132/) | statement not allowed here |
| [L0200](/errors/l0200/) | KV memory budget exceeded |
| [L0201](/errors/l0201/) | prefill budget exceeded |
| [L0202](/errors/l0202/) | context length exceeded |
| [W0210](/errors/w0210/) | splice forces re-prefill |
| [L0300](/errors/l0300/) | tensor shape mismatch |
| [L0301](/errors/l0301/) | accuracy bound violated |
| [L0302](/errors/l0302/) | possible overflow in number format |
| [L0303](/errors/l0303/) | unknown number format |
| [L0400](/errors/l0400/) | untrusted data reaches a trusted position |
| [L0401](/errors/l0401/) | privileged action controlled by untrusted data |
| [L0402](/errors/l0402/) | secret data reaches a public position |
| [L0403](/errors/l0403/) | egress controlled by secret data |
| [L0404](/errors/l0404/) | cannot endorse a value of unbounded capacity |
| [L0405](/errors/l0405/) | endorse or declassify depends on untrusted data |
| [L0406](/errors/l0406/) | endorsement budget exceeded |
| [L0407](/errors/l0407/) | declassifying untrusted data |
| [L0420](/errors/l0420/) | untrusted parameter on a privileged tool |
| [L0421](/errors/l0421/) | secret parameter on an egress tool |
| [L0422](/errors/l0422/) | inline label loosens the policy |
| [L0423](/errors/l0423/) | tool not listed in the policy |
| [L0424](/errors/l0424/) | trusted entry parameter under an untrusted-entry policy |
| [L0425](/errors/l0425/) | policy names an unknown parameter |
