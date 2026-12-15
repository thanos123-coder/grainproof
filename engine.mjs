function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
export const example = {
  balances: [
    { path: "East/North", before: 12, after: 20 },
    { path: "East/South", before: 18, after: 10 },
    { path: "West", before: 5, after: 5 },
  ],
};
// Work in integer units of the finest input decimal. Only round when returning table values.
function decimalScale(values) {
  function parts(value) {
    const [digits, power = "0"] = String(value).split("e");
    const fraction = digits.split(".")[1] || "";
    return [digits.replace(".", ""), Number(power) - fraction.length];
  }
  let scale = 0;
  for (const v of values) scale = Math.max(scale, -parts(v)[1]);
  return {
    units(value) {
      const [digits, power] = parts(value);
      return BigInt(digits) * 10n ** BigInt(power + scale);
    },
    number(value) {
      const result = Number(String(value) + "e-" + scale);
      check(Number.isFinite(result), "Result too large. Rescale the input units.");
      return result;
    },
  };
}
export function analyze({ balances }) {
  const { units, number } = decimalScale(balances.flatMap((r) => [r.before, r.after]));
  let map = new Map(),
    line = 0;
  const pairs = [],
    unmatched = [];
  for (let { path, before, after } of balances) {
    const start = units(before),
      end = units(after);
    let p = path.split("/");
    check(p.length <= 30 && p.every((x) => x.trim()), "Expected 1 to 30 nonempty path segments");
    for (let i = 0; i <= p.length; i++) {
      let key = p.slice(0, i).join("/");
      if (!map.has(key))
        map.set(key, {
          path: key,
          level: i,
          before: 0n,
          after: 0n,
          gains: 0n,
          losses: 0n,
          childOffset: 0n,
          increases: [],
          decreases: [],
        });
      let r = map.get(key);
      r.before += start;
      r.after += end;
      if (i === p.length && end !== start) {
        const gain = end > start;
        r[gain ? "increases" : "decreases"].push({
          row: line + 1,
          path,
          left: gain ? end - start : start - end,
        });
      }
      if (end > start) r.gains += end - start;
      else r.losses += start - end;
    }
    line++;
  }
  const matched = balances.map(() => 0n);
  const groups = [...map.values()]
    .sort((a, b) => b.level - a.level)
    .map((r) => {
      // Consume changes inside this subtree before forwarding any remainder.
      const parent = r.level ? map.get(r.path.split("/").slice(0, -1).join("/")) : null;
      while (r.increases.length && r.decreases.length) {
        const gain = r.increases.at(-1),
          loss = r.decreases.at(-1);
        const part = gain.left < loss.left ? gain.left : loss.left;
        pairs.push({
          at: r.level ? r.path : "(total)",
          level: r.level,
          lossRow: loss.row,
          lossPath: loss.path,
          gainRow: gain.row,
          gainPath: gain.path,
          amount: number(part),
        });
        matched[gain.row - 1] += part;
        matched[loss.row - 1] += part;
        gain.left -= part;
        loss.left -= part;
        if (!gain.left) r.increases.pop();
        if (!loss.left) r.decreases.pop();
      }
      for (const kind of ["increases", "decreases"]) {
        for (const entry of r[kind]) {
          if (parent) parent[kind].push(entry);
          else
            unmatched.push({
              row: entry.row,
              path: entry.path,
              net: number(kind === "increases" ? entry.left : -entry.left),
            });
        }
        r[kind].length = 0;
      }
      const offset = r.gains < r.losses ? r.gains : r.losses;
      if (r.level) map.get(r.path.split("/").slice(0, -1).join("/")).childOffset += offset;
      return {
        path: r.level ? r.path : "(total)",
        level: r.level,
        before: number(r.before),
        after: number(r.after),
        gains: number(r.gains),
        losses: number(r.losses),
        gross: number(r.gains + r.losses),
        childOffset: number(r.childOffset),
        net: number(r.gains - r.losses),
        offset: number(offset),
        newOffset: number(offset - r.childOffset),
      };
    });
  return {
    sites: groups.filter((r) => r.newOffset > 0).sort((a, b) => b.newOffset - a.newOffset),
    groups: groups.reverse(),
    pairs,
    unmatched,
    reconciliation: balances.map(({ path, before, after }, i) => {
      const change = units(after) - units(before),
        paired = change < 0n ? -matched[i] : matched[i];
      return {
        row: i + 1,
        path,
        change: number(change),
        paired: number(paired),
        remainder: number(change - paired),
      };
    }),
  };
}
