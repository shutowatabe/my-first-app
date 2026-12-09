// ===== 設定 =====
// ブラウザにデータを保存するときの名前
const STORAGE_KEY = "kakeibo-entries";

// 収入・支出ごとのカテゴリ
const CATEGORIES = {
  expense: ["食費", "日用品", "交通費", "住居費", "光熱費", "通信費", "娯楽", "医療", "その他"],
  income: ["給料", "副収入", "お小遣い", "その他"],
};

// ===== 画面の部品を取得 =====
const form = document.getElementById("entry-form");
const dateInput = document.getElementById("date");
const categorySelect = document.getElementById("category");
const amountInput = document.getElementById("amount");
const memoInput = document.getElementById("memo");
const list = document.getElementById("entry-list");
const emptyMessage = document.getElementById("empty-message");
const monthLabel = document.getElementById("current-month");

// ===== 状態 =====
let entries = loadEntries(); // すべての記録
let viewDate = new Date();   // 表示中の月

// ===== 保存と読み込み（localStorage を使用） =====
function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

// ===== 補助関数 =====
// 数値を「¥1,234」の形にする（マイナスは「-¥1,234」）
function formatYen(value) {
  const sign = value < 0 ? "-" : "";
  return sign + "¥" + Math.abs(value).toLocaleString("ja-JP");
}

// Date を「2026-12」の形にする
function toMonthKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

// 今日の日付を「2026-12-09」の形にする
function todayString() {
  const d = new Date();
  return `${toMonthKey(d)}-${String(d.getDate()).padStart(2, "0")}`;
}

// 選ばれている種類（expense / income）を返す
function selectedType() {
  return form.querySelector('input[name="type"]:checked').value;
}

// カテゴリの選択肢を、種類に合わせて入れ替える
function updateCategoryOptions() {
  categorySelect.innerHTML = "";
  for (const name of CATEGORIES[selectedType()]) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    categorySelect.appendChild(option);
  }
}

// ===== 画面の描画 =====
function render() {
  const monthKey = toMonthKey(viewDate);
  monthLabel.textContent = `${viewDate.getFullYear()}年${viewDate.getMonth() + 1}月`;

  // 表示中の月の記録だけを取り出し、日付の新しい順に並べる
  const monthEntries = entries
    .filter((e) => e.date.startsWith(monthKey))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  // 合計を計算
  let income = 0;
  let expense = 0;
  for (const e of monthEntries) {
    if (e.type === "income") income += e.amount;
    else expense += e.amount;
  }
  document.getElementById("total-income").textContent = formatYen(income);
  document.getElementById("total-expense").textContent = formatYen(expense);
  document.getElementById("total-balance").textContent = formatYen(income - expense);

  // 一覧を作り直す
  list.innerHTML = "";
  emptyMessage.hidden = monthEntries.length > 0;

  for (const e of monthEntries) {
    const li = document.createElement("li");

    const info = document.createElement("div");
    info.className = "entry-info";
    const title = document.createElement("div");
    title.textContent = e.memo ? `${e.category}：${e.memo}` : e.category;
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = e.date;
    info.append(title, meta);

    const amount = document.createElement("div");
    amount.className = `entry-amount ${e.type}`;
    amount.textContent = (e.type === "income" ? "+" : "-") + formatYen(e.amount);

    const del = document.createElement("button");
    del.className = "delete-btn";
    del.type = "button";
    del.textContent = "✕";
    del.setAttribute("aria-label", "削除");
    del.addEventListener("click", () => deleteEntry(e.id));

    li.append(info, amount, del);
    list.appendChild(li);
  }
}

// ===== 操作 =====
function deleteEntry(id) {
  if (!confirm("この記録を削除しますか？")) return;
  entries = entries.filter((e) => e.id !== id);
  saveEntries();
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault(); // ページの再読み込みを止める

  const amount = Number(amountInput.value);
  if (!Number.isInteger(amount) || amount <= 0) {
    alert("金額は1以上の整数で入力してください。");
    return;
  }

  entries.push({
    id: Date.now(),
    type: selectedType(),
    date: dateInput.value,
    category: categorySelect.value,
    amount: amount,
    memo: memoInput.value.trim(),
  });
  saveEntries();

  // 追加した日付の月を表示する
  const [y, m] = dateInput.value.split("-").map(Number);
  viewDate = new Date(y, m - 1, 1);

  amountInput.value = "";
  memoInput.value = "";
  render();
});

// 収入／支出を切り替えたらカテゴリも切り替える
form.querySelectorAll('input[name="type"]').forEach((radio) => {
  radio.addEventListener("change", updateCategoryOptions);
});

document.getElementById("prev-month").addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
  render();
});

document.getElementById("next-month").addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
  render();
});

// ===== 起動時の処理 =====
dateInput.value = todayString();
updateCategoryOptions();
render();
