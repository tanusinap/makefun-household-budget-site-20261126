/* RumahBudget — all rendering and interaction.
   State lives in memory and is saved to localStorage on every change,
   so edits survive a reload; "Reset to sample data" restores data.js.
   Every total on every view is recomputed from the same state. */
"use strict";

/* ---------- state ---------- */
const LS_KEY = "rumahbudget-v1";
let state = null;

function freshState() {
  return JSON.parse(JSON.stringify({
    incomeSources: BUDGET_DATA.incomeSources,
    categories: BUDGET_DATA.categories,
    goals: BUDGET_DATA.goals,
    transactions: BUDGET_DATA.transactions.map((t, i) => ({ id: i + 1, ...t })),
    openingBalance: BUDGET_DATA.openingBalance,
    nextId: BUDGET_DATA.transactions.length + 1
  }));
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.transactions) && Array.isArray(s.categories)) return s;
    }
  } catch (e) { /* fresh state on any storage problem */ }
  return freshState();
}
function saveState() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

/* ---------- formatting ---------- */
const fmtRp = (n) => "Rp " + Math.round(n).toLocaleString("en-US");
const fmtSigned = (n) => (n < 0 ? "-Rp " : "+Rp ") + Math.abs(Math.round(n)).toLocaleString("en-US");
const fmtPct = (n) => (Math.round(n * 10) / 10).toString().replace(".", ",") + "%";
const fmtDate = (iso) => {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

/* ---------- derived totals (single source of truth) ---------- */
function totals() {
  const income = state.transactions.filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const expenses = state.transactions.filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const planned = state.categories.reduce((s, c) => s + c.planned, 0);
  const saved = state.transactions.filter((t) => t.category === "savings")
    .reduce((s, t) => s + t.amount, 0);
  const actualByCat = {};
  for (const c of state.categories) actualByCat[c.id] = 0;
  for (const t of state.transactions) {
    if (t.type === "expense" && actualByCat[t.category] !== undefined) actualByCat[t.category] += t.amount;
  }
  return {
    income, expenses, planned, saved,
    surplus: income - expenses,
    balance: state.openingBalance + income - expenses,
    actualByCat
  };
}
function catName(id) {
  if (id === "income") return "Income";
  const c = state.categories.find((x) => x.id === id);
  return c ? c.name : id;
}

/* ---------- tabs ---------- */
function showView(name) {
  document.querySelectorAll(".tab").forEach((b) => {
    const on = b.dataset.view === name;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
  });
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
  if (name === "dashboard") drawCharts();
}
document.querySelectorAll(".tab").forEach((b) =>
  b.addEventListener("click", () => showView(b.dataset.view)));
document.querySelectorAll("[data-goto]").forEach((a) =>
  a.addEventListener("click", (e) => { e.preventDefault(); showView(a.dataset.goto); }));

/* ---------- KPIs ---------- */
function renderKpis() {
  const t = totals();
  const rate = t.income > 0 ? (t.saved / t.income) * 100 : 0;
  const el = document.getElementById("kpis");
  el.innerHTML = [
    { label: "Monthly income", value: fmtRp(t.income), sub: state.incomeSources.length + " sources", cls: "" },
    { label: "Spent so far", value: fmtRp(t.expenses), sub: "of " + fmtRp(t.planned) + " planned", cls: "" },
    { label: "Saved this month", value: fmtRp(t.saved), sub: "Savings rate " + fmtPct(rate), cls: "good" },
    { label: "Surplus", value: fmtSigned(t.surplus), sub: "Balance now " + fmtRp(t.balance), cls: t.surplus >= 0 ? "good" : "bad" }
  ].map((k) => `<div class="kpi ${k.cls}"><div class="label">${k.label}</div><div class="value">${k.value}</div><div class="sub">${k.sub}</div></div>`).join("");
  document.getElementById("txCount").textContent = state.transactions.length;
}

/* ---------- dashboard ---------- */
function renderDashboard() {
  const t = totals();
  const health = document.getElementById("budgetHealth");
  const spentPct = t.planned > 0 ? (t.expenses / t.planned) * 100 : 0;
  const rate = t.income > 0 ? (t.saved / t.income) * 100 : 0;
  const top = state.categories
    .map((c) => ({ c, actual: t.actualByCat[c.id] }))
    .sort((a, b) => b.actual - a.actual)[0];
  health.innerHTML = [
    ["Spent of planned budget", fmtPct(spentPct) + " (" + fmtRp(t.expenses) + " of " + fmtRp(t.planned) + ")", spentPct <= 100 ? "ok" : "bad"],
    ["Biggest category", top.c.name + " — " + fmtRp(top.actual), ""],
    ["Savings rate", fmtPct(rate) + " of income", rate >= 15 ? "ok" : "bad"],
    ["Left unspent", fmtRp(t.surplus), t.surplus >= 0 ? "ok" : "bad"],
    ["Account balance", fmtRp(t.balance), ""]
  ].map(([k, v, cls]) => `<div class="health-row"><span>${k}</span><span class="${cls}">${v}</span></div>`).join("");

  const latest = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id))
    .slice(0, 5);
  document.getElementById("latestTx").innerHTML = latest.map((tx) =>
    `<li><span>${fmtDate(tx.date)} — ${esc(tx.desc)}</span><span class="amt ${tx.type === "income" ? "in" : "out"}">${tx.type === "income" ? "+" : "−"}${fmtRp(tx.amount)}</span></li>`
  ).join("");

  document.getElementById("goalsMini").innerHTML = state.goals.map((g) => {
    const pct = Math.min(100, (g.saved / g.target) * 100);
    return `<div style="margin-bottom:10px"><strong>${esc(g.name)}</strong> — ${fmtRp(g.saved)} of ${fmtRp(g.target)} (${fmtPct(pct)})<div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div></div>`;
  }).join("");
  document.getElementById("flowNote").textContent =
    "Income " + fmtRp(t.income) + " minus spending " + fmtRp(t.expenses) +
    " leaves a surplus of " + fmtRp(t.surplus) + " for November.";
}

