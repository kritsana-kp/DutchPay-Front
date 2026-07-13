"use client";

import { useState, useEffect, useMemo } from "react";

interface Expense {
  id: string;
  title: string;
  amount: number;
  paidBy: string;
  splitAmong: string[];
  createdAt: string;
}

interface Settlement {
  from: string;
  to: string;
  amount: number;
}

interface PersonTransfer {
  name: string;
  amount: number;
}

interface PersonSummary {
  name: string;
  outgoing: PersonTransfer[];
  incoming: PersonTransfer[];
}

const AVATAR_COLORS = [
  "bg-pink-100 text-pink-600 border-pink-200",
  "bg-purple-100 text-purple-600 border-purple-200",
  "bg-emerald-100 text-emerald-600 border-emerald-200",
  "bg-amber-100 text-amber-600 border-amber-200",
  "bg-sky-100 text-sky-600 border-sky-200",
  "bg-rose-100 text-rose-600 border-rose-200",
  "bg-teal-100 text-teal-600 border-teal-200",
  "bg-indigo-100 text-indigo-600 border-indigo-200",
  "bg-orange-100 text-orange-600 border-orange-200",
  "bg-cyan-100 text-cyan-600 border-cyan-200",
];

const EMOJI_AVATARS = [
  "🐰",
  "🐱",
  "🐶",
  "🦊",
  "🐼",
  "🐨",
  "🐸",
  "🦋",
  "🐥",
  "🦄",
];

function calculateSettlements(expenses: Expense[]): Settlement[] {
  const pairBalances = new Map<
    string,
    { first: string; second: string; balance: number }
  >();

  for (const expense of expenses) {
    const amount = Math.round(expense.amount * 100);
    const baseShare = Math.floor(amount / expense.splitAmong.length);
    const remainder = amount % expense.splitAmong.length;

    expense.splitAmong.forEach((person, index) => {
      if (person === expense.paidBy) return;

      const share = baseShare + (index < remainder ? 1 : 0);
      const first = person < expense.paidBy ? person : expense.paidBy;
      const second = person < expense.paidBy ? expense.paidBy : person;
      const key = JSON.stringify([first, second]);
      const pair = pairBalances.get(key) ?? { first, second, balance: 0 };
      pair.balance += person === first ? share : -share;
      pairBalances.set(key, pair);
    });
  }

  return Array.from(pairBalances.values())
    .filter((pair) => pair.balance !== 0)
    .map((pair) => ({
      from: pair.balance > 0 ? pair.first : pair.second,
      to: pair.balance > 0 ? pair.second : pair.first,
      amount: Math.abs(pair.balance) / 100,
    }))
    .sort(
      (a, b) =>
        a.from.localeCompare(b.from, "th") || a.to.localeCompare(b.to, "th")
    );
}

