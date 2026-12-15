# Grainproof

Diagnose totals that match globally while individual groups disagree at several levels.

A data lead sees matching country totals but the north has 8 too many and the south 8 too few. The work is to find where errors cancel before signing off a transfer.

## Trace offsets to individual rows

Added constructive line pairing with exact decimal cancellation and a residual work list. At East the loss in row 2 cancels 8 of the gain in row 1. A further loss of 2 in West stays unmatched.

A row reconciliation now separates each signed change into its paired and residual amounts.

![Grainproof offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `pairs` in Results. Follow gainRow and lossRow back to the one-based input lines. Each amount is matched inside its narrowest common group. Open unmatched for the residual after all offsets.

Use reconciliation to verify that paired and remainder add back to each original change, including repeated paths.

Pairings illustrate a possible explanation. They cannot establish where money or records actually moved. A negative paired value indicates a loss. Pairings are illustrative and can change with input order.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**South changes reporting region** — Move South from East to Central. The opposing changes of 8 now cancel at the overall total instead of within East.

Choose **Compare examples** to load the second case and inspect `sites`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Read new offset to locate where gains and losses first cancel. Summing total offsets across parent and child groups counts the same discrepancy twice.

## Input reference

- **`balances`** · path is a slash-separated list of nonempty group labels from broadest to finest, before and after are additive measures on each leaf row.
  
  Headers — `path`, `before`, `after`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `sites` · 1 sample rows
- `groups` · 5 sample rows
- `pairs` · 1 sample rows
- `unmatched` · 0 sample rows
- `reconciliation` · 3 sample rows

First row of `pairs` from the included example

```json
{
  "at": "East",
  "level": 1,
  "lossRow": 2,
  "lossPath": "East/South",
  "gainRow": 1,
  "gainPath": "East/North",
  "amount": 8
}
```

Inspect group balances and cancellation sites. Start with the highest new offset, inspect the children, then repeat after correcting a group key.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv pairs
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace balances=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `grainproof --demo`. Remove it with `npm uninstall --global grainproof`.

## Method and limits

Expand each leaf into all prefixes including the root. Accumulate signed change and sum of absolute leaf changes. Half the difference between gross and absolute net identifies offset volume. Subtract direct child offsets to isolate cancellation introduced at that level.

Inputs must represent disjoint detail rows. Mixing exported subtotals with detail counts them twice. Offsets suggest where to investigate and do not prove a transfer.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