/* ---------- canvas charts (no libraries) ---------- */
function drawCharts() {
  const t = totals();
  drawFlow(document.getElementById("chartFlow"), t);
  drawCats(document.getElementById("chartCats"), t);
}
function drawFlow(cv, t) {
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  const bars = [
    { label: "Income", value: t.income, color: "#2e7d6b" },
    { label: "Spending", value: t.expenses, color: "#c25b7a" },
    { label: "Savings", value: t.saved, color: "#2f9e44" },
    { label: "Surplus", value: Math.max(0, t.surplus), color: "#c98a2b" }
  ];
  const max = Math.max(...bars.map((b) => b.value), 1);
  const top = 24, bottom = 52, bw = 74, gap = (W - bars.length * bw) / (bars.length + 1);
  ctx.font = "13px -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  bars.forEach((b, i) => {
    const h = (H - top - bottom) * (b.value / max);
    const x = gap + i * (bw + gap), y = H - bottom - h;
    ctx.fillStyle = b.color;
    ctx.fillRect(x, y, bw, h);
    ctx.fillStyle = "#1e2a26";
    ctx.textAlign = "center";
    ctx.fillText("Rp " + (b.value / 1000000).toFixed(1).replace(".", ",") + " jt", x + bw / 2, y - 8);
    ctx.fillText(b.label, x + bw / 2, H - 30);
  });
  ctx.fillStyle = "#5c6b65";
  ctx.font = "12px -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Bar values in millions of rupiah (jt = juta).", 4, H - 8);
}
function drawCats(cv, t) {
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  const rows = state.categories
    .map((c) => ({ c, actual: t.actualByCat[c.id] }))
    .filter((r) => r.actual > 0)
    .sort((a, b) => b.actual - a.actual)
    .slice(0, 8);
  const max = Math.max(...rows.map((r) => r.actual), 1);
  const rowH = (H - 16) / rows.length;
  ctx.font = "12px -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  rows.forEach((r, i) => {
    const y = 8 + i * rowH;
    const bw = (W - 250) * (r.actual / max);
    ctx.fillStyle = "#1e2a26";
    ctx.textAlign = "left";
    ctx.fillText(r.c.name, 4, y + rowH / 2 + 4);
    ctx.fillStyle = r.c.color;
    ctx.fillRect(150, y + 5, Math.max(2, bw), rowH - 12);
    ctx.fillStyle = "#1e2a26";
    ctx.fillText("Rp " + (r.actual / 1000000).toFixed(2).replace(".", ",") + " jt", 156 + Math.max(2, bw), y + rowH / 2 + 4);
  });
}