function formatAmount(amount: number): string {
  return amount.toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getEmoji(index: number): string {
  return index < 0 ? "🙂" : EMOJI_AVATARS[index % EMOJI_AVATARS.length];
}

function getColor(index: number): string {
  return index < 0
    ? "bg-gray-100 text-gray-600 border-gray-200"
    : AVATAR_COLORS[index % AVATAR_COLORS.length];
}

function isExpense(value: unknown): value is Expense {
  if (!value || typeof value !== "object") return false;
  const expense = value as Expense;
  return (
    typeof expense.id === "string" &&
    typeof expense.title === "string" &&
    typeof expense.amount === "number" &&
    Number.isFinite(expense.amount) &&
    expense.amount > 0 &&
    typeof expense.paidBy === "string" &&
    Array.isArray(expense.splitAmong) &&
    expense.splitAmong.length > 0 &&
    expense.splitAmong.every((person) => typeof person === "string") &&
    typeof expense.createdAt === "string"
  );
}

export default function DutchPayPage() {
  const [friends, setFriends] = useState<string[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [newFriend, setNewFriend] = useState("");
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [splitAmong, setSplitAmong] = useState<string[]>([]);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const savedFriends = localStorage.getItem("dutchpay-friends");
      const savedExpenses = localStorage.getItem("dutchpay-expenses");
      if (savedFriends) {
        const parsedFriends: unknown = JSON.parse(savedFriends);
        if (
          Array.isArray(parsedFriends) &&
          parsedFriends.every((friend) => typeof friend === "string")
        ) {
          setFriends(parsedFriends);
        }
      }
      if (savedExpenses) {
        const parsedExpenses: unknown = JSON.parse(savedExpenses);
        if (Array.isArray(parsedExpenses)) {
          setExpenses(parsedExpenses.filter(isExpense));
        }
      }
    } catch {}
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem("dutchpay-friends", JSON.stringify(friends));
      } catch {}
    }
  }, [friends, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem("dutchpay-expenses", JSON.stringify(expenses));
      } catch {}
    }
  }, [expenses, isLoaded]);

  const settlements = useMemo(
    () => calculateSettlements(expenses),
    [expenses]
  );

  const personSummaries = useMemo(() => {
    const summaries = new Map<string, PersonSummary>();

    const getSummary = (name: string) => {
      const existing = summaries.get(name);
      if (existing) return existing;
      const summary = { name, outgoing: [], incoming: [] } as PersonSummary;
      summaries.set(name, summary);
      return summary;
    };

    friends.forEach(getSummary);

    settlements.forEach((settlement) => {
      getSummary(settlement.from).outgoing.push({
        name: settlement.to,
        amount: settlement.amount,
      });
      getSummary(settlement.to).incoming.push({
        name: settlement.from,
        amount: settlement.amount,
      });
    });

    return Array.from(summaries.values());
  }, [friends, settlements]);

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const addFriend = () => {
    const name = newFriend.trim();
    const alreadyExists = friends.some(
      (friend) => friend.toLocaleLowerCase("th") === name.toLocaleLowerCase("th")
    );
    if (name && !alreadyExists) {
      setFriends((prev) => [...prev, name]);
      setNewFriend("");
      setMessage(`เพิ่ม ${name} เข้ากลุ่มแล้ว 🌸`);
    } else if (alreadyExists) {
      setMessage("ชื่อนี้อยู่ในกลุ่มแล้วนะ");
    }
  };

  const removeFriend = (name: string) => {
    const isUsed = expenses.some(
      (expense) =>
        expense.paidBy === name || expense.splitAmong.includes(name)
    );
    if (isUsed) {
      setMessage(`ยังลบ ${name} ไม่ได้ เพราะมีชื่ออยู่ในประวัติค่าใช้จ่าย`);
      return;
    }
    setFriends((prev) => prev.filter((f) => f !== name));
    setSplitAmong((prev) => prev.filter((p) => p !== name));
    if (paidBy === name) setPaidBy("");
    setMessage(`นำ ${name} ออกจากกลุ่มแล้ว`);
  };

  const addExpense = () => {
    if (
      !expenseTitle.trim() ||
      !expenseAmount ||
      parseFloat(expenseAmount) <= 0 ||
      !paidBy ||
      splitAmong.length === 0
    )
      return;

    const amount = Number(expenseAmount);
    if (!Number.isFinite(amount)) return;

    const newExpense: Expense = {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      title: expenseTitle.trim(),
      amount: Math.round(amount * 100) / 100,
      paidBy,
      splitAmong: [...splitAmong],
      createdAt: new Date().toISOString(),
    };

    setExpenses((prev) => [...prev, newExpense]);
    setExpenseTitle("");
    setExpenseAmount("");
    setPaidBy("");
    setSplitAmong([]);
    setMessage("บันทึกค่าใช้จ่ายเรียบร้อยแล้ว ✨");
  };

  const removeExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setMessage("ลบรายการค่าใช้จ่ายแล้ว");
  };

  const clearAll = () => {
    setExpenses([]);
    setFriends([]);
    setSplitAmong([]);
    setPaidBy("");
    setExpenseTitle("");
    setExpenseAmount("");
    setNewFriend("");
    setShowConfirmClear(false);
    setMessage("ล้างข้อมูลแล้ว พร้อมเริ่มทริปใหม่ 🌈");
  };

  const toggleSplitPerson = (name: string) => {
    setSplitAmong((prev) =>
      prev.includes(name)
        ? prev.filter((n) => n !== name)
        : [...prev, name]
    );
  };

  const selectAllForSplit = () => {
    setSplitAmong(
      splitAmong.length === friends.length ? [] : [...friends]
    );
  };

  const getFriendIndex = (name: string) => friends.indexOf(name);

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-100 via-purple-50 to-indigo-100">
        <div className="text-5xl animate-bounce">🐰</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 via-purple-50 to-indigo-100 pb-12">
      <header className="text-center pt-8 pb-2 px-4">
        <div
          className="inline-block text-5xl mb-2"
          style={{ animation: "wiggle 2s ease-in-out infinite" }}
        >
          🐰
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 bg-clip-text text-transparent">
          Dutch Pay
        </h1>
        <p className="text-purple-400 mt-1 text-sm font-medium">
          ✨ หารค่าใช้จ่ายกับเพื่อนๆ อย่างแฟร์ ✨
        </p>
      </header>

      <main className="max-w-lg mx-auto px-4 space-y-5">
        {message && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/75 px-4 py-3 text-sm font-semibold text-purple-600 shadow-sm backdrop-blur-md"
          >
            <span>{message}</span>
            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="ปิดข้อความแจ้งเตือน"
              className="shrink-0 text-purple-300 transition-colors hover:text-purple-600"
            >
              ✕
            </button>
          </div>
        )}
        <section
          className="bg-white/70 backdrop-blur-md rounded-3xl p-5 shadow-lg shadow-pink-100/50 border border-pink-200/50"
          style={{ animation: "slideUp 0.3s ease-out" }}
        >
          <h2 className="text-lg font-bold text-pink-600 mb-3 flex items-center gap-2">
            <span className="text-xl">👥</span> เพิ่มเพื่อนเข้ากลุ่ม
          </h2>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              addFriend();
            }}
          >
            <input
              id="friend-name-input"
              type="text"
              value={newFriend}
              onChange={(e) => setNewFriend(e.target.value)}
              placeholder="ชื่อเพื่อน..."
              maxLength={40}
              className="flex-1 px-4 py-2.5 rounded-2xl border border-pink-200 bg-white/80 focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent text-sm placeholder:text-pink-300 transition-all"
            />
            <button
              id="add-friend-btn"
              type="submit"
              disabled={!newFriend.trim()}
              className="px-5 py-2.5 bg-gradient-to-r from-pink-400 to-pink-500 text-white rounded-2xl font-semibold text-sm hover:from-pink-500 hover:to-pink-600 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-pink-200/50 cursor-pointer"
            >
              + เพิ่ม
            </button>
          </form>
          {friends.length > 0 ? (
            <div className="flex flex-wrap gap-2 mt-3">
              {friends.map((friend, idx) => (
                <div
                  key={friend}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all hover:scale-105 ${getColor(idx)}`}
                  style={{ animation: "bounceIn 0.4s ease-out" }}
                >
                  <span>{getEmoji(idx)}</span>
                  <span>{friend}</span>
                  <button
                    type="button"
                    onClick={() => removeFriend(friend)}
                    aria-label={`ลบ ${friend} ออกจากกลุ่ม`}
                    className="ml-0.5 w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 p-4 border-2 border-dashed border-pink-200 rounded-2xl text-center text-sm text-pink-400">
              เพิ่มเพื่อนเพื่อเริ่มต้นใช้งาน 🌸
            </div>
          )}
        </section>

        <section
          className="bg-white/70 backdrop-blur-md rounded-3xl p-5 shadow-lg shadow-purple-100/50 border border-purple-200/50"
          style={{ animation: "slideUp 0.4s ease-out" }}
        >
          <h2 className="text-lg font-bold text-purple-600 mb-3 flex items-center gap-2">
            <span className="text-xl">📝</span> บันทึกค่าใช้จ่าย
          </h2>
          {friends.length === 0 ? (
            <div className="p-4 border-2 border-dashed border-purple-200 rounded-2xl text-center text-sm text-purple-400">
              กรุณาเพิ่มเพื่อนก่อนบันทึกค่าใช้จ่าย 💜
            </div>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                addExpense();
              }}
            >
              <div>
                <label
                  htmlFor="expense-title"
                  className="block text-xs font-semibold text-purple-500 mb-1 ml-1"
                >
                  ชื่อรายการ
                </label>
                <input
                  id="expense-title"
                  type="text"
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  placeholder="เช่น มื้อเที่ยง, ค่าแท็กซี่..."
                  maxLength={80}
                  className="w-full px-4 py-2.5 rounded-2xl border border-purple-200 bg-white/80 focus:outline-none focus:ring-2 focus:ring-purple-300 text-sm placeholder:text-purple-300 transition-all"
                />
              </div>
              <div>
                <label
                  htmlFor="expense-amount"
                  className="block text-xs font-semibold text-purple-500 mb-1 ml-1"
                >
                  จำนวนเงิน (฿)
                </label>
                <input
                  id="expense-amount"
                  type="number"
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  className="w-full px-4 py-2.5 rounded-2xl border border-purple-200 bg-white/80 focus:outline-none focus:ring-2 focus:ring-purple-300 text-sm placeholder:text-purple-300 transition-all"
                />
              </div>
              <div>
                <label
                  htmlFor="paid-by-select"
                  className="block text-xs font-semibold text-purple-500 mb-1 ml-1"
                >
                  คนจ่ายเงิน
                </label>
                <select
                  id="paid-by-select"
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-purple-200 bg-white/80 focus:outline-none focus:ring-2 focus:ring-purple-300 text-sm text-purple-700 transition-all appearance-none cursor-pointer"
                >
                  <option value="">เลือกคนจ่าย...</option>
                  {friends.map((friend) => (
                    <option key={friend} value={friend}>
                      {friend}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-purple-500 ml-1">
                    เลือกคนหาร
                  </label>
                  <button
                    type="button"
                    onClick={selectAllForSplit}
                    className="text-xs text-purple-400 hover:text-purple-600 font-medium transition-colors cursor-pointer"
                  >
                    {splitAmong.length === friends.length
                      ? "ยกเลิกทั้งหมด"
                      : "เลือกทุกคน"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {friends.map((friend, idx) => (
                    <button
                      type="button"
                      key={friend}
                      onClick={() => toggleSplitPerson(friend)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all active:scale-95 cursor-pointer ${
                        splitAmong.includes(friend)
                          ? "bg-purple-500 text-white border-purple-500 shadow-md shadow-purple-200/50"
                          : "bg-white/80 text-purple-400 border-purple-200 hover:border-purple-300"
                      }`}
                    >
                      <span>{getEmoji(idx)}</span>
                      <span>{friend}</span>
                      {splitAmong.includes(friend) && <span>✓</span>}
                    </button>
                  ))}
                </div>
              </div>
              <button
                id="save-expense-btn"
                type="submit"
                disabled={
                  !expenseTitle.trim() ||
                  !expenseAmount ||
                  parseFloat(expenseAmount || "0") <= 0 ||
                  !paidBy ||
                  splitAmong.length === 0
                }
                className="w-full py-3 bg-gradient-to-r from-purple-400 via-pink-400 to-rose-400 text-white rounded-2xl font-bold text-sm hover:from-purple-500 hover:via-pink-500 hover:to-rose-500 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-purple-200/50 cursor-pointer"
              >
                💾 บันทึกค่าใช้จ่าย
              </button>
            </form>
          )}
        </section>

        <section
          className="bg-white/70 backdrop-blur-md rounded-3xl p-5 shadow-lg shadow-indigo-100/50 border border-indigo-200/50"
          style={{ animation: "slideUp 0.5s ease-out" }}
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-indigo-600 flex items-center gap-2">
              <span className="text-xl">📋</span> ประวัติค่าใช้จ่าย
              {expenses.length > 0 && (
                <span className="bg-indigo-100 text-indigo-500 text-xs px-2 py-0.5 rounded-full font-semibold">
                  {expenses.length}
                </span>
              )}
            </h2>
            {expenses.length > 0 && (
              <button
                id="clear-all-btn"
                type="button"
                onClick={() => setShowConfirmClear(true)}
                className="text-xs text-red-400 hover:text-red-500 font-medium transition-colors px-3 py-1.5 rounded-full hover:bg-red-50 cursor-pointer"
              >
                🗑️ ล้างทั้งหมด
              </button>
            )}
          </div>

          {expenses.length > 0 && (
            <div className="mb-3 px-3 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl">
              <p className="text-xs text-indigo-500 font-semibold">
                💰 รวมทั้งหมด:{" "}
                <span className="text-indigo-700 text-sm">
                  ฿{formatAmount(totalExpenses)}
                </span>
              </p>
            </div>
          )}

          {expenses.length > 0 ? (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {[...expenses].reverse().map((expense) => (
                <div
                  key={expense.id}
                  className="p-3.5 bg-white/80 rounded-2xl border border-indigo-100 hover:shadow-md transition-all group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-gray-800 truncate">
                          {expense.title}
                        </span>
                        <span className="text-sm font-bold text-indigo-600 shrink-0">
                          ฿{formatAmount(expense.amount)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-500">
                        <span className="shrink-0">
                          {getEmoji(getFriendIndex(expense.paidBy))}
                        </span>
                        <span className="font-semibold text-pink-500">
                          {expense.paidBy}
                        </span>
                        <span>จ่าย →</span>
                        <span className="text-gray-400">
                          หาร {expense.splitAmong.length} คน (คนละ ฿
                          {formatAmount(
                            expense.amount / expense.splitAmong.length
                          )}
                          )
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {expense.splitAmong.map((person) => (
                          <span
                            key={person}
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full text-[11px] font-medium"
                          >
                            {getEmoji(getFriendIndex(person))} {person}
                          </span>
                        ))}
                      </div>
                      <p className="mt-1.5 text-[10px] text-gray-400">
                        🕐 {formatDate(expense.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeExpense(expense.id)}
                      aria-label={`ลบรายการ ${expense.title}`}
                      className="ml-2 p-1.5 text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-xl transition-all md:opacity-0 md:group-hover:opacity-100 shrink-0 cursor-pointer"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 border-2 border-dashed border-indigo-200 rounded-2xl text-center text-sm text-indigo-400">
              ยังไม่มีรายการค่าใช้จ่าย 🌈
            </div>
          )}
        </section>

        <section
          className="bg-white/70 backdrop-blur-md rounded-3xl p-5 shadow-lg shadow-emerald-100/50 border border-emerald-200/50"
          style={{ animation: "slideUp 0.6s ease-out" }}
        >
          <h2 className="text-lg font-bold text-emerald-600 mb-3 flex items-center gap-2">
            <span className="text-xl">💸</span> สรุปยอดหักลบกลบหนี้
          </h2>
          {expenses.length > 0 && (
            <p className="mb-3 text-xs leading-relaxed text-emerald-500">
              แสดงแยกตามแต่ละคน และหักลบเฉพาะยอดที่ติดกันโดยตรง
            </p>
          )}
          {expenses.length === 0 ? (
            <div className="p-4 border-2 border-dashed border-emerald-200 rounded-2xl text-center text-sm text-emerald-400">
              เพิ่มค่าใช้จ่ายเพื่อดูสรุป 🌟
            </div>
          ) : (
            <div className="space-y-3">
              {personSummaries.map((person, index) => {
                const isClear =
                  person.outgoing.length === 0 && person.incoming.length === 0;

                return (
                  <article
                    key={person.name}
                    className="rounded-3xl border border-emerald-100 bg-white/85 p-4 shadow-sm transition-all hover:shadow-md"
                    style={{ animation: `slideUp ${0.25 + index * 0.05}s ease-out` }}
                  >
                    <div className="mb-3 flex items-center gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border text-xl ${getColor(
                          getFriendIndex(person.name)
                        )}`}
                      >
                        {getEmoji(getFriendIndex(person.name))}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-gray-800">
                          {person.name}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          สรุปยอดของฉัน
                        </p>
                      </div>
                    </div>

                    {isClear ? (
                      <div className="rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 px-4 py-3 text-center">
                        <p className="text-sm font-bold text-emerald-600">
                          ✓ เคลียร์ยอดเรียบร้อยแล้ว
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <section className="rounded-2xl border border-rose-100 bg-rose-50/70 p-3">
                          <h3 className="mb-2 text-xs font-bold text-rose-500">
                            ต้องโอนเงินให้:
                          </h3>
                          {person.outgoing.length > 0 ? (
                            <ul className="space-y-2">
                              {person.outgoing.map((transfer) => (
                                <li
                                  key={transfer.name}
                                  className="flex items-center gap-2 rounded-xl bg-white/80 px-2.5 py-2"
                                >
                                  <span className="text-base">
                                    {getEmoji(getFriendIndex(transfer.name))}
                                  </span>
                                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-gray-700">
                                    {transfer.name}
                                  </span>
                                  <span className="shrink-0 text-xs font-extrabold text-rose-500">
                                    ฿{formatAmount(transfer.amount)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-rose-300">ไม่มีรายการ</p>
                          )}
                        </section>

                        <section className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3">
                          <h3 className="mb-2 text-xs font-bold text-emerald-600">
                            จะได้รับเงินจาก:
                          </h3>
                          {person.incoming.length > 0 ? (
                            <ul className="space-y-2">
                              {person.incoming.map((transfer) => (
                                <li
                                  key={transfer.name}
                                  className="flex items-center gap-2 rounded-xl bg-white/80 px-2.5 py-2"
                                >
                                  <span className="text-base">
                                    {getEmoji(getFriendIndex(transfer.name))}
                                  </span>
                                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-gray-700">
                                    {transfer.name}
                                  </span>
                                  <span className="shrink-0 text-xs font-extrabold text-emerald-600">
                                    ฿{formatAmount(transfer.amount)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-emerald-300">ไม่มีรายการ</p>
                          )}
                        </section>
                      </div>
                    )}
                  </article>
                );
              })}

              <div className="px-3 py-2 bg-emerald-50 rounded-2xl text-center">
                <p className="text-xs text-emerald-500 font-medium">
                  ✨ ทั้งหมด {personSummaries.length} คน · {settlements.length} รายการโอน
                </p>
              </div>
            </div>
          )}
        </section>
      </main>

      {showConfirmClear && (
        <div
          role="presentation"
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          style={{ animation: "fadeIn 0.2s ease-out" }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-dialog-title"
            className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl"
            style={{ animation: "bounceIn 0.3s ease-out" }}
          >
            <div className="text-center">
              <div className="text-4xl mb-3">⚠️</div>
              <h3 id="clear-dialog-title" className="text-lg font-bold text-gray-800 mb-1">
                ล้างข้อมูลทั้งหมด?
              </h3>
              <p className="text-sm text-gray-500 mb-5">
                รายชื่อเพื่อนและประวัติค่าใช้จ่ายทั้งหมดจะถูกลบ
                ไม่สามารถกู้คืนได้
              </p>
              <div className="flex gap-2">
                <button
                  id="cancel-clear-btn"
                  type="button"
                  onClick={() => setShowConfirmClear(false)}
                  className="flex-1 py-2.5 bg-gray-100 text-gray-600 rounded-2xl font-semibold text-sm hover:bg-gray-200 transition-all cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  id="confirm-clear-btn"
                  type="button"
                  onClick={clearAll}
                  className="flex-1 py-2.5 bg-gradient-to-r from-red-400 to-red-500 text-white rounded-2xl font-semibold text-sm hover:from-red-500 hover:to-red-600 active:scale-95 transition-all shadow-md shadow-red-200/50 cursor-pointer"
                >
                  🗑️ ล้างทั้งหมด
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="text-center py-6 text-xs text-purple-300 font-medium">
        Made with 💜 Dutch Pay 🐰
      </footer>
    </div>
  );
}
