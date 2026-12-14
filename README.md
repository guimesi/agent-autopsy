# <img src="dist/mark.svg" width="32" alt=""> Agent Autopsy

**Why did a five-agent workflow report 32% revenue growth when sales grew by only 8%?**

A single order appears twice in a SQL join. Fix the query or have a reviewer recompute the totals. Both interventions produce the right report. Only one fixes the query.

[**Investigate the case →**](https://guimesi.github.io/lab/agent-autopsy/index.html?lang=en&case=1#investigate) · [Compare all 32 runs](https://guimesi.github.io/lab/agent-autopsy/index.html?lang=en&case=1#experiments) · [Demo em português](https://guimesi.github.io/lab/agent-autopsy/index.html?lang=pt&case=1#investigate)

The simulator runs SQLite in your browser. Five deterministic agents work with synthetic data. You can replay each decision without an API key, a backend or a language model.

## Try two ways to repair the report

1. Open **Quarterly revenue** and select **Data**. Find order `205` in `orders`, then look for it in `events`. Two payment captures match the same R$24,000 order.
2. Select **SQL developer** and click **Run again**. Open **SQL** to see how `EXISTS` counts the order once, even when several events match.
3. Click **Reset**, select **Reviewer** and click **Run again**. Open **SQL** to compare the original query with the reviewer's independent calculation.

Q1 revenue stays at R$100,000 in all three runs.

| Intervention | Q2 from SQL | Q2 after review | Reported growth |
| --- | ---: | ---: | ---: |
| Original workflow | R$132,000 | R$132,000 | 32% |
| SQL developer only | **R$108,000** | R$108,000 | **8%** |
| Reviewer only | R$132,000 | **R$108,000** | **8%** |

**Why not use `SUM(DISTINCT amount)`?** Orders `104` and `105` are separate purchases of R$22,000 each. Deduplicating by amount would drop a valid sale in Q1. The unit to count is the order.

<details>
<summary><strong>Compare the two SQL queries</strong></summary>

The original query adds the order amount once for every matching capture.

```sql
SELECT o.quarter, SUM(o.amount) AS revenue
FROM orders AS o
JOIN events AS e ON e.order_id = o.id
WHERE o.status = 'paid'
  AND o.quarter IN (1, 2)
  AND e.kind = 'capture'
GROUP BY o.quarter ORDER BY o.quarter;
```

The revised query uses the payment events only to check whether a capture exists. Each paid order contributes at most once.

```sql
SELECT o.quarter, SUM(o.amount) AS revenue
FROM orders AS o
WHERE o.status = 'paid'
  AND o.quarter IN (1, 2)
  AND EXISTS (
    SELECT 1 FROM events AS e
    WHERE e.order_id = o.id
      AND e.kind = 'capture'
  )
GROUP BY o.quarter ORDER BY o.quarter;
```

</details>

<details>
<summary><strong>Passo a passo em português</strong></summary>

Abra a [demo em português](https://guimesi.github.io/lab/agent-autopsy/index.html?lang=pt&case=1#investigate). No caso **Receita trimestral**, compare as tabelas em **Dados**. O pedido `205` tem dois eventos de pagamento e entra duas vezes na soma.

1. Selecione **Agente SQL** e clique em **Reexecutar**. Veja na aba **SQL** como a consulta corrigida soma cada pedido uma vez.
2. Clique em **Reiniciar**, selecione **Revisor** e clique em **Reexecutar**. A consulta original ainda retorna R$ 132 mil, mas o revisor recalcula o total de R$ 108 mil a partir dos pedidos pagos.
3. Abra **Experimentos** para comparar as 32 combinações de intervenções. No caso **Margem bruta**, tente corrigir apenas o período e observe qual erro permanece.

</details>

## Three cases, 96 runs

Each agent has an original policy and an alternative. The engine tests all 32 combinations per case against the same source rows. A repair is **minimal** if it produces the correct result and no smaller subset of those interventions does.

| Case | Original → target | Minimal repairs | Correct runs |
| --- | --- | --- | ---: |
| [Revenue growth](https://guimesi.github.io/lab/agent-autopsy/index.html?lang=en&case=1#investigate) | 32% → 8% | SQL developer **or** reviewer | 24/32 |
| [Conversion rate](https://guimesi.github.io/lab/agent-autopsy/index.html?lang=en&case=2#investigate) | 40% → 25% | Data analyst **or** reviewer | 24/32 |
| [Gross margin](https://guimesi.github.io/lab/agent-autopsy/index.html?lang=en&case=3#investigate) | 42.86% → 20% | Planner + writer **or** reviewer + writer | 12/32 |

In the **conversion** case, five bot sessions all convert. Removing them changes the count from 10 of 25 sessions to 5 of 20. Two purchases in session `325` still count as one conversion.

In the **gross margin** case, the planner selects June alone and the writer divides profit by cost. Fixing the period alone gives 25%. Fixing the denominator alone gives 30%. The correct quarterly margin requires both the full quarter and revenue as the denominator.

## How the simulator assigns credit

The [engine](dist/engine.js) passes the reporting window from the planner to the data analyst, who selects the rows. The SQL developer aggregates them, the reviewer checks the totals and the writer computes the final percentage. A separate evaluator calculates the target from the source arrays. The agents never see that target.

For each intervention, the **Shapley value** is the average reduction in absolute error, in percentage points, when that intervention is added across all 120 possible orderings of the five agents.

In the revenue case, whichever repair comes first removes the full 24-point error. The second adds zero. Each comes first half the time, so **the SQL developer and reviewer receive 12 points each**. The credit measures how much a repair helps. It cannot tell you who introduced the error.

These counts describe a fixed set of policies on three synthetic cases. They do not estimate how often a production system or an LLM will fail.

## Reproduce the results

Use Node.js 20+ and Python 3.10+. The repository includes sql.js, and the Python scripts use only the standard library.

```sh
git clone https://github.com/guimesi/agent-autopsy.git
cd agent-autopsy
node test.cjs
python validate.py
```

- [Node tests](test.cjs) run all 96 combinations, replay each trace and check the reports, minimal repairs and total error reduction.
- [Python validation](validate.py) calls Node to obtain the traces, replays the queries in native SQLite and recomputes attribution with exact fractions over 120 permutations per case. The JavaScript engine uses weighted subsets instead.

<details>
<summary><strong>Export traces and decode intervention masks</strong></summary>

```sh
node test.cjs --json > traces.json
```

Each case includes the SQL seed, all 32 results, minimal repair masks and Shapley values. Each result records the five steps, executed queries, report, target and absolute error.

Add the weights of the agents whose alternative policies are active.

| Planner | Data analyst | SQL developer | Reviewer | Report writer |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 2 | 4 | 8 | 16 |

Mask `0` runs the original workflow. The minimal repair masks are `4` or `8` for revenue, `2` or `8` for conversion and `17` or `24` for margin. For example, `24 = 8 + 16` activates the reviewer and writer.

</details>

### Run locally or offline

```sh
python package.py
python -m http.server 4184 --bind 127.0.0.1 --directory dist
```

Open the [local demo in English](http://127.0.0.1:4184/index.html?lang=en). To run offline, extract `dist/Agent-Autopsy.zip` and open `Agent-Autopsy.html` without the server. The [packaging script](package.py) embeds the scripts, styles and fonts in that file.

The [interface](dist/app.js) stores run history in memory. Switching cases, resetting or reloading clears it. The [labels](dist/copy.js) and [project notes](dist/study.js) are available in English and Portuguese.

Built by [Guilherme Oliveira](https://github.com/guimesi) · [Portfolio](https://guimesi.github.io/en.html) · [sql.js license](dist/sql-LICENSE.txt) · [DM Sans license](dist/dmsans-OFL.txt)
