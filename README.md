# Agent Autopsy

Trace an incorrect business metric to a faulty SQL join or a missed review. Compare interventions in a five-agent simulator and compute exact Shapley values.

[Interactive demo](https://guimesi.github.io/lab/agent-autopsy/index.html?lang=en) · [Português](https://guimesi.github.io/lab/agent-autopsy/index.html?lang=pt)

## Quick start

Run `node test.cjs` and `python validate.py`. Generate the portable build with `python package.py`, then extract `dist/Agent-Autopsy.zip` and open `Agent-Autopsy.html`. You can also serve `dist` over HTTP after packaging.

The 32 intervention sets and all 120 permutations per case are checked against an independent Python implementation. The agents follow deterministic policies on synthetic data.

## Documentation

## Uso rápido

Execute `python package.py` e extraia o ZIP e abra **Agent-Autopsy.html** em um navegador atual. O arquivo funciona sozinho, com todos os recursos incorporados. Não pede login, servidor local ou chave de API. Para ver os arquivos editáveis, abra a pasta dist. Os dados são sintéticos e cada agente executa uma política determinística.

1. Abra o caso de receita e confira a consulta SQL e as duas tabelas em Dados.
2. Com o Agente SQL selecionado, clique em Reexecutar. Observe que o crescimento passa de 32% para 8%.
3. Reinicie, selecione o Revisor e reexecute. O SQL ainda produz R$ 132 mil no segundo trimestre, mas a conferência independente corrige o valor antes da publicação.
4. No caso de margem, teste apenas o Planejador. Em seguida, aplique a correção do Redator.
5. A aba Experimentos mostra todas as combinações e permite reproduzi-las.

## Reproduction

Open Agent-Autopsy.html directly for an offline version. No remote calls are needed. The dist directory contains editable source. Use Node 20+ and Python 3.10+ for verification. No npm or pip installation is needed.

```sh
node test.cjs
python validate.py
node test.cjs --json
```

The final command writes a self-contained JSON trace to stdout, including synthetic seed SQL, stage messages, the query and independent review when applicable, the reported number, target, absolute error and policy credits. To rebuild the downloadable package use python package.py. For local development use python -m http.server 4184 --bind 127.0.0.1 --directory dist.

## Design

- dist/engine.js implements planning, data selection, SQLite aggregation, review and report generation as separate deterministic policy functions. The evaluator independently computes targets from the source arrays. It never passes a target or loss to an agent.
- dist/app.js controls the graph, policy intervention state, execution history, SQL inspection, data tables and comparisons. dist/copy.js and dist/study.js contain bilingual presentation text. dist/art.js defines five vector sprites and the interface icons.
- The in-memory SQLite database uses sql.js 1.13.0 (asm.js, SQLite 3.49.1) from the npm distribution. License included in dist/sql-LICENSE.txt. DM Sans is distributed under the SIL Open Font License in dist/dmsans-OFL.txt.
- No language model, user data, tokens, telemetry or external service is required. Changing cases or reloading clears run history. The data are deliberately small and fixed to isolate controlled failures.

## Interventions

Each run uses a five-bit mask. From least to most significant bit, the weights are 1 for Planner, 2 for Data analyst, 4 for SQL developer, 8 for Reviewer and 16 for Report writer. A set bit chooses that agent's alternative policy. All other policies remain as specified. Every run starts from source rows without mutating the database. A minimal repair is a successful mask for which every proper subset fails.

| Case | Original | Target | Minimal repair masks | Successful runs |
|---|---:|---:|---|---:|
| Quarterly revenue | 32% | 8% | 4 or 8 | 24/32 |
| Conversion | 40% | 25% | 2 or 8 | 24/32 |
| Gross margin | 42.85714286% | 20% | 17 or 24 | 12/32 |

For case 1 the duplicate capture for order 205 multiplies the order amount in a join. Checking existence or reconstructing the amount independently from paid orders eliminates the duplicate. Two different orders in Q1 both have a value of 22,000. Summing distinct amounts would be an incorrect shortcut. Case 2 has 20 human sessions, five converting, plus five converting bots. The repeated purchase in session 325 must not count as a second session. Case 3 requires both a full-quarter aggregation and a margin denominator of revenue. Reviewing the data before the final step cannot catch a formula error introduced later.

## Attribution and validation

For policy set S, E(S) is the absolute difference between the report and the target in percentage points. A policy's marginal effect is E(S) minus E(S plus the policy). Shapley credit averages this over all orderings. The browser weights each subset S excluding that agent by 1 / (5 × C(4, |S|)). The Python check enumerates all 120 permutations for each case with exact fractions. It replays the SQL in native SQLite, checks independently specified aggregates and recomputes every report.

The values measure effects under this particular roster of available interventions. Equal credit can go to the source of a mistake and to a later reviewer. These experiments do not estimate failure rates of deployed language models. The reported percentages apply only to the supplied cases.
