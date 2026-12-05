<p align="center">
  <img src="docs/readme/banner.png" alt="The Goal toolkit: find the constraint, then fix it" width="100%">
</p>

<p align="center">
  <b>Find the constraint in your work, then test what to change.</b><br>
  Theory of Constraints tools from <i>The Goal</i> by Eliyahu M. Goldratt: a CLI, an agent skill and a browser app.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-1f8a4c?style=flat-square" alt="MIT license">
  <img src="https://img.shields.io/badge/CLI-Python%203%20stdlib-3776ab?style=flat-square&logo=python&logoColor=white" alt="Python 3, standard library only">
  <img src="https://img.shields.io/badge/app-no%20build%2C%20no%20CDN-6b7280?style=flat-square" alt="App with no build step and no CDN">
  <img src="https://img.shields.io/badge/agent-skill-c2352a?style=flat-square" alt="Agent skill">
</p>

<p align="center">
  <img src="docs/readme/demo.webp" width="100%" alt="Dice game: 20 rounds without a rope end with 32 units of WIP; the rope cuts WIP to 5 and ships the same 56 units">
</p>

## Why

- **The constraint from your data.** Give a CSV of work items with stage times. You get the constraint stage, its share of the days and the top cause of the wait.
- **A verdict first.** Each view starts with the answer, three or four numbers and the next step, with its chapter in the book.
- **Test a change before you make it.** Exploit, rope, buffer and extra capacity, with your policy against the best policy.
- **Agent first.** An agent runs `goal` on your data and sends you a link to the exact result. You open it and explore.
- **Local and small.** The CLI needs Python 3 only. The app is static HTML. It opens from `file://` and makes no network calls.

## Screens

<table>
  <tr>
    <td align="center" width="50%">
      <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/finder-dark.png"><img src="docs/readme/finder-light.png" alt="Bottleneck finder: security review is the constraint with 45% of deal-days"></picture>
      <br><b>Bottleneck finder</b><br><sub>Constraint, causes, WIP aging</sub>
    </td>
    <td align="center" width="50%">
      <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/flow-dark.png"><img src="docs/readme/flow-light.png" alt="Flow lab: net profit per day at each focusing step"></picture>
      <br><b>Flow lab</b><br><sub>Five focusing steps, in dollars</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/mix-dark.png"><img src="docs/readme/mix-light.png" alt="T, I, OE: the cost view loses $300, the constraint view makes $300"></picture>
      <br><b>T · I · OE</b><br><sub>Cost view against constraint view</sub>
    </td>
    <td align="center" width="50%">
      <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/cloud-dark.png"><img src="docs/readme/cloud-light.png" alt="Evaporating cloud rendered to SVG by the CLI"></picture>
      <br><b>Thinking process</b><br><sub>Clouds and trees as SVG</sub>
    </td>
  </tr>
</table>

The app also has **Machines** (does a new machine make money), **Buffers** (which order needs help now), the **Dice game** and a **Map** of each concept by chapter.

## Quick start

