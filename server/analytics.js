import { problems, topics } from './problemBank.js';

const statuses = ['todo', 'learning', 'revise', 'solved'];

function dateKey(date = new Date()) {
  return new Date(date).toISOString().slice(0, 10);
}

function shiftDate(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return dateKey(date);
}

function buildProgressList(userProgress) {
  return problems.map((problem) => ({
    ...problem,
    progress: {
      status: 'todo',
      confidence: 0,
      notes: '',
      favorite: false,
      attempts: 0,
      minutes: 0,
      updatedAt: null,
      solvedAt: null,
      ...(userProgress[problem.id] ?? {})
    }
  }));
}

function summarizeBy(items, key) {
  return items.reduce((acc, item) => {
    const bucket = item[key];
    acc[bucket] ??= { total: 0, solved: 0, learning: 0, revise: 0, todo: 0 };
    acc[bucket].total += 1;
    acc[bucket][item.progress.status] = (acc[bucket][item.progress.status] ?? 0) + 1;
    if (item.progress.status === 'solved') acc[bucket].solved += 1;
    return acc;
  }, {});
}

function calculateStreak(activity) {
  const activeDays = new Set(activity.map((event) => dateKey(event.at)));
  let cursor = new Date();
  let streak = 0;

  while (activeDays.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function buildHeatmap(activity) {
  const counts = new Map();
  for (const event of activity) {
    const key = dateKey(event.at);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from({ length: 126 }, (_, index) => {
    const date = shiftDate(125 - index);
    return { date, count: counts.get(date) ?? 0 };
  });
}

function buildBadges({ solvedCount, streak, topicStats, totalMinutes }) {
  const badges = [
    ['First Solve', solvedCount >= 1, 'Solve your first problem'],
    ['Warm Week', streak >= 7, 'Practice for 7 days in a row'],
    ['25 Club', solvedCount >= 25, 'Solve 25 problems'],
    ['100 Club', solvedCount >= 100, 'Solve 100 problems'],
    ['Deep Work', totalMinutes >= 600, 'Log 10 hours of focused practice'],
    ['Topic Sweeper', Object.values(topicStats).some((topic) => topic.solved >= 20), 'Solve 20 in one topic']
  ];

  return badges.map(([name, unlocked, description]) => ({ name, unlocked, description }));
}

function buildRecommendations(items, preferences) {
  const focus = new Set(preferences.focusTopics ?? []);
  const score = (item) => {
    let value = 0;
    if (item.progress.status === 'revise') value += 60;
    if (item.progress.status === 'learning') value += 40;
    if (item.progress.status === 'todo') value += 25;
    if (item.progress.favorite) value += 20;
    if (focus.has(item.topicId)) value += 18;
    if (item.difficulty === 'Easy') value += 6;
    if (item.difficulty === 'Medium') value += 10;
    if (item.difficulty === 'Hard') value += 14;
    value -= item.progress.confidence * 3;
    value -= Math.min(item.progress.attempts, 6);
    return value;
  };

  return items
    .filter((item) => item.progress.status !== 'solved')
    .sort((a, b) => score(b) - score(a) || a.order - b.order)
    .slice(0, preferences.dailyGoal ?? 6);
}

export function dashboardFor(store, userId) {
  const userProgress = store.progress[userId] ?? {};
  const preferences = {
    dailyGoal: 6,
    focusTopics: [],
    ...(store.preferences[userId] ?? {})
  };
  const userActivity = (store.activity ?? []).filter((event) => event.userId === userId);
  const items = buildProgressList(userProgress);
  const solvedCount = items.filter((item) => item.progress.status === 'solved').length;
  const learningCount = items.filter((item) => item.progress.status === 'learning').length;
  const reviseCount = items.filter((item) => item.progress.status === 'revise').length;
  const favoriteCount = items.filter((item) => item.progress.favorite).length;
  const totalMinutes = items.reduce((sum, item) => sum + (item.progress.minutes ?? 0), 0);
  const topicStats = summarizeBy(items, 'topic');
  const difficultyStats = summarizeBy(items, 'difficulty');
  const statusStats = statuses.reduce((acc, status) => {
    acc[status] = items.filter((item) => item.progress.status === status).length;
    return acc;
  }, {});
  const streak = calculateStreak(userActivity);
  const heatmap = buildHeatmap(userActivity);
  const activeDaysLastWeek = new Set(
    userActivity
      .filter((event) => new Date(event.at) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      .map((event) => dateKey(event.at))
  ).size;

  return {
    meta: {
      totalProblems: problems.length,
      totalTopics: topics.length,
      generatedAt: new Date().toISOString()
    },
    preferences,
    topics,
    problems: items,
    recommendations: buildRecommendations(items, preferences),
    summary: {
      solvedCount,
      learningCount,
      reviseCount,
      favoriteCount,
      totalMinutes,
      completionRate: Math.round((solvedCount / problems.length) * 100),
      streak,
      activeDaysLastWeek,
      averageConfidence:
        Math.round(
          (items.reduce((sum, item) => sum + (item.progress.confidence ?? 0), 0) / items.length) * 10
        ) / 10
    },
    charts: {
      topicStats,
      difficultyStats,
      statusStats,
      heatmap
    },
    badges: buildBadges({ solvedCount, streak, topicStats, totalMinutes })
  };
}
