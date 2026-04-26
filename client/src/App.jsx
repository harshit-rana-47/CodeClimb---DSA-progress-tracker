import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  ClipboardList,
  Download,
  Flame,
  Gauge,
  ListFilter,
  Lock,
  LogOut,
  Medal,
  Play,
  Search,
  SlidersHorizontal,
  Star,
  Timer,
  Trophy,
  Upload,
  UserPlus,
  X
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';

const statusLabels = {
  todo: 'Todo',
  learning: 'Learning',
  revise: 'Revise',
  solved: 'Solved'
};

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'problems', label: 'Problems', icon: BookOpen },
  { id: 'plan', label: 'Study Plan', icon: ClipboardList },
  { id: 'analytics', label: 'Analytics', icon: Activity }
];

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function formatMinutes(minutes) {
  if (!minutes) return '0m';
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return hours ? `${hours}h ${remaining}m` : `${remaining}m`;
}

function completion(stats) {
  if (!stats?.total) return 0;
  return Math.round((stats.solved / stats.total) * 100);
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('dsa-token'));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('dsa-user');
    return saved ? JSON.parse(saved) : null;
  });
  const [dashboard, setDashboard] = useState(null);
  const [view, setView] = useState('dashboard');
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState('');
  const [selectedProblemId, setSelectedProblemId] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    loadDashboard(token);
  }, [token]);

  async function loadDashboard(activeToken = token) {
    try {
      setLoading(true);
      const data = await api.dashboard(activeToken);
      setDashboard(data);
      setSelectedProblemId((current) => current ?? data.recommendations[0]?.id ?? data.problems[0]?.id);
    } catch (err) {
      if (err.status === 401) logout();
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function acceptSession(payload) {
    localStorage.setItem('dsa-token', payload.token);
    localStorage.setItem('dsa-user', JSON.stringify(payload.user));
    setToken(payload.token);
    setUser(payload.user);
  }

  function logout() {
    localStorage.removeItem('dsa-token');
    localStorage.removeItem('dsa-user');
    setToken(null);
    setUser(null);
    setDashboard(null);
  }

  async function patchProblem(problemId, patch) {
    try {
      const response = await api.updateProgress(token, problemId, patch);
      setDashboard(response.dashboard);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function patchPreferences(patch) {
    try {
      const response = await api.updatePreferences(token, patch);
      setDashboard(response.dashboard);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function exportProgress() {
    try {
      const payload = await api.exportData(token);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `dsa-progress-${todayKey()}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  async function importProgress(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const response = await api.importData(token, payload);
      setDashboard(response.dashboard);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      event.target.value = '';
    }
  }

  if (!token) return <AuthScreen onSession={acceptSession} />;

  if (loading || !dashboard) {
    return (
      <div className="boot-screen">
        <div className="loader" />
        <span>Loading tracker</span>
      </div>
    );
  }

  const selectedProblem =
    dashboard.problems.find((problem) => problem.id === selectedProblemId) ?? dashboard.problems[0];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Brain size={22} />
          </div>
          <div>
            <strong>DSA Tracker</strong>
            <span>{dashboard.meta.totalProblems} problems</span>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={view === item.id ? 'nav-item active' : 'nav-item'}
                key={item.id}
                onClick={() => setView(item.id)}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-profile">
          <div>
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
          <button className="icon-button" onClick={logout} title="Log out">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">{statusLine(dashboard.summary, dashboard.meta.totalProblems)}</p>
            <h1>{navItems.find((item) => item.id === view)?.label}</h1>
          </div>
          <div className="topbar-actions">
            <input
              ref={fileInputRef}
              className="hidden-input"
              type="file"
              accept="application/json"
              onChange={importProgress}
            />
            <button className="icon-button text-button" onClick={() => fileInputRef.current?.click()}>
              <Upload size={16} />
              Import
            </button>
            <button className="icon-button text-button" onClick={exportProgress}>
              <Download size={16} />
              Export
            </button>
          </div>
        </header>

        {error ? (
          <div className="alert">
            <span>{error}</span>
            <button className="icon-button" onClick={() => setError('')} title="Dismiss">
              <X size={16} />
            </button>
          </div>
        ) : null}

        {view === 'dashboard' ? (
          <DashboardView dashboard={dashboard} onPatch={patchProblem} onSelect={setSelectedProblemId} />
        ) : null}
        {view === 'problems' ? (
          <ProblemsView
            dashboard={dashboard}
            selectedProblem={selectedProblem}
            onPatch={patchProblem}
            onSelect={setSelectedProblemId}
          />
        ) : null}
        {view === 'plan' ? (
          <PlanView dashboard={dashboard} onPatch={patchProblem} onPreferences={patchPreferences} />
        ) : null}
        {view === 'analytics' ? <AnalyticsView dashboard={dashboard} /> : null}
      </main>
    </div>
  );
}

function statusLine(summary, totalProblems) {
  const remaining = totalProblems - summary.solvedCount;
  return `${summary.solvedCount} solved - ${summary.streak} day streak - ${remaining} remaining`;
}

function AuthScreen({ onSession }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload =
        mode === 'login'
          ? await api.login({ email: form.email, password: form.password })
          : await api.register(form);
      onSession(payload);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-panel">
        <div className="brand auth-brand">
          <div className="brand-mark">
            <Brain size={24} />
          </div>
          <div>
            <strong>DSA Progress Tracker</strong>
            <span>Practice system for interviews</span>
          </div>
        </div>

        <div className="auth-grid">
          <form className="auth-form" onSubmit={submit}>
            <div>
              <p className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Start tracking'}</p>
              <h1>{mode === 'login' ? 'Sign in' : 'Create account'}</h1>
            </div>

            {mode === 'register' ? (
              <label>
                Name
                <input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  autoComplete="name"
                />
              </label>
            ) : null}

            <label>
              Email
              <input
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                type="email"
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <input
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>

            {error ? <div className="inline-error">{error}</div> : null}

            <button className="primary-button" disabled={loading}>
              {mode === 'login' ? <Lock size={17} /> : <UserPlus size={17} />}
              {loading ? 'Working...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>

            <button
              className="link-button"
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Create a new tracker' : 'Use an existing tracker'}
            </button>
          </form>

          <div className="auth-preview">
            <MetricCard icon={Trophy} label="Curated set" value="330" tone="blue" />
            <MetricCard icon={Flame} label="Streak engine" value="Daily" tone="orange" />
            <MetricCard icon={Gauge} label="Topic mastery" value="10" tone="green" />
            <div className="mini-chart">
              {['Arrays', 'Trees', 'Graphs', 'DP'].map((label, index) => (
                <div key={label}>
                  <span>{label}</span>
                  <div className="mini-bar">
                    <i style={{ width: `${42 + index * 14}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function DashboardView({ dashboard, onPatch, onSelect }) {
  const { summary, recommendations, charts } = dashboard;
  const solvedToday = dashboard.problems.filter(
    (problem) => problem.progress.solvedAt?.slice(0, 10) === todayKey()
  ).length;

  return (
    <div className="view-stack">
      <section className="metric-grid">
        <MetricCard
          icon={CheckCircle2}
          label="Solved"
          value={summary.solvedCount}
          suffix={`/${dashboard.meta.totalProblems}`}
          tone="green"
        />
        <MetricCard icon={Flame} label="Current streak" value={summary.streak} suffix="days" tone="orange" />
        <MetricCard icon={Timer} label="Practice time" value={formatMinutes(summary.totalMinutes)} tone="blue" />
        <MetricCard icon={CalendarDays} label="Active this week" value={summary.activeDaysLastWeek} suffix="days" tone="rose" />
      </section>

      <section className="dashboard-grid">
        <div className="panel progress-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Overall completion</p>
              <h2>{summary.completionRate}% complete</h2>
            </div>
            <Gauge size={22} />
          </div>
          <div className="large-progress">
            <i style={{ width: `${summary.completionRate}%` }} />
          </div>
          <div className="status-pills">
            {Object.entries(charts.statusStats).map(([status, value]) => (
              <span key={status} className={`status-pill ${status}`}>
                {statusLabels[status]} <strong>{value}</strong>
              </span>
            ))}
          </div>
        </div>

        <div className="panel today-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Today</p>
              <h2>{solvedToday} solved</h2>
            </div>
            <CircleDot size={22} />
          </div>
          <Heatmap heatmap={charts.heatmap.slice(-35)} compact />
        </div>
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Recommended queue</p>
              <h2>Next problems</h2>
            </div>
            <Play size={21} />
          </div>
          <div className="problem-stack">
            {recommendations.map((problem) => (
              <ProblemListItem
                key={problem.id}
                problem={problem}
                onPatch={onPatch}
                onSelect={onSelect}
                compact
              />
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Topic mastery</p>
              <h2>Coverage</h2>
            </div>
            <BarChart3 size={21} />
          </div>
          <TopicBars stats={charts.topicStats} />
        </div>
      </section>
    </div>
  );
}

function ProblemsView({ dashboard, selectedProblem, onPatch, onSelect }) {
  const [filters, setFilters] = useState({
    search: '',
    topic: 'all',
    difficulty: 'all',
    status: 'all',
    favorite: false
  });

  const filteredProblems = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return dashboard.problems.filter((problem) => {
      const matchesQuery =
        !query ||
        problem.title.toLowerCase().includes(query) ||
        problem.tags.some((tag) => tag.toLowerCase().includes(query)) ||
        problem.company.toLowerCase().includes(query);
      const matchesTopic = filters.topic === 'all' || problem.topicId === filters.topic;
      const matchesDifficulty = filters.difficulty === 'all' || problem.difficulty === filters.difficulty;
      const matchesStatus = filters.status === 'all' || problem.progress.status === filters.status;
      const matchesFavorite = !filters.favorite || problem.progress.favorite;
      return matchesQuery && matchesTopic && matchesDifficulty && matchesStatus && matchesFavorite;
    });
  }, [dashboard.problems, filters]);

  return (
    <div className="problems-layout">
      <section className="panel problem-browser">
        <div className="panel-heading wrap">
          <div>
            <p className="eyebrow">Problem bank</p>
            <h2>{filteredProblems.length} matches</h2>
          </div>
          <ListFilter size={21} />
        </div>

        <div className="filters">
          <label className="search-box">
            <Search size={16} />
            <input
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              placeholder="Search title, tag, company"
            />
          </label>
          <select value={filters.topic} onChange={(event) => setFilters({ ...filters, topic: event.target.value })}>
            <option value="all">All topics</option>
            {dashboard.topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
          <select
            value={filters.difficulty}
            onChange={(event) => setFilters({ ...filters, difficulty: event.target.value })}
          >
            <option value="all">All difficulty</option>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
          <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
            <option value="all">All status</option>
            <option value="todo">Todo</option>
            <option value="learning">Learning</option>
            <option value="revise">Revise</option>
            <option value="solved">Solved</option>
          </select>
          <button
            className={filters.favorite ? 'icon-button text-button active-filter' : 'icon-button text-button'}
            onClick={() => setFilters({ ...filters, favorite: !filters.favorite })}
          >
            <Star size={16} />
            Starred
          </button>
        </div>

        <div className="problem-stack scroll-list">
          {filteredProblems.map((problem) => (
            <ProblemListItem
              key={problem.id}
              problem={problem}
              active={problem.id === selectedProblem.id}
              onPatch={onPatch}
              onSelect={onSelect}
            />
          ))}
        </div>
      </section>

      <ProblemDetail problem={selectedProblem} onPatch={onPatch} />
    </div>
  );
}

function ProblemDetail({ problem, onPatch }) {
  const [minutes, setMinutes] = useState(30);
  const [notes, setNotes] = useState(problem.progress.notes ?? '');

  useEffect(() => {
    setNotes(problem.progress.notes ?? '');
  }, [problem.id, problem.progress.notes]);

  return (
    <aside className="panel detail-panel">
      <div className="problem-detail-head">
        <div>
          <p className="eyebrow">{problem.topic}</p>
          <h2>{problem.title}</h2>
        </div>
        <button
          className={problem.progress.favorite ? 'icon-button star active' : 'icon-button star'}
          onClick={() => onPatch(problem.id, { favorite: !problem.progress.favorite })}
          title="Toggle star"
        >
          <Star size={18} />
        </button>
      </div>

      <div className="meta-row">
        <span className={`difficulty ${problem.difficulty.toLowerCase()}`}>{problem.difficulty}</span>
        <span>{problem.company}</span>
        <span>{problem.estimatedMinutes} min</span>
      </div>

      <div className="status-control">
        {Object.keys(statusLabels).map((status) => (
          <button
            key={status}
            className={problem.progress.status === status ? `status-button ${status} active` : `status-button ${status}`}
            onClick={() => onPatch(problem.id, { status })}
          >
            {statusLabels[status]}
          </button>
        ))}
      </div>

      <div className="detail-section">
        <div className="detail-line">
          <span>Confidence</span>
          <div className="confidence-dots">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                className={problem.progress.confidence >= value ? 'dot filled' : 'dot'}
                onClick={() => onPatch(problem.id, { confidence: value })}
                title={`Confidence ${value}`}
              />
            ))}
          </div>
        </div>
        <div className="detail-line">
          <span>Attempts</span>
          <button className="icon-button text-button" onClick={() => onPatch(problem.id, { incrementAttempt: true })}>
            <CircleDot size={15} />
            {problem.progress.attempts}
          </button>
        </div>
        <div className="detail-line">
          <span>Time logged</span>
          <strong>{formatMinutes(problem.progress.minutes)}</strong>
        </div>
      </div>

      <div className="time-control">
        <input
          type="number"
          min="0"
          max="600"
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
        />
        <button className="primary-button" onClick={() => onPatch(problem.id, { minutes: Number(minutes) })}>
          <Timer size={16} />
          Log time
        </button>
      </div>

      <label className="notes-box">
        Notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          onBlur={() => onPatch(problem.id, { notes })}
          rows={8}
        />
      </label>

      <div className="tag-row">
        {problem.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
    </aside>
  );
}

function PlanView({ dashboard, onPatch, onPreferences }) {
  const { preferences, recommendations, topics } = dashboard;
  const focusSet = new Set(preferences.focusTopics ?? []);

  function toggleTopic(topicId) {
    const next = focusSet.has(topicId)
      ? preferences.focusTopics.filter((id) => id !== topicId)
      : [...preferences.focusTopics, topicId].slice(0, 5);
    onPreferences({ focusTopics: next });
  }

  return (
    <div className="view-stack">
      <section className="plan-header panel">
        <div>
          <p className="eyebrow">Daily target</p>
          <h2>{preferences.dailyGoal} problems</h2>
        </div>
        <div className="stepper">
          <button
            className="icon-button"
            onClick={() => onPreferences({ dailyGoal: Math.max(1, preferences.dailyGoal - 1) })}
          >
            -
          </button>
          <strong>{preferences.dailyGoal}</strong>
          <button
            className="icon-button"
            onClick={() => onPreferences({ dailyGoal: Math.min(20, preferences.dailyGoal + 1) })}
          >
            +
          </button>
        </div>
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Focus topics</p>
              <h2>Priority lanes</h2>
            </div>
            <SlidersHorizontal size={21} />
          </div>
          <div className="topic-chip-grid">
            {topics.map((topic) => (
              <button
                key={topic.id}
                className={focusSet.has(topic.id) ? 'topic-chip active' : 'topic-chip'}
                onClick={() => toggleTopic(topic.id)}
              >
                <i style={{ backgroundColor: topic.accent }} />
                {topic.name}
              </button>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Milestones</p>
              <h2>Badges</h2>
            </div>
            <Medal size={21} />
          </div>
          <div className="badge-grid">
            {dashboard.badges.map((badge) => (
              <div key={badge.name} className={badge.unlocked ? 'badge unlocked' : 'badge'}>
                <Trophy size={18} />
                <strong>{badge.name}</strong>
                <span>{badge.description}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Generated from status, confidence, and focus</p>
            <h2>Today's queue</h2>
          </div>
          <Play size={21} />
        </div>
        <div className="problem-stack">
          {recommendations.map((problem) => (
            <ProblemListItem key={problem.id} problem={problem} onPatch={onPatch} compact />
          ))}
        </div>
      </section>
    </div>
  );
}

function AnalyticsView({ dashboard }) {
  return (
    <div className="view-stack">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Last 18 weeks</p>
            <h2>Practice heatmap</h2>
          </div>
          <CalendarDays size={21} />
        </div>
        <Heatmap heatmap={dashboard.charts.heatmap} />
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">By difficulty</p>
              <h2>Solved mix</h2>
            </div>
            <Gauge size={21} />
          </div>
          <DifficultyBars stats={dashboard.charts.difficultyStats} />
        </div>
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">By topic</p>
              <h2>Mastery map</h2>
            </div>
            <BarChart3 size={21} />
          </div>
          <TopicBars stats={dashboard.charts.topicStats} />
        </div>
      </section>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, suffix = '', tone = 'blue' }) {
  return (
    <div className={`metric-card ${tone}`}>
      <div>
        <span>{label}</span>
        <strong>
          {value}
          {suffix ? <small>{suffix}</small> : null}
        </strong>
      </div>
      <Icon size={22} />
    </div>
  );
}

function ProblemListItem({ problem, onPatch, onSelect, active = false, compact = false }) {
  return (
    <article className={active ? 'problem-item active' : 'problem-item'} onClick={() => onSelect?.(problem.id)}>
      <div className="problem-main">
        <div className="problem-title-line">
          <strong>{problem.title}</strong>
          <span className={`difficulty ${problem.difficulty.toLowerCase()}`}>{problem.difficulty}</span>
        </div>
        <div className="meta-row">
          <span>{problem.topic}</span>
          <span>{problem.company}</span>
          <span>{formatMinutes(problem.progress.minutes)}</span>
        </div>
      </div>
      <div className="problem-actions">
        <button
          className={problem.progress.favorite ? 'icon-button star active' : 'icon-button star'}
          onClick={(event) => {
            event.stopPropagation();
            onPatch(problem.id, { favorite: !problem.progress.favorite });
          }}
          title="Toggle star"
        >
          <Star size={16} />
        </button>
        {!compact ? (
          <select
            value={problem.progress.status}
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => onPatch(problem.id, { status: event.target.value })}
          >
            {Object.entries(statusLabels).map(([status, label]) => (
              <option key={status} value={status}>
                {label}
              </option>
            ))}
          </select>
        ) : (
          <button
            className="primary-button small"
            onClick={(event) => {
              event.stopPropagation();
              onPatch(problem.id, { status: 'learning', incrementAttempt: true });
            }}
          >
            <Play size={14} />
            Start
          </button>
        )}
      </div>
    </article>
  );
}

function TopicBars({ stats }) {
  return (
    <div className="bar-list">
      {Object.entries(stats)
        .sort((a, b) => completion(b[1]) - completion(a[1]))
        .map(([label, value]) => (
          <div className="bar-row" key={label}>
            <div>
              <span>{label}</span>
              <strong>{completion(value)}%</strong>
            </div>
            <div className="bar-track">
              <i style={{ width: `${completion(value)}%` }} />
            </div>
          </div>
        ))}
    </div>
  );
}

function DifficultyBars({ stats }) {
  return (
    <div className="difficulty-list">
      {['Easy', 'Medium', 'Hard'].map((difficulty) => {
        const item = stats[difficulty] ?? { solved: 0, total: 0 };
        return (
          <div className="difficulty-row" key={difficulty}>
            <span className={`difficulty ${difficulty.toLowerCase()}`}>{difficulty}</span>
            <div className="bar-track">
              <i style={{ width: `${completion(item)}%` }} />
            </div>
            <strong>
              {item.solved}/{item.total}
            </strong>
          </div>
        );
      })}
    </div>
  );
}

function Heatmap({ heatmap, compact = false }) {
  const max = Math.max(1, ...heatmap.map((day) => day.count));
  return (
    <div className={compact ? 'heatmap compact' : 'heatmap'}>
      {heatmap.map((day) => {
        const level = day.count === 0 ? 0 : Math.ceil((day.count / max) * 4);
        return <span key={day.date} className={`heat-${level}`} title={`${day.date}: ${day.count}`} />;
      })}
    </div>
  );
}

export default App;
