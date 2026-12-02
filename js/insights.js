// What the Progress and Timeline screens read from your sessions: the year
// calendar, weekly totals against your goal, consistency, your pace towards
// the summit, levels over time and milestones. Everything is worked out from
// the sessions themselves, so it is the same on every device.
import * as store from './store.js?v=5.0';
import { TRAINERS, byId } from './registry.js?v=5.0';
import { dayKey, addDays, parseDay, weekStartKey, fmtMinutes } from './util.js?v=5.0';

const ascending = () => [...store.allSessions()].reverse();
const minutes = (s) => (s.duration_sec || 0) / 60;
const numericLevel = (s) => (s.level == null || s.level === '' || Number.isNaN(Number(s.level)) ? null : Number(s.level));

// ---------- days ----------

// Minutes per day (all trainers), including a session in progress.
export const minutesByDay = () => store.minutesByDay();

// One day in detail: total and minutes per trainer, largest first.
export function dayDetail(day) {
  const by = {};
  for (const s of store.allSessions()) if (s.day === day) by[s.trainer] = (by[s.trainer] || 0) + minutes(s);
  const rows = Object.entries(by).map(([id, min]) => ({ trainer: byId(id), id, min })).sort((a, b) => b.min - a.min);
  return { day, min: rows.reduce((a, r) => a + r.min, 0), rows, goal: store.goalsFor(day).daily };
}

// 0 = nothing, 1–3 = part of the day's goal (under a third, two thirds, all), 4 = goal reached.
export function heatLevel(min, goal) {
  if (!(min > 0)) return 0;
  if (!(goal > 0)) return min >= 30 ? 4 : min >= 20 ? 3 : min >= 10 ? 2 : 1;
  const r = min / goal;
  return r >= 1 ? 4 : r >= 2 / 3 ? 3 : r >= 1 / 3 ? 2 : 1;
}

// Years that have training, oldest first, always including this year.
export function years() {
  const ys = new Set([new Date().getFullYear()]);
  for (const d of Object.keys(minutesByDay())) ys.add(Number(d.slice(0, 4)));
  return [...ys].sort((a, b) => a - b);
}

// A calendar of one year: 12 months, each a list of weeks (rows of 7 cells).
export function yearCalendar(year) {
  const mins = minutesByDay();
  const weekStart = store.getSettings().weekStart || 0;
  const today = dayKey();
  let total = 0;
  let days = 0;
  let goalDays = 0;
  const months = [];
  for (let m = 0; m < 12; m++) {
    const first = new Date(year, m, 1);
    const lastDate = new Date(year, m + 1, 0).getDate();
    const lead = (first.getDay() - weekStart + 7) % 7;
    const cells = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= lastDate; d++) {
      const key = dayKey(new Date(year, m, d));
      const min = mins[key] || 0;
      const goal = store.goalsFor(key).daily;
      const level = heatLevel(min, goal);
      if (min > 0) { total += min; days++; }
      if (level === 4) goalDays++;
      cells.push({ day: key, d, min, goal, level, future: key > today, today: key === today });
    }
    while (cells.length % 7) cells.push(null);
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    months.push({ m, name: first.toLocaleDateString(undefined, { month: 'short' }), weeks });
  }
  const dayNames = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(2024, 0, 7 + ((weekStart + i) % 7)); // 7 Jan 2024 was a Sunday
    return d.toLocaleDateString(undefined, { weekday: 'narrow' });
  });
  return { year, months, total, days, goalDays, dayNames };
}

// ---------- weeks ----------

// The last `n` weeks (oldest first), each with its total and the weekly goal of that time.
export function weeks(n = 12) {
  const weekStart = store.getSettings().weekStart || 0;
  const today = dayKey();
  const thisWeek = weekStartKey(today, weekStart);
  const mins = minutesByDay();
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const start = addDays(thisWeek, -7 * i);
    let min = 0;
    for (let d = 0; d < 7; d++) min += mins[addDays(start, d)] || 0;
    const end = addDays(start, 6);
    const goal = store.goalsFor(end < today ? end : today).weekly;
    out.push({ start, end, min, goal, met: goal > 0 && min >= goal, current: i === 0 });
  }
  return out;
}

// ---------- consistency ----------

export function consistency() {
  const mins = minutesByDay();
  const today = dayKey();
  let active30 = 0;
  for (let i = 0; i < 30; i++) if ((mins[addDays(today, -i)] || 0) > 0) active30++;
  // Weekly goal: the last 12 weeks since you started; this week counts once it's met.
  const first = Object.keys(mins).filter((d) => mins[d] > 0).sort()[0];
  const ws = weeks(12).filter((w) => first && w.end >= first);
  const counted = ws.filter((w) => !w.current || w.met);
  const activeDays = Object.values(mins).filter((m) => m > 0);
  const totalMin = activeDays.reduce((a, m) => a + m, 0);
  return {
    active30,
    weeksMet: counted.filter((w) => w.met).length,
    weeksCounted: counted.length,
    avgPerActiveDay: activeDays.length ? totalMin / activeDays.length : 0,
    activeDays: activeDays.length,
  };
}

// ---------- pace towards the summit ----------