/* ---------- budget planner ---------- */
function renderPlanner() {
  const t = totals();
  const body = document.getElementById("planBody");
  body.innerHTML = state.categories.map((c) => {
    const actual = t.actualByCat[c.id];
    const rem = c.planned - actual;
    const pct = c.planned > 0 ? Math.min(100, (actual / c.planned) * 100) : 0;
    const over = actual > c.planned;
    return `<tr>
      <td><strong>${esc(c.name)}</strong><br><span class="muted">${esc(c.note)}</span></td>
      <td class="num"><input type="number" class="planned-input" data-cat="${c.id}" value="${c.planned}" min="0" step="50000" aria-label="Planned amount for ${esc(c.name)}"></td>
      <td class="num">${fmtRp(actual)}</td>
      <td class="num" style="color:${rem < 0 ? "var(--red)" : "var(--green)"};font-weight:700">${fmtSigned(rem)}</td>
      <td><div class="progress"><div class="progress-fill ${over ? "over" : ""}" style="width:${pct}%"></div></div><span class="muted">${fmtPct(pct)}</span></td>
    </tr>`;
  }).join("");
  document.getElementById("planFoot").innerHTML =
    `<tr><td>Total</td><td class="num">${fmtRp(t.planned)}</td><td class="num">${fmtRp(t.expenses)}</td><td class="num">${fmtSigned(t.planned - t.expenses)}</td><td></td></tr>`;
  document.getElementById("planSummary").textContent =
    "Planned " + fmtRp(t.planned) + " against income " + fmtRp(t.income) +
    ". Spent " + fmtRp(t.expenses) + " so far, leaving " + fmtRp(t.surplus) + " unspent this month.";

  document.getElementById("incomeList").innerHTML = state.incomeSources.map((s) =>
    `<div class="income-row"><span><strong>${esc(s.label)}</strong></span><span><input type="number" class="income-input" data-src="${s.id}" value="${s.amount}" min="0" step="50000" aria-label="Amount for ${esc(s.label)}"></span></div>`
  ).join("");
  document.getElementById("incomeTotal").textContent = "Total monthly income: " + fmtRp(t.income);
}
document.getElementById("planBody").addEventListener("change", (e) => {
  const inp = e.target.closest(".planned-input");
  if (!inp) return;
  const cat = state.categories.find((c) => c.id === inp.dataset.cat);
  if (!cat) return;
  const v = Math.max(0, Math.round(Number(inp.value) || 0));
  cat.planned = v;
  saveState(); renderAll();
});
document.getElementById("incomeList").addEventListener("change", (e) => {
  const inp = e.target.closest(".income-input");
  if (!inp) return;
  const src = state.incomeSources.find((s) => s.id === inp.dataset.src);
  if (!src) return;
  src.amount = Math.max(0, Math.round(Number(inp.value) || 0));
  saveState(); renderAll();
});

