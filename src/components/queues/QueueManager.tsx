import { useEffect, useMemo, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { ArrowDown, ArrowUp, Check, Clock3, GripVertical, Layers3, Pause, Play, Plus, Settings2, Zap } from "lucide-react";
import "./queue-f3.css";
import { readPersisted, writePersisted } from "../../lib/persistence";
import { createId } from "../../lib/ids";
import { Button } from "../ui";

export type QueueRecord = {
  id: string;
  name: string;
  maxConnections: number;
  enabled: boolean;
  tint: "violet" | "cyan" | "blue" | "orange";
  priority?: "urgent" | "high" | "normal" | "low";
  maxBandwidthMbps?: number;
};

export type QueueDownload = {
  id: string;
  name: string;
  size: string;
  progress: number;
  status: "downloading" | "queued" | "paused" | "completed" | "failed";
  source: string;
};

type QueueManagerProps = {
  queues: QueueRecord[];
  onChange: Dispatch<SetStateAction<QueueRecord[]>>;
  downloads: QueueDownload[];
};

const initialAssignments = (downloads: QueueDownload[]) =>
  Object.fromEntries(downloads.map((item, index) => [item.id, index === 0 ? "priority" : index === 2 ? "media" : "standard"]));
const isStringRecord = (value: unknown): value is Record<string, string> =>
  !!value && typeof value === "object" && !Array.isArray(value) && Object.values(value).every(item => typeof item === "string");
const isQueueOrder = (value: unknown): value is Record<string, string[]> =>
  !!value && typeof value === "object" && !Array.isArray(value) &&
  Object.values(value).every(items => Array.isArray(items) && items.every(item => typeof item === "string"));
const initialOrder = (queues: QueueRecord[], downloads: QueueDownload[], assignments: Record<string, string>) =>
  Object.fromEntries(queues.map(queue => [queue.id, downloads.filter(item => (assignments[item.id] ?? "standard") === queue.id).map(item => item.id)]));

export function QueueManager({ queues, onChange, downloads }: QueueManagerProps) {
  const [selectedQueue, setSelectedQueue] = useState("priority");
  const [assignments, setAssignments] = useState<Record<string, string>>(() =>
    readPersisted("fuze.queue-assignments.v1", initialAssignments(downloads), isStringRecord)
  );
  const [order, setOrder] = useState<Record<string, string[]>>(() =>
    readPersisted("fuze.queue-order.v1", initialOrder(queues, downloads, initialAssignments(downloads)), isQueueOrder)
  );
  const [creating, setCreating] = useState(false);
  const [queueName, setQueueName] = useState("");
  const [connectionCount, setConnectionCount] = useState("4");
  const [queueError, setQueueError] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  useEffect(() => { writePersisted("fuze.queue-assignments.v1", assignments); }, [assignments]);
  useEffect(() => { writePersisted("fuze.queue-order.v1", order); }, [order]);

  const activeQueue = queues.find(queue => queue.id === selectedQueue) ?? queues[0];
  const queueItems = useMemo(() => {
    if (!activeQueue) return [];
    const items = downloads.filter(item => (assignments[item.id] ?? (item.id === "1" ? "priority" : item.id === "3" ? "media" : "standard")) === activeQueue.id);
    const ids = order[activeQueue.id] ?? [];
    return [...items].sort((a, b) => {
      const ai = ids.indexOf(a.id);
      const bi = ids.indexOf(b.id);
      if (ai < 0 && bi < 0) return a.name.localeCompare(b.name);
      if (ai < 0) return 1;
      if (bi < 0) return -1;
      return ai - bi;
    });
  }, [activeQueue, assignments, downloads, order]);

  const assignedCount = downloads.filter(item => queues.some(queue => queue.id === (assignments[item.id] ?? (item.id === "1" ? "priority" : item.id === "3" ? "media" : "standard")))).length;
  const activeCount = queues.filter(queue => queue.enabled).length;

  const updateQueue = (id: string, changes: Partial<QueueRecord>) => {
    onChange(current => current.map(queue => queue.id === id ? { ...queue, ...changes } : queue));
  };

  const reorderItem = (sourceId: string, targetId: string) => {
    if (!activeQueue || sourceId === targetId) return;
    const ids = queueItems.map(item => item.id);
    const from = ids.indexOf(sourceId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    const [moving] = ids.splice(from, 1);
    ids.splice(from < to ? to - 1 : to, 0, moving);
    setOrder(current => ({ ...current, [activeQueue.id]: ids }));
  };

  const moveItem = (id: string, direction: -1 | 1) => {
    if (!activeQueue) return;
    const ids = queueItems.map(item => item.id);
    const index = ids.indexOf(id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setOrder(current => ({ ...current, [activeQueue.id]: ids }));
  };

  const changeAssignment = (downloadId: string, queueId: string) => {
    setAssignments(current => ({ ...current, [downloadId]: queueId }));
    setOrder(current => ({
      ...current,
      [queueId]: [...(current[queueId] ?? []), downloadId],
      [activeQueue?.id ?? ""]: (current[activeQueue?.id ?? ""] ?? []).filter(id => id !== downloadId)
    }));
  };

  const createQueue = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = queueName.trim().replace(/\s+/g, " ");
    if (!clean) {
      setQueueError("Enter a name for this queue.");
      return;
    }
    if (queues.some(queue => queue.name.toLocaleLowerCase() === clean.toLocaleLowerCase())) {
      setQueueError("A queue with that name already exists.");
      return;
    }
    const colors: QueueRecord["tint"][] = ["violet", "cyan", "blue", "orange"];
    const next: QueueRecord = {
      id: createId("queue"),
      name: clean,
      maxConnections: Number(connectionCount),
      enabled: true,
      priority: "normal",
      maxBandwidthMbps: 0,
      tint: colors[queues.length % colors.length]
    };
    onChange(current => [...current, next]);
    setSelectedQueue(next.id);
    setQueueName("");
    setConnectionCount("4");
    setQueueError("");
    setCreating(false);
  };

  if (!activeQueue) {
    return <section className="queue-workspace"><div className="queue-empty-state">Create a queue to organize your downloads.</div></section>;
  }

  return (
    <section className="queue-workspace" aria-label="Queue manager">
      <div className="queue-hero">
        <div>
          <span className="phase5-kicker"><Layers3 size={13} /> TRANSFER ORGANIZATION</span>
          <h2>Keep every transfer in its lane.</h2>
          <p>Group downloads, tune connection limits and prioritize what moves first.</p>
        </div>
        <div className="queue-hero-art" aria-hidden="true"><span /><span /><span /><Layers3 size={29} /></div>
      </div>

      <div className="queue-summary-grid">
        <article className="queue-summary-card"><span>Configured queues</span><b>{queues.length.toString().padStart(2, "0")}</b><small>Custom groups included</small></article>
        <article className="queue-summary-card"><span>Enabled queues</span><b>{activeCount.toString().padStart(2, "0")}</b><small>Ready in preview mode</small></article>
        <article className="queue-summary-card"><span>Assigned downloads</span><b>{assignedCount.toString().padStart(2, "0")}</b><small>Across your local library</small></article>
      </div>

      <div className="queue-content-grid">
        <aside className="queue-list-panel">
          <div className="queue-panel-heading">
            <div><span className="phase5-kicker">YOUR QUEUES</span><h3>Queue groups</h3></div>
            <Button size="sm" variant="secondary" leadingIcon={<Plus size={14} />} onClick={() => { setCreating(value => !value); setQueueError(""); }}>{creating ? "Close" : "New queue"}</Button>
          </div>

          {creating && (
            <form className="queue-create-form" onSubmit={createQueue}>
              <label htmlFor="new-queue-name">Queue name</label>
              <input id="new-queue-name" autoFocus value={queueName} onChange={event => { setQueueName(event.target.value); setQueueError(""); }} placeholder="e.g. Work downloads" maxLength={36} />
              <label htmlFor="new-queue-connections">Maximum connections</label>
              <select id="new-queue-connections" value={connectionCount} onChange={event => setConnectionCount(event.target.value)}>
                {["1", "2", "4", "8", "16"].map(value => <option key={value} value={value}>{value} connections</option>)}
              </select>
              {queueError && <p role="alert" className="phase5-form-error">{queueError}</p>}
              <Button type="submit" className="queue-create-submit" variant="primary" leadingIcon={<Check size={14} />}>Create queue</Button>
            </form>
          )}

          <div className="queue-group-list">
            {queues.map(queue => {
              const count = downloads.filter(item => (assignments[item.id] ?? (item.id === "1" ? "priority" : item.id === "3" ? "media" : "standard")) === queue.id).length;
              return (
                <button type="button" key={queue.id} className={"queue-group-card " + queue.tint + (activeQueue.id === queue.id ? " selected" : "")} onClick={() => setSelectedQueue(queue.id)} aria-pressed={activeQueue.id === queue.id}>
                  <span className="queue-group-icon"><Layers3 size={17} /></span>
                  <span className="queue-group-copy"><b>{queue.name}</b><small>{count} {count === 1 ? "download" : "downloads"} · {queue.maxConnections} connections · {(queue.priority ?? "normal").toUpperCase()}</small></span>
                  <span className={"queue-group-state " + (queue.enabled ? "enabled" : "paused")} />
                </button>
              );
            })}
          </div>
          <div className="queue-footnote"><i /> Queue controls update this local preview only. Drag items to reorder; arrow controls remain available for keyboard and touch users.</div>
        </aside>

        <div className="queue-detail-panel">
          <div className="queue-detail-top">
            <div className="queue-detail-title">
              <span className={"queue-large-icon " + activeQueue.tint}><Layers3 size={19} /></span>
              <div><span className="phase5-kicker">SELECTED QUEUE</span><h3>{activeQueue.name}</h3><p>{queueItems.length} items in this group</p></div>
            </div>
            <button type="button" className={"queue-state-button " + (activeQueue.enabled ? "is-enabled" : "is-paused")} onClick={() => updateQueue(activeQueue.id, { enabled: !activeQueue.enabled })}>
              {activeQueue.enabled ? <Pause size={14} /> : <Play size={14} />}
              {activeQueue.enabled ? "Pause queue" : "Enable queue"}
            </button>
          </div>

          <div className="queue-f3-controls">
            <div className="queue-settings-row">
              <div><span className="queue-setting-icon"><Settings2 size={16} /></span><span><b>Connection limit</b><small>Maximum simultaneous segments</small></span></div>
              <select aria-label="Maximum connections" value={String(activeQueue.maxConnections)} onChange={event => updateQueue(activeQueue.id, { maxConnections: Number(event.target.value) })}>
                {["1", "2", "4", "8", "16"].map(value => <option key={value} value={value}>{value} connections</option>)}
              </select>
            </div>
            <div className="queue-settings-row">
              <div><span className="queue-setting-icon"><Zap size={16} /></span><span><b>Queue priority</b><small>Relative scheduling preference</small></span></div>
              <select aria-label="Queue priority" value={activeQueue.priority ?? "normal"} onChange={event => updateQueue(activeQueue.id, { priority: event.target.value as QueueRecord["priority"] })}>
                <option value="urgent">Urgent</option><option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option>
              </select>
            </div>
            <div className="queue-settings-row queue-bandwidth-row">
              <div><span className="queue-setting-icon"><Clock3 size={16} /></span><span><b>Queue bandwidth cap</b><small>0 MB/s keeps this queue unlimited</small></span></div>
              <label><input type="number" aria-label="Queue bandwidth cap in megabytes per second" min="0" max="10000" step="1" value={activeQueue.maxBandwidthMbps ?? 0} onChange={event => updateQueue(activeQueue.id, { maxBandwidthMbps: Math.max(0, Math.min(10000, Number(event.target.value) || 0)) })}/><span>MB/s</span></label>
            </div>
          </div>

          <div className="queue-items-heading"><div><h4>Downloads in this queue</h4><p>Move an item between groups or change its priority.</p></div><span>{queueItems.length.toString().padStart(2, "0")} ITEMS</span></div>

          {queueItems.length ? (
            <div className="queue-download-list">
              {queueItems.map((item, index) => (
                <article
                  className={"queue-download-row" + (draggingId === item.id ? " is-dragging" : "") + (dragOverId === item.id ? " is-drag-over" : "")}
                  key={item.id}
                  draggable
                  onDragStart={event => { setDraggingId(item.id); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", item.id); }}
                  onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; if (dragOverId !== item.id) setDragOverId(item.id); }}
                  onDrop={event => { event.preventDefault(); const sourceId = event.dataTransfer.getData("text/plain") || draggingId; if (sourceId) reorderItem(sourceId, item.id); setDraggingId(null); setDragOverId(null); }}
                  onDragEnd={() => { setDraggingId(null); setDragOverId(null); }}
                >
                  <button type="button" className="queue-drag-handle" aria-label={"Drag to reorder " + item.name} title="Drag to change priority"><GripVertical size={16}/></button>
                  <div className="queue-priority-controls">
                    <button type="button" aria-label={"Move " + item.name + " up"} disabled={index === 0} onClick={() => moveItem(item.id, -1)}><ArrowUp size={13} /></button>
                    <button type="button" aria-label={"Move " + item.name + " down"} disabled={index === queueItems.length - 1} onClick={() => moveItem(item.id, 1)}><ArrowDown size={13} /></button>
                  </div>
                  <span className="queue-file-mark"><Zap size={15} /></span>
                  <span className="queue-download-copy"><b title={item.name}>{item.name}</b><small>Priority #{index + 1} · {item.size} · {item.source}</small></span>
                  <span className={"queue-item-status " + item.status}>{item.status === "downloading" ? "Active" : item.status === "queued" ? "Queued" : item.status === "paused" ? "Paused" : item.status === "failed" ? "Failed" : "Completed"}</span>
                  <select aria-label={"Move " + item.name + " to queue"} value={activeQueue.id} onChange={event => changeAssignment(item.id, event.target.value)}>
                    {queues.map(queue => <option key={queue.id} value={queue.id}>{queue.name}</option>)}
                  </select>
                </article>
              ))}
            </div>
          ) : (
            <div className="queue-empty-state"><Layers3 size={22} /><b>This queue is empty</b><span>Use the queue selector on a download to move it here.</span></div>
          )}

          <div className="queue-detail-footer">
            <span><Clock3 size={14} /> Queue order is stored in this preview session.</span>
            <span className={"queue-enabled-label " + (activeQueue.enabled ? "enabled" : "paused")}>{activeQueue.enabled ? "Enabled" : "Paused"}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
