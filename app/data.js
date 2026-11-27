/* RumahBudget — sample household data (single source of truth).
   The Santoso family, Jakarta, November 2026.
   All figures are a realistic sample in Indonesian rupiah (IDR).
   Every view on the site (dashboard, planner, transactions, goals,
   insights) is computed from this file, so the totals always agree. */
"use strict";

const BUDGET_DATA = {
  month: "November 2026",
  monthShort: "Nov 2026",
  household: "The Santoso Family",
  location: "Jakarta, Indonesia",
  currency: "IDR",
  openingBalance: 3250000, // cash in the household account on 1 Nov 2026

  incomeSources: [
    { id: "sal-budi", label: "Salary — Budi (Office Manager)", amount: 8500000 },
    { id: "sal-sari", label: "Salary — Sari (Teacher)", amount: 3000000 },
    { id: "shop", label: "Online shop sales", amount: 500000 }
  ],

  // Monthly plan. Planned total = Rp 12,000,000, exactly the monthly income.
  categories: [
    { id: "housing", name: "Housing", note: "Rent + building maintenance", planned: 2500000, color: "#2e7d6b" },
    { id: "food", name: "Food & Groceries", note: "Supermarket + wet market", planned: 2400000, color: "#c98a2b" },
    { id: "transport", name: "Transport", note: "Fuel, toll, bus, train, rides", planned: 1200000, color: "#3a6ea5" },
    { id: "utilities", name: "Utilities", note: "Electricity, water, internet, phone", planned: 900000, color: "#7a5ea3" },
    { id: "entertainment", name: "Entertainment", note: "Cinema, eating out, streaming", planned: 600000, color: "#c25b7a" },
    { id: "savings", name: "Savings", note: "Transfers to savings goals", planned: 2000000, color: "#2f9e44" },
    { id: "debt", name: "Debt Repayment", note: "Motorcycle loan, 24 installments", planned: 800000, color: "#8d6e63" },
    { id: "health", name: "Health & Insurance", note: "BPJS, pharmacy, dentist", planned: 700000, color: "#4d9de0" },
    { id: "education", name: "Education", note: "School fees, books, stationery", planned: 500000, color: "#e07b39" },
    { id: "misc", name: "Miscellaneous", note: "Household, laundry, gifts", planned: 400000, color: "#6c757d" }
  ],

  goals: [
    {
      id: "emergency",
      name: "Emergency Fund",
      detail: "Six months of essential spending, kept in a separate savings account.",
      target: 15000000,
      saved: 9600000,
      monthly: 1200000,
      started: "Mar 2026"
    },
    {
      id: "holiday",
      name: "Family Holiday — Bali",
      detail: "Flights, hotel and spending money for a 5-day trip in June 2027.",
      target: 8000000,
      saved: 3400000,
      monthly: 800000,
      started: "Jul 2026"
    },
    {
      id: "motorcycle",
      name: "Motorcycle Down Payment",
      detail: "Down payment on a new family motorcycle. Paused while the emergency fund is rebuilt.",
      target: 5000000,
      saved: 1250000,
      monthly: 0,
      started: "Jan 2026"
    }
  ],

  loan: {
    name: "Motorcycle loan",
    installment: 800000,
    totalInstallments: 24,
    paidInstallments: 10, // Feb 2026 – Nov 2026
    startMonth: "Feb 2026",
    note: "24 monthly installments of Rp 800,000. November 2026 is installment 10 of 24."
  }
};

/* Transactions, November 2026. type: "income" | "expense".
   Expense sums per category (must match the dashboard):
   housing 2,500,000 | food 2,150,000 | transport 1,050,000 |
   utilities 860,000 | entertainment 520,000 | savings 2,000,000 |
   debt 800,000 | health 640,000 | education 500,000 | misc 380,000.
   Total expenses Rp 11,400,000; total income Rp 12,000,000. */