/* ---------- transactions ---------- */
function sortedTx() {
  return [...state.transactions].sort((a, b) =>
    (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
}
function renderTransactions() {
  const catSel = document.getElementById("txFilter");
  const typeSel = document.getElementById("txType");
  const q = document.getElementById("txSearch").value.trim().toLowerCase();
  const catF = catSel.value, typeF = typeSel.value;
  let rows = sortedTx();
  if (catF === "income") rows = rows.filter((t) => t.type === "income");
  else if (catF) rows = rows.filter((t) => t.category === catF);
  if (typeF) rows = rows.filter((t) => t.type === typeF);
  if (q) rows = rows.filter((t) => (t.desc + " " + catName(t.category)).toLowerCase().includes(q));

  // running balance: walk oldest -> newest, then display newest first
  const asc = [...rows].sort((a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : a.id - b.id));
  const balById = {};
  let bal = state.openingBalance;
  for (const t of asc) {
    bal += t.type === "income" ? t.amount : -t.amount;
    balById[t.id] = bal;
  }
  const t = totals();
  document.getElementById("openingBal").textContent = fmtRp(state.openingBalance);
  document.getElementById("txBody").innerHTML = rows.map((tx) =>
    `<tr class="${tx.type === "income" ? "income-in" : "expense-out"}">
      <td>${fmtDate(tx.date)}</td><td>${esc(tx.desc)}</td><td>${catName(tx.category)}</td>
      <td class="num amount-in">${tx.type === "income" ? fmtRp(tx.amount) : "—"}</td>
      <td class="num amount-out">${tx.type === "expense" ? fmtRp(tx.amount) : "—"}</td>
      <td class="num">${fmtRp(balById[tx.id])}</td>
      <td class="num"><button class="btn small danger" data-del="${tx.id}" aria-label="Delete ${esc(tx.desc)}">Delete</button></td>
    </tr>`).join("");
  document.getElementById("txFoot").innerHTML =
    `<tr><td colspan="3">Totals (filtered view)</td><td class="num">${fmtRp(rows.filter((x) => x.type === "income").reduce((s, x) => s + x.amount, 0))}</td><td class="num">${fmtRp(rows.filter((x) => x.type === "expense").reduce((s, x) => s + x.amount, 0))}</td><td class="num">${fmtRp(t.balance)}</td><td></td></tr>`;
  document.getElementById("txSummary").textContent =
    rows.length + " transactions shown. Income " + fmtRp(t.income) + ", spending " +
    fmtRp(t.expenses) + ", balance " + fmtRp(t.balance) + ".";
}
document.getElementById("txFilter").addEventListener("change", renderTransactions);
document.getElementById("txType").addEventListener("change", renderTransactions);
document.getElementById("txSearch").addEventListener("input", renderTransactions);
document.getElementById("txBody").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del]");
  if (!btn) return;
  const id = Number(btn.dataset.del);
  const tx = state.transactions.find((x) => x.id === id);
  if (!tx) return;
  state.transactions = state.transactions.filter((x) => x.id !== id);
  saveState(); renderAll();
});
document.getElementById("addTxForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const date = document.getElementById("newDate").value;
  const desc = document.getElementById("newDesc").value.trim();
  const category = document.getElementById("newCategory").value;
  const type = document.getElementById("newType").value;
  const amount = Math.round(Number(document.getElementById("newAmount").value) || 0);
  if (!date || !desc || amount <= 0) return;
  state.transactions.push({ id: state.nextId++, date, desc, category: type === "income" ? "income" : category, type, amount });
  saveState(); renderAll();
  document.getElementById("newDesc").value = "";
  document.getElementById("newAmount").value = "";
  showView("transactions");
});
document.getElementById("resetData").addEventListener("click", () => {
  state = freshState();
  saveState(); renderAll();
  showView("dashboard");
});