// Your pace is the minutes of the last four weeks spread over every calendar day,
// rest days included (fewer weeks if you started recently, but never under a week,
// so one long first day doesn't promise the moon).
export function projection() {
  const s = store.getSettings();
  const total = store.totalSeconds() / 60;
  const summit = s.summitHours * 60;
  const mins = minutesByDay();
  const daysWithTraining = Object.keys(mins).filter((d) => mins[d] > 0).sort();
  const today = dayKey();
  const out = { total, summit, done: total >= summit, pace: 0, nextCamp: null, summitDate: null, goalPace: s.dailyGoalMin, goalSummitDate: null };
  const eta = (remainingMin, perDay) => (perDay > 0 ? addDays(today, Math.ceil(remainingMin / perDay)) : null);
  if (s.dailyGoalMin > 0 && !out.done) out.goalSummitDate = eta(summit - total, s.dailyGoalMin);
  if (!daysWithTraining.length) return out;
  const since = Math.round((parseDay(today) - parseDay(daysWithTraining[0])) / 86400000) + 1;
  const span = Math.min(28, Math.max(7, since));
  let recent = 0;
  let activeInWindow = 0;
  for (let i = 0; i < Math.min(28, since); i++) {
    const m = mins[addDays(today, -i)] || 0;
    recent += m;
    if (m > 0) activeInWindow++;
  }
  out.pace = recent / span;
  out.activeInWindow = activeInWindow;
  out.paceSpanDays = Math.min(28, since);
  const camp = s.camps.filter((c) => c > 0 && c < s.summitHours && c * 60 > total).sort((a, b) => a - b)[0];
  if (camp) out.nextCamp = { hours: camp, date: eta(camp * 60 - total, out.pace), remaining: camp * 60 - total };
  if (!out.done) out.summitDate = eta(summit - total, out.pace);
  return out;
}

// ---------- levels over time ----------

// For each day with a recorded level: the level you finished that day on.
export function levelSeries(trainerId) {
  const byDay = new Map();
  for (const s of ascending()) {
    if (s.trainer !== trainerId) continue;
    const lv = numericLevel(s);
    if (lv != null) byDay.set(s.day, lv);
  }
  return [...byDay].map(([day, level]) => ({ day, level }));
}

// ---------- time per trainer ----------

export function trainerShare({ fromDay } = {}) {
  const rows = TRAINERS.map((t) => ({ t, min: store.secondsTrained({ trainer: t.id, fromDay }) / 60 }));
  const total = rows.reduce((a, r) => a + r.min, 0);
  return { rows, total };
}

// ---------- milestones ----------

const STREAKS = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365, 500, 730, 1000];

// Milestones in the order they happened. Each: { day, at, kind, text, trainer? }
// kind: start | first | hours | week | streak | level
export function milestones() {
  const s = store.getSettings();
  const out = [];
  const hourMarks = [...new Set([1, ...s.camps.filter((c) => c > 0 && c < s.summitHours), s.summitHours])].sort((a, b) => a - b);
  let nextMark = 0;
  let total = 0;
  const seen = new Set();
  const best = {};
  const weekMin = {};
  const weekMet = new Set();
  let lastDay = null;
  let run = 0;
  let bestRun = 0;

  for (const x of ascending()) {
    const t = byId(x.trainer);
    const at = x.ended_at || x.started_at;
    const add = (kind, text, trainer) => out.push({ day: x.day, at, kind, text, trainer });

    if (!seen.size) add('start', `Your climb began${t ? ` with ${t.name}` : ''}`, x.trainer);
    else if (!seen.has(x.trainer) && t) add('first', `First ${t.name} session`, x.trainer);
    seen.add(x.trainer);

    // streak
    if (x.day !== lastDay) {
      run = lastDay && addDays(lastDay, 1) === x.day ? run + 1 : 1;
      lastDay = x.day;
      // each streak length is a milestone the first time you reach it
      if (STREAKS.includes(run) && run > bestRun) add('streak', `${run}-day streak`);
      bestRun = Math.max(bestRun, run);
    }

    // hours, camps, summit
    total += minutes(x);
    while (nextMark < hourMarks.length && total >= hourMarks[nextMark] * 60) {
      const h = hourMarks[nextMark++];
      add('hours', h === s.summitHours ? `Summit reached: ${h} hours of training` : h === 1 && !s.camps.includes(1) ? 'First hour of training' : `Camp reached: ${h} hours`);
    }

    // weekly goal
    const ws = weekStartKey(x.day, s.weekStart || 0);
    weekMin[ws] = (weekMin[ws] || 0) + minutes(x);
    const goal = store.goalsFor(x.day).weekly;
    if (!weekMet.has(ws) && goal > 0 && weekMin[ws] >= goal) { weekMet.add(ws); add('week', `Weekly goal reached · ${fmtMinutes(goal)}`); }

    // levels: camps on that trainer's climb; every new best on short climbs
    const lv = numericLevel(x);
    if (t && lv != null) {
      const prev = best[t.id];
      if (prev != null && lv > prev) {
        const c = t.climb;
        const crossed = [...c.camps, c.to].filter((v) => prev < v && v <= lv);
        if (crossed.length) {
          const v = Math.max(...crossed);
          add('level', v === c.to ? `${t.name}: top of the climb · ${t.levelLabel(v)}` : `${t.name}: camp ${t.levelLabel(v)}`, t.id);
        } else if (c.to - c.from <= 30) {
          add('level', `${t.name}: new best · ${t.levelLabel(lv)}`, t.id);
        }
      }
      if (prev == null || lv > prev) best[t.id] = lv;
    }
  }
  return out;
}
