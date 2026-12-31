"use strict";
(function () {
  const $ = id => document.getElementById(id), MAX = 1000;
  let all = [];
  // read one balanced {...} group starting at i
  function group(s, i) {
    if (s[i] !== "{") return -1;
    for (let d = 0, k = i; k < s.length; k++) {
      if (s[k] === "\\") { k++; continue; }
      if (s[k] === "{") d++; else if (s[k] === "}" && --d === 0) return k + 1;
    }
    return -1;
  }
  // take \newcommand and similar lines out of the text
  function definitions(s) {
    const re = /\\(?:(?:re)?newcommand|providecommand|DeclareMathOperator)\*?|\\def(?=\s*\\)/g;
    const defs = new Map(); let rest = "", last = 0, m;
    while ((m = re.exec(s))) {
      let k = re.lastIndex;
      if (m[0] === "\\def") {
        // \def\name#1#2{...} with plain parameters only
        const d = /^\s*(\\[A-Za-z]+|\\.)((?:#\d)*)\s*(?=\{)/.exec(s.slice(k)), z = d ? group(s, k + d[0].length) : -1;
        if (z < 0) continue;
        defs.set(d[1], { tex: "\\def" + d[1] + d[2] + s.slice(k + d[0].length, z) });
        rest += s.slice(last, m.index); last = z; re.lastIndex = z;
        continue;
      }
      const name = /^\s*(?:\{\s*(\\[A-Za-z]+|\\.)\s*\}|(\\[A-Za-z]+|\\.))\s*((?:\[[^\]]*\]\s*)*)/.exec(s.slice(k));
      if (!name) continue;
      const e = group(s, k + name[0].length);
      if (e < 0) continue;
      let bodyTex = s.slice(k + name[0].length + 1, e - 1);
      const opts = name[3].match(/\[[^\]]*\]/g) || [], count = opts.length ? parseInt(opts[0].slice(1), 10) || 0 : 0;
      if (/DeclareMathOperator/.test(m[0])) bodyTex = "\\operatorname" + (m[0].endsWith("*") ? "*" : "") + "{" + bodyTex + "}";
      const params = Array.from({ length: Math.min(count, 9) }, (_, j) => "#" + (j + 1)).join("");
      const cmd = name[1] || name[2];
      defs.set(cmd, { tex: "\\def" + cmd + params + "{" + bodyTex + "}", first: opts.length > 1 ? opts[1].slice(1, -1) : undefined });
      rest += s.slice(last, m.index); last = e; re.lastIndex = e;
    }
    return [defs, rest + s.slice(last)];
  }
  // only the definitions that this equation uses, directly or through another one
  function needed(tex, defs) {
    const seen = new Set(), todo = [tex]; let r = "";
    while (todo.length) for (const c of todo.pop().match(/\\(?:[A-Za-z]+|.)/g) || [])
      if (defs.has(c) && !seen.has(c)) { seen.add(c); const t = defs.get(c).tex, cut = t.indexOf("{");
        r += t.slice(0, cut) + optional(t.slice(cut), defs); todo.push(t + (defs.get(c).first || ""));  }
    return r;
  }
  // write the optional first argument as a normal one: \cmd[a]{b} -> \cmd{a}{b}, \cmd{b} -> \cmd{default}{b}
  function optional(tex, defs) {
    let r = "";
    for (let i = 0; i < tex.length;) {
      if (tex[i] !== "\\") { r += tex[i++]; continue; }
      const c = /^\\(?:[A-Za-z]+|[\s\S]?)/.exec(tex.slice(i))[0], d = defs.get(c);
      r += c; i += c.length;
      if (!d || d.first === undefined) continue;
      let k = i, value = d.first;
      while (/\s/.test(tex[k] || "")) k++;
      if (tex[k] === "[") {
        let depth = 0, e = k + 1;
        for (; e < tex.length && (depth || tex[e] !== "]"); e++) {
          if (tex[e] === "\\") e++; else if (tex[e] === "{") depth++; else if (tex[e] === "}") depth--;
        }
        if (e < tex.length) { value = tex.slice(k + 1, e); i = e + 1; }
      }
      r += "{" + optional(value, defs) + "}";
    }
    return r;
  }
  // leave out code samples, where $ and \\[ are not maths
  function withoutCode(s) {
    return s.replace(/\\begin\{(verbatim|Verbatim|lstlisting|minted|comment)(\*?)\}[\s\S]*?\\end\{\1\2\}/g, " ")
      .replace(/\\(?:verb\*?|lstinline)([^\sA-Za-z0-9*{\[])[^\n]*?\1/g, " ");
  }
  function find(s) {
    const re = /\\begin\{((?:equation|align|alignat|gather|multline|eqnarray|flalign)\*?)\}[\s\S]*?\\end\{\1\}|\\begin\{(displaymath|math)\}([\s\S]*?)\\end\{\2\}|\$\$([\s\S]+?)\$\$|(?<!\\)\\\[([\s\S]+?)\\\]|(?<!\\)\\\(([\s\S]+?)\\\)|(?<!\\)\$((?:\\[\s\S]|[^$\\])+)\$/g;
    const r = []; let m;
    while ((m = re.exec(s))) r.push({ tex: m[3] || m[4] || m[5] || m[6] || m[7] || m[0], display: !(m[6] || m[7] || m[2] === "math") });
    return r;
  }
  function check() {
    const text = withoutCode($("src").value).replace(/(^|[^\\])%.*$/gm, "$1");
    const [defs, body] = definitions(text);
    let eqs = find(body);
    const plain = !eqs.length && body.trim();
    if (plain) eqs = [{ tex: body.trim(), display: true }];
    const out = $("out"); out.textContent = ""; all = [];
    const total = eqs.length; let bad = 0;
    eqs = eqs.slice(0, MAX);
    eqs.forEach((q, i) => {
      const li = document.createElement("li"), n = document.createElement("div");
      n.className = "n"; li.append(n);
      try {
        const full = needed(q.tex, defs) + optional(q.tex, defs);
        const ml = temml.renderToString(full, { displayMode: q.display, throwOnError: true, xml: true, trust: false, annotate: false });
        n.textContent = "Equation " + (i + 1) + ": converted";
        const v = document.createElement("div"); v.className = "m"; v.tabIndex = 0;
        v.setAttribute("role", "group"); v.setAttribute("aria-label", "Equation " + (i + 1));
        temml.render(full, v, { displayMode: q.display, throwOnError: true, trust: false });
        const d = document.createElement("details"), s = document.createElement("summary"), p = document.createElement("pre");
        s.textContent = "MathML for equation " + (i + 1); p.textContent = ml; d.append(s, p); li.append(v, d); all.push(ml);
      } catch (e) {
        bad++; li.className = "bad"; n.textContent = "Equation " + (i + 1) + ": not converted. " + String(e.message || e).split("\n")[0].replace(/ at (position \d+|end of input):.*$/, "").slice(0, 200);
        const p = document.createElement("pre"); p.textContent = q.tex.trim(); li.append(p);
      }
      out.append(li);
    });
    $("sum").textContent = !total ? "Paste some LaTeX first." :
      (eqs.length - bad) + " of " + eqs.length + (eqs.length === 1 ? " equation" : " equations") + " converted." +
      (total > MAX ? " Only the first " + MAX + " of " + total + " were checked." : "") + (plain ? " No $ or \\[ marks were found, so the whole text was read as one equation." : "");
  }
  $("go").onclick = check;
  $("copy").onclick = async () => {
    if (!all.length) check();
    if (!all.length) return;
    try { await navigator.clipboard.writeText(all.join("\n\n")); $("sum").textContent = "Copied the MathML of " + all.length + (all.length === 1 ? " equation." : " equations."); }
    catch (e) { $("sum").textContent = "Your browser did not allow copying. Open an equation below to copy its MathML."; }
  };
})();