/* ---------- savings goals ---------- */
function monthsToFinish(goal) {
  if (goal.monthly <= 0) return null;
  return Math.ceil((goal.target - goal.saved) / goal.monthly);
}
function finishDate(goal) {
  const m = monthsToFinish(goal);
  if (m === null) return "Paused — no monthly contribution set";
  if (m <= 0) return "Reached";
  const d = new Date(2026, 10 + m, 1); // November 2026 + m months
  return "On track for " + d.toLocaleDateString("en-GB", { month: "long", year: "numeric" }) + " (" + m + " more month" + (m === 1 ? "" : "s") + ")";
}
function renderGoals() {
  const t = totals();
  const savedTotal = state.goals.reduce((s, g) => s + g.saved, 0);
  document.getElementById("goalsTotal").textContent = fmtRp(savedTotal);
  document.getElementById("goalsMonthly").textContent = fmtRp(t.saved);
  document.getElementById("goalGrid").innerHTML = state.goals.map((g) => {
    const pct = Math.min(100, (g.saved / g.target) * 100);
    const paused = g.monthly <= 0;
    return `<div class="goal ${paused ? "paused" : ""}">
      <h3>${esc(g.name)} ${paused ? '<span class="tag paused">Paused</span>' : '<span class="tag">Active</span>'}</h3>
      <p class="meta">${esc(g.detail)}</p>
      <p><span class="big">${fmtRp(g.saved)}</span> <span class="muted">of ${fmtRp(g.target)}</span> · <span class="pct">${fmtPct(pct)}</span></p>
      <div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div>
      <p class="meta">Still to save: ${fmtRp(Math.max(0, g.target - g.saved))}<br>
      Monthly contribution: <span class="nowrap"><input type="number" class="goal-input" data-goal="${g.id}" value="${g.monthly}" min="0" step="50000" aria-label="Monthly contribution for ${esc(g.name)}"> / month</span><br>
      ${finishDate(g)} · Started ${esc(g.started)}</p>
      <div class="add-funds">
        <input type="number" class="fund-amount" data-goal="${g.id}" min="1000" step="1000" placeholder="Add funds (Rp)" aria-label="Extra amount for ${esc(g.name)}">
        <button class="btn small primary" data-fund="${g.id}">Add</button>
      </div>
    </div>`;
  }).join("");

  const loan = BUDGET_DATA.loan;
  const remaining = (loan.totalInstallments - loan.paidInstallments) * loan.installment;
  const loanPct = (loan.paidInstallments / loan.totalInstallments) * 100;
  document.getElementById("loanDetail").textContent =
    loan.name + " — " + fmtRp(loan.installment) + " a month, " + loan.paidInstallments +
    " of " + loan.totalInstallments + " installments paid (" + fmtPct(loanPct) + ").";
  document.getElementById("loanBar").style.width = loanPct + "%";
  document.getElementById("loanNote").textContent =
    "Remaining balance " + fmtRp(remaining) + " over " + (loan.totalInstallments - loan.paidInstallments) +
    " payments. " + loan.note + " Final payment January 2028; that " + fmtRp(loan.installment) +
    " a month then moves into the emergency fund.";
}
document.getElementById("goalGrid").addEventListener("change", (e) => {
  const inp = e.target.closest(".goal-input");
  if (!inp) return;
  const g = state.goals.find((x) => x.id === inp.dataset.goal);
  if (!g) return;
  g.monthly = Math.max(0, Math.round(Number(inp.value) || 0));
  saveState(); renderAll();
});
document.getElementById("goalGrid").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-fund]");
  if (!btn) return;
  const g = state.goals.find((x) => x.id === btn.dataset.fund);
  const inp = document.querySelector(`.fund-amount[data-goal="${btn.dataset.fund}"]`);
  const amt = Math.round(Number(inp.value) || 0);
  if (!g || amt <= 0) return;
  g.saved = Math.min(g.target, g.saved + amt);
  state.transactions.push({
    id: state.nextId++, date: "2026-11-26",
    desc: "Extra contribution — " + g.name, category: "savings", type: "expense", amount: amt
  });
  saveState(); renderAll();
});

