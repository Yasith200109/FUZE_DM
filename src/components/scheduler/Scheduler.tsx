import { useState, type FormEvent } from "react";
import { CalendarClock, Check, Clock3, Edit3, Gauge, Layers3, Pause, Play, Plus, Trash2, X, Zap } from "lucide-react";
import { Button } from "../ui";

export type ScheduleRule = {
  id: string;
  name: string;
  enabled: boolean;
  days: string[];
  startTime: string;
  endTime: string;
  queue: string;
  bandwidth: number;
  action: "start" | "pause";
};

type SchedulerProps = {
  queues: string[];
};

type ScheduleDraft = Omit<ScheduleRule, "id">;

const weekdays = [
  { id: "Mon", label: "M" },
  { id: "Tue", label: "T" },
  { id: "Wed", label: "W" },
  { id: "Thu", label: "T" },
  { id: "Fri", label: "F" },
  { id: "Sat", label: "S" },
  { id: "Sun", label: "S" }
];

const defaults: ScheduleRule[] = [
  { id: "schedule-weeknight", name: "Weeknight acceleration", enabled: true, days: ["Mon", "Tue", "Wed", "Thu", "Fri"], startTime: "00:00", endTime: "06:00", queue: "Standard Queue", bandwidth: 0, action: "start" },
  { id: "schedule-weekend", name: "Weekend media window", enabled: false, days: ["Sat", "Sun"], startTime: "01:00", endTime: "05:30", queue: "Media Queue", bandwidth: 8, action: "start" }
];

const blankDraft = (queue: string): ScheduleDraft => ({
  name: "",
  enabled: true,
  days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  startTime: "22:00",
  endTime: "06:00",
  queue,
  bandwidth: 0,
  action: "start"
});

function formatDays(days: string[]): string {
  if (days.length === 7) return "Every day";
  if (days.length === 5 && weekdays.slice(0, 5).every(day => days.includes(day.id))) return "Weekdays";
  if (days.length === 2 && days.includes("Sat") && days.includes("Sun")) return "Weekends";
  return weekdays.filter(day => days.includes(day.id)).map(day => day.id).join(" · ");
}

