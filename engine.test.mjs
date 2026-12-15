import test from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("nested cancellation counted once", () => {
  const x = structuredClone(example);
  assert.deepEqual(
    analyze(x).sites.map((r) => [r.path, r.newOffset]),
    [["East", 8]],
  );
});
test("same direction has no cancellation", () => {
  const x = structuredClone(example);
  x.balances[1].after = 20;
  assert.equal(analyze(x).sites.length, 0);
});
test("empty group", () => {
  const x = structuredClone(example);
  x.balances[0].path = "a//b";
  assert.throws(() => analyze(x), /path/);
});

test("Fractional gains never cancel each other", () => {
  const x = structuredClone(example);
  x.balances = [
    { path: "A/a", before: 0.1, after: 0.2 },
    { path: "A/b", before: 0.2, after: 0.3 },
  ];
  const y = analyze(x);
  assert.deepEqual(y.sites, []);
  assert.equal(y.groups[0].gains, 0.2);
  assert.equal(y.groups[0].losses, 0);
});

test("A small genuine offset survives beside a large unchanged value", () => {
  const x = structuredClone(example);
  x.balances = [
    { path: "A/a", before: 0, after: 1e-15 },
    { path: "A/b", before: 1e-15, after: 0 },
    { path: "B", before: 1e20, after: 1e20 },
  ];
  assert.deepEqual(
    analyze(x).sites.map((s) => [s.path, s.newOffset]),
    [["A", 1e-15]],
  );
});

test("pair a narrow cancellation before sending the rest up", () => {
  const x = structuredClone(example);
  x.balances[2].after = 3;
  const y = analyze(x);
  assert.equal(y.pairs[0].at, "East");
  assert.equal(y.pairs[0].amount, 8);
  assert.deepEqual(y.unmatched, [{ row: 3, path: "West", net: -2 }]);
});
test("duplicate paths retain distinct fractional row identities", () => {
  const y = analyze({
    balances: [
      { path: "a", before: 0.3, after: 0.1 },
      { path: "a", before: 0, after: 0.2 },
    ],
  });
  assert.deepEqual(
    y.pairs.map((r) => [r.at, r.lossRow, r.gainRow, r.amount]),
    [["a", 1, 2, 0.2]],
  );
  assert.deepEqual(y.unmatched, []);
});
test("paired totals match every site and root remainder", () => {
  for (let k = 1; k < 16; k++) {
    const balances = Array.from({ length: 10 }, (_, i) => ({
      path: (i % 2 ? "b" : "a") + "/" + (i % 3),
      before: (k + i) % 8,
      after: (i * k) % 9,
    }));
    const y = analyze({ balances });
    for (const g of y.groups)
      assert.equal(
        y.pairs.filter((p) => p.at === g.path && p.level === g.level).reduce((s, p) => s + p.amount, 0),
        g.newOffset,
      );
    assert.equal(
      y.unmatched.reduce((s, p) => s + p.net, 0),
      y.groups[0].net,
    );
  }
});

test("each input line reconciles even if one gain matches two losses", () => {
  const balances = [
    { path: "a", before: 0, after: 0.4 },
    { path: "b", before: 0.1, after: 0 },
    { path: "c", before: 0.2, after: 0 },
  ];
  assert.deepEqual(
    analyze({ balances }).reconciliation.map((r) => [r.change, r.paired, r.remainder]),
    [
      [0.4, 0.3, 0.1],
      [-0.1, -0.1, 0],
      [-0.2, -0.2, 0],
    ],
  );
});