/* ---------- insights ---------- */
function renderInsights() {
  const t = totals();
  const rate = t.income > 0 ? (t.saved / t.income) * 100 : 0;
  const top = state.categories
    .map((c) => ({ c, actual: t.actualByCat[c.id] }))
    .sort((a, b) => b.actual - a.actual)[0];
  const biggest = [...state.transactions].filter((x) => x.type === "expense")
    .sort((a, b) => b.amount - a.amount)[0];
  const food = t.actualByCat.food;
  const foodPerDay = food / 26;
  const savedTotal = state.goals.reduce((s, g) => s + g.saved, 0);
  const projected = savedTotal + t.saved; // one more month at this month's pace
  const market = state.transactions.filter((x) => x.desc.indexOf("Pasar Minggu") !== -1);
  const marketAvg = market.length ? market.reduce((s, x) => s + x.amount, 0) / market.length : 0;
  const loan = BUDGET_DATA.loan;
  const loanLeft = (loan.totalInstallments - loan.paidInstallments) * loan.installment;
  const goalById = {};
  state.goals.forEach((g) => { goalById[g.id] = g; });
  const cards = [
    { k: "Top spending category", v: top.c.name + " — " + fmtRp(top.actual), d: fmtPct((top.actual / t.expenses) * 100) + " of all spending. Housing is fixed, so the lever is food and transport." },
    { k: "Savings rate", v: fmtPct(rate), d: fmtRp(t.saved) + " of " + fmtRp(t.income) + " income goes to savings goals. The common 20% rule is within reach once the loan ends." },
    { k: "Under budget by", v: fmtRp(t.surplus), d: fmtPct((t.surplus / t.planned) * 100) + " of the plan unspent. Food came in " + fmtRp(state.categories.find((c) => c.id === "food").planned - food) + " under plan and transport " + fmtRp(state.categories.find((c) => c.id === "transport").planned - t.actualByCat.transport) + " under." },
    { k: "Biggest single expense", v: fmtRp(biggest.amount), d: esc(biggest.desc) + ", " + fmtDate(biggest.date) + ". Rent is " + fmtPct((biggest.amount / t.expenses) * 100) + " of the month's spending on its own." },
    { k: "Food spending per day", v: fmtRp(foodPerDay), d: fmtRp(food) + " over 26 days, mixing supermarket trips and the wet market. The market trips average " + fmtRp(marketAvg) + " each." },
    { k: "Total saved across goals", v: fmtRp(savedTotal), d: "Emergency " + fmtRp(goalById.emergency.saved) + ", holiday " + fmtRp(goalById.holiday.saved) + ", motorcycle " + fmtRp(goalById.motorcycle.saved) + ". Projected " + fmtRp(projected) + " by 31 December at this month's pace." },
    { k: "Debt left", v: fmtRp(loanLeft), d: (loan.totalInstallments - loan.paidInstallments) + " installments of " + fmtRp(loan.installment) + " remain on the motorcycle loan, final payment January 2028." },
    { k: "Balance trajectory", v: fmtRp(t.balance), d: "Started November at " + fmtRp(state.openingBalance) + ", ends the month at " + fmtRp(t.balance) + " — up " + fmtRp(t.balance - state.openingBalance) + " in one month." }
  ];
  document.getElementById("insightGrid").innerHTML = cards.map((c) =>
    `<div class="insight"><div class="k">${c.k}</div><div class="v">${c.v}</div><p class="d">${c.d}</p></div>`).join("");
}

/* ---------- init ---------- */
function renderAll() {
  renderKpis();
  renderDashboard();
  renderPlanner();
  renderTransactions();
  renderGoals();
  renderInsights();
}
(function init() {
  state = loadState();
  document.getElementById("householdName").textContent = BUDGET_DATA.household;
  document.getElementById("householdMonth").textContent = BUDGET_DATA.month;
  const catSel = document.getElementById("txFilter");
  state.categories.forEach((c) => {
    const o = document.createElement("option");
    o.value = c.id; o.textContent = c.name;
    catSel.appendChild(o);
  });
  const newCat = document.getElementById("newCategory");
  state.categories.forEach((c) => {
    const o = document.createElement("option");
    o.value = c.id; o.textContent = c.name;
    newCat.appendChild(o);
  });
  renderAll();
  drawCharts();
})();
