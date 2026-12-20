// Shared helpers for the viz pages: filters, paper panel, tooltip, colours, data table.
(function () {
  const D = window.DATA;
  const C = { blue: "#1f5fe0", red: "#e5302f", amber: "#c28e00", yellow: "#f2b705", grey: "#8a8b90", dark: "#3d3d3d", light: "#c7c8cc" };
  // Approach = how the paper defines populism (library tags; see the note "Conceptual approaches to populism").
  const APPROACH = { "ideational": C.blue, "communication-centred": C.amber, "political style": C.red, "discursive frame": C.dark, "none": C.light };
  const APPROACH_ORDER = Object.keys(APPROACH);
  const INSTRUMENT_ORDER = ["human coding", "dictionary", "machine learning / LLM", "word embeddings", "expert survey", "citizen survey", "other"];
  const INSTRUMENT = { "human coding": C.blue, "dictionary": C.amber, "machine learning / LLM": C.red, "word embeddings": C.red,
    "expert survey": C.dark, "citizen survey": C.grey, "other": C.light };
  const FORM = { content: C.blue, form: C.red };
  const PAGES = [
    ["wordcloud.html", "Dimensions cloud"], ["heatmap.html", "Approach × dimension"], ["network.html", "Dimension network"],
    ["timeline.html", "Methods timeline"], ["datasets.html", "Datasets flow"], ["tools.html", "Tools flow"], ["map.html", "Country map"]];

  const years = D.papers.map(p => p.year);
  const state = { approach: new Set(), instrument: new Set(), evidence: new Set(), y0: Math.min(...years), y1: Math.max(...years) };
  let onChange = () => {};
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function passes(p) {
    return (!state.approach.size || state.approach.has(p.approach)) &&
      (!state.instrument.size || state.instrument.has(p.instrument)) &&
      (!state.evidence.size || state.evidence.has(p.evidence)) && p.year >= state.y0 && p.year <= state.y1;
  }
  const filtered = () => D.papers.filter(passes);

  function chipGroup(label, key, values, colours) {
    const g = document.createElement("div"); g.className = "fgroup";
    g.innerHTML = `<span>${label}</span>`;
    values.forEach(v => {
      const b = document.createElement("button"); b.className = "chip"; b.dataset.key = key; b.dataset.v = v;
      b.innerHTML = (colours ? `<span class="dot" style="background:${colours[v]}"></span>` : "") + esc(v);
      b.onclick = () => { state[key].has(v) ? state[key].delete(v) : state[key].add(v); b.classList.toggle("on"); fire(); };
      g.appendChild(b);
    });
    return g;
  }

  function fire() {
    const n = filtered().length;
    document.querySelector(".filters .count").textContent = `${n} of ${D.papers.length} papers`;
    onChange();
  }

  function init(opts) {
    onChange = opts.onChange || onChange;
    document.title = opts.title + " · " + D.corpus;
    const here = location.pathname.split("/").pop();
    document.body.insertAdjacentHTML("afterbegin",
      `<header class="vz"><h1>${esc(opts.title)}</h1><span class="sub">${esc(opts.subtitle || "")}</span></header>
       <nav class="vz"><a href="index.html">All views</a>${PAGES.map(([f, t]) => `<a href="${f}" target="_blank" class="${f === here ? "on" : ""}">${t}</a>`).join("")}</nav>
       <div class="filters"></div><div id="tip"></div>`);
    const f = document.querySelector(".filters");
    f.appendChild(chipGroup("Approach", "approach", APPROACH_ORDER.filter(a => D.papers.some(p => p.approach === a)), APPROACH));
    const inst = INSTRUMENT_ORDER.filter(i => D.papers.some(p => p.instrument === i));
    f.appendChild(chipGroup("Instrument", "instrument", inst));
    f.appendChild(chipGroup("Evidence", "evidence", ["full_text", "abstract"]));
    const yg = document.createElement("div"); yg.className = "fgroup";
    const opt = sel => [...new Set(years)].sort().map(y => `<option ${y === sel ? "selected" : ""}>${y}</option>`).join("");
    yg.innerHTML = `<span>Years</span><select id="y0">${opt(state.y0)}</select>–<select id="y1">${opt(state.y1)}</select>`;
    f.appendChild(yg);
    yg.querySelector("#y0").onchange = e => { state.y0 = +e.target.value; fire(); };
    yg.querySelector("#y1").onchange = e => { state.y1 = +e.target.value; fire(); };
    const r = document.createElement("button"); r.className = "reset"; r.textContent = "Reset filters";
    r.onclick = () => { ["approach", "instrument", "evidence"].forEach(k => state[k].clear()); state.y0 = Math.min(...years); state.y1 = Math.max(...years);
      document.querySelectorAll(".chip.on").forEach(c => c.classList.remove("on"));
      yg.querySelector("#y0").value = state.y0; yg.querySelector("#y1").value = state.y1; fire(); };
    f.appendChild(r);
    const c = document.createElement("span"); c.className = "count"; f.appendChild(c);
    const panel = document.querySelector("aside.panel");
    if (panel && !panel.innerHTML.trim()) panel.innerHTML = `<h3>Papers</h3><p class="empty">${esc(opts.panelHint || "Click an element to list its papers here.")}</p>`;
    fire();
  }

  // items: [{paper, lines: [html strings]}]
  function showPapers(title, items, intro) {
    const panel = document.querySelector("aside.panel");
    items.sort((a, b) => a.paper.year - b.paper.year || a.paper.label.localeCompare(b.paper.label));
    panel.innerHTML = `<h3>${esc(title)}</h3>${intro ? `<div class="m" style="color:var(--ink-2);margin-bottom:6px">${intro}</div>` : ""}
      <div class="m" style="color:var(--muted)">${items.length} paper${items.length === 1 ? "" : "s"}</div>` +
      items.map(({ paper: p, lines }) => `<div class="pcard">
        <div class="t">${esc(p.label)}</div>
        <div class="m">${esc(p.title)}</div>
        <div><span class="tag" style="border-left:3px solid ${APPROACH[p.approach]}">${esc(p.approach)}</span><span class="tag">${esc(p.instrument)}</span>${p.evidence === "abstract" ? '<span class="tag abs">abstract only</span>' : ""}
        ${p.doi ? `<a href="https://doi.org/${esc(p.doi)}" target="_blank" style="font-size:11.5px">doi</a>` : ""}</div>
        ${lines && lines.length ? `<div class="x">${lines.map(l => `<div>${l}</div>`).join("")}</div>` : ""}
      </div>`).join("");
    panel.scrollTop = 0;
  }

  const tipEl = () => document.getElementById("tip");
  function tip(html, ev) { const t = tipEl(); t.innerHTML = html; t.style.opacity = 1;
    const x = Math.min(ev.clientX + 14, innerWidth - t.offsetWidth - 8), y = Math.min(ev.clientY + 14, innerHeight - t.offsetHeight - 8);
    t.style.left = x + "px"; t.style.top = y + "px"; }
  function hideTip() { tipEl().style.opacity = 0; }

  function table(container, cols, rows) {
    container.innerHTML = `<details class="tbl"><summary>Show the data as a table</summary><table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></details>`;
  }

  // norm -> readable name
  const nice = s => String(s).replace(/_/g, " ");

  window.VZ = { D, C, APPROACH, APPROACH_ORDER, INSTRUMENT, INSTRUMENT_ORDER, FORM, init, filtered, showPapers, tip, hideTip, table, esc, nice, state };
})();