BUDGET_DATA.transactions = [
  // --- Income ---
  { date: "2026-11-01", desc: "Salary — Budi", category: "income", type: "income", amount: 8500000 },
  { date: "2026-11-01", desc: "Salary — Sari", category: "income", type: "income", amount: 3000000 },
  { date: "2026-11-10", desc: "Online shop sales", category: "income", type: "income", amount: 300000 },
  { date: "2026-11-20", desc: "Online shop sales", category: "income", type: "income", amount: 200000 },

  // --- Housing (2,500,000) ---
  { date: "2026-11-01", desc: "Monthly rent", category: "housing", type: "expense", amount: 2400000 },
  { date: "2026-11-10", desc: "Building maintenance fee", category: "housing", type: "expense", amount: 100000 },

  // --- Food & Groceries (2,150,000) ---
  { date: "2026-11-02", desc: "Super Indo supermarket", category: "food", type: "expense", amount: 485000 },
  { date: "2026-11-05", desc: "Pasar Minggu wet market", category: "food", type: "expense", amount: 320000 },
  { date: "2026-11-09", desc: "Hypermart supermarket", category: "food", type: "expense", amount: 410000 },
  { date: "2026-11-14", desc: "Pasar Minggu wet market", category: "food", type: "expense", amount: 285000 },
  { date: "2026-11-18", desc: "Super Indo supermarket", category: "food", type: "expense", amount: 375000 },
  { date: "2026-11-23", desc: "Pasar Minggu wet market", category: "food", type: "expense", amount: 275000 },

  // --- Transport (1,050,000) ---
  { date: "2026-11-03", desc: "Fuel — Pertamina", category: "transport", type: "expense", amount: 250000 },
  { date: "2026-11-07", desc: "Toll — Jagorawi", category: "transport", type: "expense", amount: 120000 },
  { date: "2026-11-11", desc: "Gojek rides", category: "transport", type: "expense", amount: 180000 },
  { date: "2026-11-15", desc: "Fuel — Pertamina", category: "transport", type: "expense", amount: 250000 },
  { date: "2026-11-20", desc: "TransJakarta + KRL Commuter", category: "transport", type: "expense", amount: 95000 },
  { date: "2026-11-24", desc: "Fuel — Pertamina", category: "transport", type: "expense", amount: 155000 },

  // --- Utilities (860,000) ---
  { date: "2026-11-06", desc: "Electricity — PLN", category: "utilities", type: "expense", amount: 420000 },
  { date: "2026-11-08", desc: "Internet — IndiHome", category: "utilities", type: "expense", amount: 275000 },
  { date: "2026-11-12", desc: "Water — PAM Jaya", category: "utilities", type: "expense", amount: 95000 },
  { date: "2026-11-19", desc: "Mobile — Telkomsel", category: "utilities", type: "expense", amount: 70000 },

  // --- Entertainment (520,000) ---
  { date: "2026-11-04", desc: "Cinema — XXI", category: "entertainment", type: "expense", amount: 150000 },
  { date: "2026-11-13", desc: "Dinner out — family restaurant", category: "entertainment", type: "expense", amount: 210000 },
  { date: "2026-11-21", desc: "Streaming — Netflix", category: "entertainment", type: "expense", amount: 65000 },
  { date: "2026-11-25", desc: "Coffee and snacks — cafe", category: "entertainment", type: "expense", amount: 95000 },

  // --- Savings (2,000,000) ---
  { date: "2026-11-01", desc: "Transfer to emergency fund", category: "savings", type: "expense", amount: 1200000 },
  { date: "2026-11-15", desc: "Transfer to holiday fund", category: "savings", type: "expense", amount: 800000 },

  // --- Debt (800,000) ---
  { date: "2026-11-05", desc: "Motorcycle loan — installment 10 of 24", category: "debt", type: "expense", amount: 800000 },

  // --- Health & Insurance (640,000) ---
  { date: "2026-11-09", desc: "Pharmacy — medicine", category: "health", type: "expense", amount: 120000 },
  { date: "2026-11-16", desc: "BPJS Kesehatan premium", category: "health", type: "expense", amount: 150000 },
  { date: "2026-11-22", desc: "Dental checkup", category: "health", type: "expense", amount: 370000 },

  // --- Education (500,000) ---
  { date: "2026-11-03", desc: "School fees — child 1", category: "education", type: "expense", amount: 300000 },
  { date: "2026-11-17", desc: "Books and stationery", category: "education", type: "expense", amount: 200000 },

  // --- Miscellaneous (380,000) ---
  { date: "2026-11-06", desc: "Household supplies", category: "misc", type: "expense", amount: 140000 },
  { date: "2026-11-14", desc: "Laundry service", category: "misc", type: "expense", amount: 85000 },
  { date: "2026-11-23", desc: "Gift for family", category: "misc", type: "expense", amount: 155000 }
];
