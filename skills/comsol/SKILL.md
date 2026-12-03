---
name: comsol
description: >
  Compiles and runs package-free Java against a COMSOL Multiphysics server
  (auto-starting and listening on mphserver when not already running), using
  the bundled comsol compile command and the apiplugins classpath. Use when
  inspecting or modifying a COMSOL model, setting parameters, running a study,
  building geometry from a model card, or when the user mentions mphserver,
  the COMSOL Java API, comsol-api, or 建模.
compatibility: >
  Requires COMSOL Multiphysics 6.2 or newer on the same computer (or a remote
  mphserver). No Python package and no extra Java libraries.
metadata:
  version: "2.1.0"
  comsol_version: "6.2"
---

# COMSOL API client

Inspect and modify the model on a COMSOL Multiphysics server (`mphserver`). One interaction is one Java file: connect, read the model tag, change the model, disconnect.

Do not spawn a duplicate COMSOL server when one is already listening. Do not call `ModelUtil.initStandalone`. Do not add Java packages or extra libraries.

## Update check

On the first COMSOL-related task in a session, run from this skill directory:

```bash
node scripts/check-update.js
```

`scripts/run-java.sh` also runs a 24-hour cached check on stderr automatically (disable with `COMSOL_SKILL_NO_UPDATE_CHECK=1`).

If a newer version or an outdated sibling copy is reported, tell the user and offer the printed upgrade commands (for an in-place refresh of installed copies, `node scripts/update-skill.js --all` from the skill directory). Do not overwrite any installed copy unless the user asks.

## Server

`scripts/run-java.sh` automatically checks `COMSOL_HOST:COMSOL_PORT` (`localhost:2036` by default) via `scripts/ensure-server.sh`. If no server is listening locally, it launches `comsol mphserver -port 2036 -multi on -login never` in the background and waits until the port is ready. Set `COMSOL_AUTO_START_SERVER=0` to disable auto-start.

You can also manage the server directly:

```bash
bash scripts/ensure-server.sh          # start if not listening, then wait until ready
bash scripts/ensure-server.sh status   # check whether HOST:PORT is listening
bash scripts/ensure-server.sh stop     # stop the managed mphserver process
```

The very first time `mphserver` is used on a machine, COMSOL requires an interactive launch (`comsol mphserver -port 2036 -multi on`) to store a username and password. After that, `-login never` works automatically (`Cannot find login information` means that one-time login has not been saved yet).

Override the connection with `COMSOL_HOST` and `COMSOL_PORT`. When the server requires credentials, set both `COMSOL_USER` and `COMSOL_PASSWORD`. Set `COMSOL_ROOT` only when the install is not under `/Applications/COMSOL*/Multiphysics`, `/usr/local/comsol*/multiphysics`, or `$HOME/comsol*/multiphysics`.

## Run

`scripts/run-java.sh` sits next to this file. Run it from the project root so the logs land in that project's `comsol-api-runs/`:

```bash
bash scripts/run-java.sh path/to/Interaction.java
```

The script copies the source into `comsol-api-runs/<timestamp>-<ClassName>/` and writes:

- `<ClassName>.java` — the source that was run
- `compile.log` — `comsol compile` output
- `stdout.log` — the Java program's stdout and stderr
- `progress.log` — COMSOL progress (computation time, memory, degrees of freedom) from `ModelUtil.showProgress`

Read `stdout.log` and `progress.log` before the next interaction. Do not edit a previous run directory.

## Java file

Default package. File name equals the public class name. `main` receives `host`, `port`, absolute progress-log path, then optional `user` and `password`. The wrapper supplies those arguments.

Call sequence:

1. `ModelUtil.connect`
2. `ModelUtil.showProgress(progressPath)`
3. Print every entry of `ModelUtil.tags()` as `MODEL_TAG <tag>`. If the list is empty, print `NO_MODEL` and exit 2, unless this interaction's task is to create or load a model.
4. Change the model only after the tag has been printed.
5. `ModelUtil.disconnect()` then `System.exit`, both inside `finally`. A server-side exception leaves non-daemon threads running and the client hangs if the process is allowed to return normally.

```java
import com.comsol.model.*;
import com.comsol.model.util.*;

public class SetParameter {
  public static void main(String[] args) {
    String host = args[0];
    int port = Integer.parseInt(args[1]);
    String progressPath = args[2];
    int exitCode = 0;
    try {
      if (args.length >= 5) {
        ModelUtil.connect(host, port, args[3], args[4]);
      } else {
        ModelUtil.connect(host, port);
      }
      ModelUtil.showProgress(progressPath);
      String[] tags = ModelUtil.tags();
      if (tags.length == 0) {
        System.out.println("NO_MODEL");
        exitCode = 2;
        return;
      }
      String tag = tags[0];
      Model model = ModelUtil.model(tag);
      System.out.println("MODEL_TAG " + tag);
      model.param().set("agent_probe", "42");
      String value = model.param().get("agent_probe");
      System.out.println("PARAM agent_probe=" + value);
    } finally {
      ModelUtil.disconnect();
      System.exit(exitCode);
    }
  }
}
```

Before editing a node, print its feature tags (`model.component().tags()`, then the physics or geometry tags). Use tags copied from the model. Do not invent them.

## Build from a model card

When the user asks to create or change geometry, read [model-card.md](model-card.md) and follow it. Build only the fields the card contains. Do not invent a missing number, tag, physics interface, or material node.

A filled card is [examples/layer-stack.md](examples/layer-stack.md). New cards copy that shape. If the user has not provided a card, write one in that shape from the documents they named, show it, and build only after the numbers are on the card.