export function Scheduler({ queues }: SchedulerProps) {
  const [rules, setRules] = useState(defaults);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ScheduleDraft>(() => blankDraft(queues[0] ?? "Standard Queue"));
  const [error, setError] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);

  const openCreate = () => {
    setEditorOpen(true);
    setEditingId(null);
    setDraft(blankDraft(queues[0] ?? "Standard Queue"));
    setError("");
  };

  const openEdit = (rule: ScheduleRule) => {
    setEditorOpen(true);
    const { id, ...values } = rule;
    setEditingId(id);
    setDraft({ ...values, days: [...values.days] });
    setError("");
  };

  const changeDraft = (changes: Partial<ScheduleDraft>) => setDraft(current => ({ ...current, ...changes }));

  const saveRule = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = draft.name.trim().replace(/\s+/g, " ");
    if (!name) {
      setError("Enter a name for this schedule.");
      return;
    }
    if (!draft.days.length) {
      setError("Choose at least one day.");
      return;
    }
    if (draft.startTime === draft.endTime) {
      setError("Start and end times must be different.");
      return;
    }
    const next = { ...draft, name, days: weekdays.filter(day => draft.days.includes(day.id)).map(day => day.id) };
    if (editingId) {
      setRules(current => current.map(rule => rule.id === editingId ? { ...next, id: editingId } : rule));
    } else {
      setRules(current => [...current, { ...next, id: "schedule-" + Date.now() }]);
    }
    setEditingId(null);
    setEditorOpen(false);
    setError("");
  };

  const toggleDay = (day: string) => {
    setDraft(current => ({
      ...current,
      days: current.days.includes(day) ? current.days.filter(value => value !== day) : [...current.days, day]
    }));
  };

  const enabledCount = rules.filter(rule => rule.enabled).length;

  return (
    <section className="scheduler-workspace" aria-label="Download scheduler">
      <div className="scheduler-hero">
        <div>
          <span className="phase5-kicker"><CalendarClock size={13} /> AUTOMATION PLANNER</span>
          <h2>Your time. Your transfer rules.</h2>
          <p>Set recurring download windows, control bandwidth and decide which queue should run.</p>
        </div>
        <div className="scheduler-clock-art" aria-hidden="true"><span className="clock-orbit" /><span className="clock-face"><i /><b>FUZE</b></span><span className="clock-spark"><Zap size={15} /></span></div>
      </div>

      <div className="scheduler-summary-row">
        <article className="scheduler-summary-card"><span><CalendarClock size={16} /> Configured rules</span><b>{rules.length.toString().padStart(2, "0")}</b><small>Recurring windows</small></article>
        <article className="scheduler-summary-card"><span><Play size={15} /> Enabled rules</span><b>{enabledCount.toString().padStart(2, "0")}</b><small>Armed in preview</small></article>
        <article className="scheduler-summary-card"><span><Gauge size={16} /> Bandwidth policies</span><b>{rules.filter(rule => rule.bandwidth > 0).length.toString().padStart(2, "0")}</b><small>Rules with a speed cap</small></article>
      </div>

      <div className="scheduler-main-heading">
        <div><span className="phase5-kicker">AUTOMATION RULES</span><h3>Scheduled windows</h3><p>Build a weekly routine around your downloads.</p></div>
        <Button variant="primary" leadingIcon={<Plus size={16} />} onClick={openCreate}>New schedule</Button>
      </div>

      <div className="scheduler-rules-layout">
        <div className="scheduler-rule-list">
          {rules.map(rule => (
            <article className={"scheduler-rule-card " + (rule.enabled ? "is-enabled" : "is-disabled")} key={rule.id}>
              <div className="scheduler-rule-top">
                <span className="scheduler-rule-icon"><Clock3 size={17} /></span>
                <span className={"scheduler-rule-status " + (rule.enabled ? "enabled" : "paused")}>{rule.enabled ? "Enabled" : "Disabled"}</span>
              </div>
              <div className="scheduler-rule-title"><h4>{rule.name}</h4><p>{formatDays(rule.days)}</p></div>
              <div className="scheduler-time-window"><b>{rule.startTime}</b><span /><b>{rule.endTime}</b></div>
              <div className="scheduler-rule-meta">
                <div><span>Queue</span><b>{rule.queue}</b></div>
                <div><span>Bandwidth cap</span><b>{rule.bandwidth > 0 ? rule.bandwidth + " MB/s" : "Unlimited"}</b></div>
                <div><span>When window starts</span><b>{rule.action === "start" ? "Start queue" : "Pause queue"}</b></div>
              </div>
              <div className="scheduler-rule-actions">
                <button type="button" className={"scheduler-enable-button " + (rule.enabled ? "enabled" : "")} onClick={() => setRules(current => current.map(item => item.id === rule.id ? { ...item, enabled: !item.enabled } : item))} aria-pressed={rule.enabled}>{rule.enabled ? <Pause size={13} /> : <Play size={13} />}{rule.enabled ? "Disable" : "Enable"}</button>
                <button type="button" onClick={() => openEdit(rule)} aria-label={"Edit " + rule.name}><Edit3 size={14} /> Edit</button>
                <button type="button" className="scheduler-delete-button" onClick={() => setRules(current => current.filter(item => item.id !== rule.id))} aria-label={"Delete " + rule.name}><Trash2 size={14} /></button>
              </div>
            </article>
          ))}
          {rules.length === 0 && <div className="scheduler-empty-state"><CalendarClock size={24} /><b>No schedules configured</b><span>Create a recurring window to define when a queue should run.</span><Button variant="secondary" size="sm" onClick={openCreate}>Create schedule</Button></div>}
        </div>

        <aside className="scheduler-info-panel">
          <div className="scheduler-info-icon"><Zap size={18} /></div>
          <span className="phase5-kicker">SMART SCHEDULING</span>
          <h3>Automate the busywork.</h3>
          <p>Use quieter hours for large transfers and keep bandwidth available when you need it.</p>
          <div className="scheduler-info-points">
            <div><span><Clock3 size={14} /></span><p><b>Recurring windows</b><small>Choose individual days or a weekly pattern.</small></p></div>
            <div><span><Gauge size={14} /></span><p><b>Bandwidth guardrails</b><small>Set an optional speed cap for each window.</small></p></div>
            <div><span><Layers3 size={14} /></span><p><b>Queue-specific actions</b><small>Start or pause a selected queue at the chosen time.</small></p></div>
          </div>
          <div className="scheduler-preview-note"><X size={13} /> Rules are stored in local UI state. No background timer or native scheduler is running.</div>
        </aside>
      </div>

      {editorOpen ? (
        <div className="scheduler-editor-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) { setEditingId(null); setEditorOpen(false); setDraft(blankDraft(queues[0] ?? "Standard Queue")); setError(""); } }}>
          <section className="scheduler-editor" role="dialog" aria-modal="true" aria-labelledby="scheduler-editor-title">
            <div className="scheduler-editor-heading"><div><span className="phase5-kicker">{editingId ? "EDIT AUTOMATION" : "NEW AUTOMATION"}</span><h3 id="scheduler-editor-title">{editingId ? "Update schedule" : "Create a schedule"}</h3></div><button type="button" aria-label="Close schedule editor" onClick={() => { setEditingId(null); setEditorOpen(false); setDraft(blankDraft(queues[0] ?? "Standard Queue")); setError(""); }}><X size={17} /></button></div>
            <form onSubmit={saveRule}>
              <label htmlFor="schedule-name">Schedule name</label>
              <input id="schedule-name" autoFocus value={draft.name} onChange={event => changeDraft({ name: event.target.value })} placeholder="e.g. Overnight downloads" maxLength={48} />
              <div className="scheduler-editor-grid">
                <div><label htmlFor="schedule-start">Start time</label><input id="schedule-start" type="time" value={draft.startTime} onChange={event => changeDraft({ startTime: event.target.value })} /></div>
                <div><label htmlFor="schedule-end">End time</label><input id="schedule-end" type="time" value={draft.endTime} onChange={event => changeDraft({ endTime: event.target.value })} /></div>
              </div>
              <label>Repeat on</label>
              <div className="scheduler-day-picker" role="group" aria-label="Repeat on days">
                {weekdays.map(day => <button type="button" key={day.id} className={draft.days.includes(day.id) ? "selected" : ""} aria-pressed={draft.days.includes(day.id)} onClick={() => toggleDay(day.id)}>{day.label}</button>)}
              </div>
              <label htmlFor="schedule-queue">Target queue</label>
              <select id="schedule-queue" value={draft.queue} onChange={event => changeDraft({ queue: event.target.value })}>
                {queues.map(queue => <option key={queue} value={queue}>{queue}</option>)}
              </select>
              <div className="scheduler-editor-grid">
                <div><label htmlFor="schedule-bandwidth">Bandwidth cap (MB/s)</label><input id="schedule-bandwidth" type="number" min="0" max="10000" step="1" value={draft.bandwidth} onChange={event => changeDraft({ bandwidth: Math.max(0, Math.min(10000, Number(event.target.value) || 0)) })} /></div>
                <div><label htmlFor="schedule-action">When window starts</label><select id="schedule-action" value={draft.action} onChange={event => changeDraft({ action: event.target.value as ScheduleDraft["action"] })}><option value="start">Start queue</option><option value="pause">Pause queue</option></select></div>
              </div>
              {error && <p className="phase5-form-error" role="alert">{error}</p>}
              <div className="scheduler-editor-footer"><Button type="button" variant="secondary" onClick={() => { setEditingId(null); setEditorOpen(false); setDraft(blankDraft(queues[0] ?? "Standard Queue")); setError(""); }}>Cancel</Button><Button type="submit" variant="primary" leadingIcon={<Check size={14} />}>{editingId ? "Save changes" : "Create schedule"}</Button></div>
            </form>
          </section>
        </div>
      ) : (
        <div className="scheduler-editor-trigger">
          <span><CalendarClock size={15} /> Need another routine?</span>
          <Button size="sm" variant="secondary" leadingIcon={<Plus size={14} />} onClick={openCreate}>Add schedule</Button>
        </div>
      )}
    </section>
  );
}
