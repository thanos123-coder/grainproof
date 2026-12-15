# Grainproof

Engineering and data · Product report · Version 0.2.0 · 15 December 2026

**Diagnose totals that match globally while individual groups disagree at several levels.**

## Who would open it

A data lead sees matching country totals but the north has 8 too many and the south 8 too few. The work is to find where errors cancel before signing off a transfer.

## Trace offsets to individual rows

A parent total can hide several gains and losses. Reporting the amount that first cancels at each parent helps locate the problem, but a reviewer still has to work out which individual source lines could account for it. Joining every loss to every gain creates far too many candidate pairs.

Added constructive line pairing with exact decimal cancellation and a residual work list.

Select `pairs` in **Results**. Follow gainRow and lossRow back to the one-based input lines. Each amount is matched inside its narrowest common group. Open unmatched for the residual after all offsets.

**Worked example** — At East the loss in row 2 cancels 8 of the gain in row 1. A further loss of 2 in West stays unmatched.

## Research and comparison

* [dbt Labs · Audit helper](https://github.com/dbt-labs/dbt-audit-helper) — Comparison macros can align records by primary key and count changed identities. A source line reference is needed when more than one line shares the same path.

* [PostgreSQL · Grouping sets and ROLLUP](https://www.postgresql.org/docs/current/queries-table-expressions.html) — Hierarchical grouping computes intermediate subtotals. Comparing subtotals alone cannot pair offsetting changes hidden above a lower group.

The current hierarchy separates child and newly hidden discrepancies. A record comparison shows individual edits. A constructive pairing joins those perspectives, yielding an auditable work list with a checkable residual.

## Design and verification for version 0.2

Produce a non-duplicating explanation of cancellation. Match losses to gains at the narrowest common group, include the two input row numbers, and list the remaining unmatched amounts after the root is reconciled.

Use the same scaled decimal integer representation as the group totals. Traverse groups bottom up. Keep queues of unused amounts and consume the smaller of the two ends per match. Pass residuals upward. Each match exhausts at least one entry. With bounded path depth, the pass grows with line count times depth and has no Cartesian expansion.

**Check this case** — In the sample the South loss and North gain pair for 8 at East. Add a West loss of 2 and only that loss remains unmatched. For two offsetting entries under exactly the same path, preserve both row identities. Fractional inputs must reconcile without tiny phantom residuals.

Pairings demonstrate one possible explanation, not a reconstruction of actual transfers. Equivalent explanations can change with row order. The totals remain the check on the result.

**Implementation limits** — Pairings illustrate a possible explanation. They cannot establish where money or records actually moved.

## Follow-up review

A row reconciliation now separates each signed change into its paired and residual amounts.

Use reconciliation to verify that paired and remainder add back to each original change, including repeated paths.

**Regression case** — A gain of 0.4 against losses of 0.1 and 0.2 leaves precisely 0.1 on the gain line.

A negative paired value indicates a loss. Pairings are illustrative and can change with input order.

## Alternate example · South changes reporting region

Move South from East to Central. The opposing changes of 8 now cancel at the overall total instead of within East.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `sites` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Read new offset to locate where gains and losses first cancel. Summing total offsets across parent and child groups counts the same discrepancy twice.

## Why build a separate tool

Identify the level in a hierarchy where changes of opposite signs become invisible in the totals.

Try that task with [fivetran/great_expectations](https://github.com/fivetran/great_expectations) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`aggregation reconciliation stars:>=1000`](https://github.com/search?type=repositories&q=aggregation+reconciliation+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`hierarchical reconciliation stars:1..999`](https://github.com/search?type=repositories&q=hierarchical+reconciliation+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`balances`** — path is a slash-separated list of nonempty group labels from broadest to finest, before and after are additive measures on each leaf row.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Expand each leaf into all prefixes including the root. Accumulate signed change and sum of absolute leaf changes. Half the difference between gross and absolute net identifies offset volume. Subtract direct child offsets to isolate cancellation introduced at that level.

## What to do with the result

Inspect group balances and cancellation sites. Start with the highest new offset, inspect the children, then repeat after correcting a group key.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`balances`** — `path` (string), `before` (number), `after` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`sites`** · 1 → 1 rows. `path`, `level`, `before`, `after`, `gains`, `losses`, `gross`, `childOffset`, `net`, `offset`, `newOffset`.

* **`groups`** · 5 → 6 rows. `path`, `level`, `before`, `after`, `gains`, `losses`, `gross`, `childOffset`, `net`, `offset`, `newOffset`.

* **`pairs`** · 1 → 1 rows. `at`, `level`, `lossRow`, `lossPath`, `gainRow`, `gainPath`, `amount`.

* **`unmatched`** · 0 → 0 rows. Empty in both examples.

* **`reconciliation`** · 3 → 3 rows. `row`, `path`, `change`, `paired`, `remainder`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Inputs must represent disjoint detail rows. Mixing exported subtotals with detail counts them twice. Offsets suggest where to investigate and do not prove a transfer.

## Acceptance cases

Opposite changes of 8 cancel 8 at the parent. Two positive changes cancel nothing. Nested offsets appear once as new volume.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Nested cancellation counted once
* Same direction has no cancellation
* Empty group
* Fractional gains never cancel each other
* A small genuine offset survives beside a large unchanged value
* Pair a narrow cancellation before sending the rest up
* Duplicate paths retain distinct fractional row identities
* Paired totals match every site and root remainder
* Each input line reconciles even if one gain matches two losses

## Pilot before broader release

Compare detection of hidden allocation errors with the current grand-total reconciliation.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