You need Python 3 and a browser. Screenshots (`--shot`, `goal shot`) also need [playwright-cli](https://github.com/microsoft/playwright-cli).

```sh
git clone https://github.com/StefMVP/the-goal-tools.git && cd the-goal-tools
bin/goal --show analyze examples/demo-crm/inputs/deals.csv --unit deal
```

The command prints the constraint, the Pareto by stage and by cause, and a `url` line. Open the URL in your browser to see the result in the app.

To open the app without data, open `app/index.html`, or run `bin/goal serve` and open the URL that it prints.

## Try it with sample data

```sh
bin/goal analyze examples/orders.csv                  # constraint, Pareto, WIP aging
bin/goal flow --stages examples/demo-crm/stages.json  # T/day, WIP and lead time at each focusing step
bin/goal sim dice --seed 7 --slow 3 --rope            # dice game with a slow station and a rope
bin/goal mix examples/pq.json                         # product mix: cost view against constraint view
bin/goal machines --preset ncx10                      # old machines against a new machine
bin/goal cloud new > cloud.json && bin/goal cloud render cloud.json --format svg > cloud.svg
```

Add `--show` to `analyze`, `flow`, `mix`, `machines` or `sim dice` to get the app URL of that result. Add `--shot out.png` to also save a screenshot. The output is JSON when you pipe it or use `--json`.

[examples/demo-crm](examples/demo-crm/README.md) is the sales pipeline of a fictional company. All sample data is synthetic.

## Use with an agent

Put `bin/goal` on your `PATH` and give your agent the skill in [skills/the-goal](skills/the-goal/SKILL.md):

```sh
ln -s "$PWD/bin/goal" ~/.local/bin/goal
cp -r skills/the-goal ~/.claude/skills/        # or the skill folder of your agent
```

Then ask, for example, "find the constraint in deals.csv". The agent runs `goal`, reads the result and sends you the link and a screenshot.

## Compared with other tools

| Tool | Focus | Data source | Runs | Cost |
|---|---|---|---|---|
| **the-goal** | Constraint, TOC tests, clouds and trees | CSV file | Local, no network | Free, MIT |
| [ActionableAgile Analytics](https://actionableagile.com/) | Cycle time, aging, forecasts | Jira, Azure, CSV, Excel | Jira app, Azure, SaaS | Paid, free trial |
| [Nave](https://getnave.com/) | Flow metrics, forecasts | Jira, Azure DevOps, Trello, Asana, CSV | Hosted, EU | Quote per board, 14-day trial |
| [Flying Logic](https://www.flyinglogic.com/) | Logic diagrams, TOC trees | You draw the diagram | Desktop: Windows, macOS, Linux | From $8.25/month, 14-day trial |

Use the-goal to find the constraint in an export and test a TOC change, free and offline. Use ActionableAgile or Nave for a live tracker link and delivery forecasts. Use Flying Logic for large logic diagrams that you edit by hand.

<details>
<summary><b>CSV format</b></summary>

`id,stage,start,end,cause,owner`, one row for each stage of an item. Times are ISO dates or `YYYY-MM-DDTHH:MM` (UTC). An empty `end` is an open item. `cause` and `owner` are optional. Use `--as-of 2026-05-01` to set the clock for open items.

</details>

<details>
<summary><b>All commands</b></summary>

| Command | Result |
|---|---|
| `goal analyze items.csv` | constraint, Pareto by stage and cause, WIP aging, median lead time |
| `goal flow --stages s.json [--optimal]` | five focusing steps on your stages; best exploit, rope and capacity |
| `goal sim dice [--optimal]` | dice game totals and score; best Herbie position, rope and buffer |
| `goal buffers dbr\|ccpm --tasks 1.5,1.5,1.5 --target 90` | smallest buffer that meets the target service level |
| `goal mix pq.json` | product mix: margin per unit against T per constraint minute |
| `goal machines --preset NAME` | cost per part against plant T, I and OE |
| `goal des model.json` | discrete-event flow simulation with resources and calendars |
| `goal cloud\|tree new\|validate\|render` | evaporating clouds and CRT, FRT, PRT, TT trees as JSON, Markdown or SVG |
| `goal chapters`, `goal concept ID`, `goal search Q` | book data: concepts by chapter |
| `goal open TAB`, `goal serve`, `goal shot TAB --out x.png` | app URL, local server, screenshot |

`bin/goal COMMAND --help` gives all options.

</details>

<details>
<summary><b>Private cases</b></summary>

Put your own data in `local/cases/NAME/`. Git ignores `local/`. Start from [examples/case-template](examples/case-template). `bin/goal case build NAME` writes `local/cases.js`, and the app adds the tab `#/case/NAME`.

</details>

<details>
<summary><b>Security</b></summary>

- `goal serve` listens on `127.0.0.1` only.
- The app loads no remote scripts, fonts or data.
- Your data stays in `local/`, which Git ignores.

</details>

## Develop

```sh
scripts/test.sh               # syntax, data, unit, parity and UI checks
bun scripts/readme-media.ts   # README images from the sample data (needs Chromium, ImageMagick, ffmpeg)
```

Notes for agents that change the code: [AGENTS.md](AGENTS.md).

## License

MIT
