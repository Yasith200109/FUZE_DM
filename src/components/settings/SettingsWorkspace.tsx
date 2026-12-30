import { useState } from "react";
import {
  Activity, Bell, Cable, Check, CheckCircle2, ChevronRight, CircleAlert,
  CircleHelp, ClipboardList, CloudDownload, Database, Download, FileCheck,
  Film, Folder, Gauge, HardDrive, Laptop, LockKeyhole, Magnet, Monitor,
  Moon, Palette, RotateCcw, Server, ShieldCheck, SlidersHorizontal,
  Smartphone, Sun, Upload, Wifi, Zap, type LucideIcon
} from "lucide-react";
import { Button } from "../ui";
import "./settings-f6.css";

export type AppPreferences = {
  theme: "dark" | "light";
  accent: "violet" | "cyan" | "blue";
  compactMode: boolean;
  openAtLogin: boolean;
  startMinimized: boolean;
  closeToTray: boolean;
  defaultDownloadPath: string;
  maxConcurrentDownloads: number;
  connectionsPerDownload: number;
  autoResume: boolean;
  confirmBeforeRemove: boolean;
  retryFailed: boolean;
  downloadLimit: number;
  uploadLimit: number;
  notificationsEnabled: boolean;
  notifyCompleted: boolean;
  notifyFailed: boolean;
  notificationSound: boolean;
  clipboardMonitoring: boolean;
  scanCompletedFiles: boolean;
  shareDiagnostics: boolean;
  autoCheckUpdates: boolean;
  updateChannel: "stable" | "preview";
};

export const APP_DEFAULT_PREFERENCES: AppPreferences = {
  theme: "dark",
  accent: "violet",
  compactMode: false,
  openAtLogin: false,
  startMinimized: false,
  closeToTray: true,
  defaultDownloadPath: "~/Downloads",
  maxConcurrentDownloads: 5,
  connectionsPerDownload: 8,
  autoResume: true,
  confirmBeforeRemove: true,
  retryFailed: true,
  downloadLimit: 0,
  uploadLimit: 0,
  notificationsEnabled: true,
  notifyCompleted: true,
  notifyFailed: true,
  notificationSound: false,
  clipboardMonitoring: false,
  scanCompletedFiles: true,
  shareDiagnostics: false,
  autoCheckUpdates: true,
  updateChannel: "stable"
};

type SettingsWorkspaceProps = {
  preferences: AppPreferences;
  onChange: (changes: Partial<AppPreferences>) => void;
  onReset: () => void;
  onToast: (message: string) => void;
};

type SettingSection = "general" | "appearance" | "downloads" | "network" | "notifications" | "privacy" | "updates" | "integrations" | "permissions" | "diagnostics";

const sections: { id: SettingSection; label: string; description: string; icon: typeof SlidersHorizontal }[] = [
  { id: "general", label: "General", description: "Startup and app behaviour", icon: Laptop },
  { id: "appearance", label: "Appearance", description: "Theme and visual preferences", icon: Palette },
  { id: "downloads", label: "Downloads", description: "Default paths and transfer rules", icon: Download },
  { id: "network", label: "Network", description: "Speed and connection limits", icon: Wifi },
  { id: "notifications", label: "Notifications", description: "Choose what FUZE tells you", icon: Bell },
  { id: "privacy", label: "Privacy & safety", description: "Local controls and diagnostics", icon: LockKeyhole },
  { id: "updates", label: "Updates", description: "Release preferences", icon: Zap },
  { id: "integrations", label: "Integrations", description: "Desktop engine and adapters", icon: Cable },
  { id: "permissions", label: "Permissions", description: "Device access and privacy", icon: ShieldCheck },
  { id: "diagnostics", label: "Diagnostics", description: "Runtime health and safe reports", icon: Activity }
];

const accents = [
  { id: "violet", label: "Electric violet", color: "#7C3AED" },
  { id: "cyan", label: "Signal cyan", color: "#0891B2" },
  { id: "blue", label: "Laser blue", color: "#2563EB" }
] as const;

function SettingSwitch({
  title,
  description,
  checked,
  onChange,
  engine = false
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  engine?: boolean;
}) {
  return (
    <div className="preference-row">
      <div className="preference-copy">
        <b>{title}</b>
        <span>{description}</span>
        {engine && <small className="preference-engine-note">Requires native desktop integration</small>}
      </div>
      <button type="button" role="switch" aria-checked={checked} className={"preference-switch " + (checked ? "on" : "")} onClick={() => onChange(!checked)}>
        <span />
      </button>
    </div>
  );
}

function IntegrationCard({
  icon: Icon,
  title,
  description,
  detail,
  status
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  detail: string;
  status: string;
}) {
  return (
    <article className="f6-integration-card">
      <span className="f6-integration-icon"><Icon size={18} /></span>
      <div className="f6-integration-copy">
        <div className="f6-integration-title"><b>{title}</b><span className="f6-status-neutral">{status}</span></div>
        <p>{description}</p>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function PermissionRow({
  icon: Icon,
  title,
  purpose,
  preference
}: {
  icon: LucideIcon;
  title: string;
  purpose: string;
  preference: string;
}) {
  return (
    <div className="f6-permission-row">
      <span className="f6-permission-icon"><Icon size={16} /></span>
      <span className="f6-permission-copy"><b>{title}</b><small>{purpose}</small></span>
      <span className="f6-permission-state">{preference}</span>
      <span className="f6-permission-unavailable">Native access unavailable</span>
    </div>
  );
}

function SectionIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="settings-section-intro">
      <span className="phase7-kicker">{eyebrow}</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function NumberPreference({
  label,
  description,
  value,
  unit,
  max,
  onChange
}: {
  label: string;
  description: string;
  value: number;
  unit: string;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="preference-number-row">
      <span><b>{label}</b><small>{description}</small></span>
      <span className="preference-number-control">
        <input type="number" min={0} max={max} step={1} value={value} onChange={event => onChange(Math.max(0, Math.min(max, Number(event.target.value) || 0)))} />
        <small>{unit}</small>
      </span>
    </label>
  );
}

export function SettingsWorkspace({ preferences, onChange, onReset, onToast }: SettingsWorkspaceProps) {
  const [activeSection, setActiveSection] = useState<SettingSection>("general");
  const active = sections.find(section => section.id === activeSection) ?? sections[0];
  const ActiveIcon = active.icon;

  const set = <K extends keyof AppPreferences>(key: K, value: AppPreferences[K]) => onChange({ [key]: value } as Pick<AppPreferences, K>);

  return (
    <section className="settings-workspace" aria-label="FUZE preferences">
      <div className="settings-hero">
        <div>
          <span className="phase7-kicker"><SlidersHorizontal size={13} /> PERSONALIZE FUZE</span>
          <h2>Make FUZE work your way.</h2>
          <p>Fine-tune your workspace, download defaults and desktop preferences from one place.</p>
        </div>
        <div className="settings-hero-art" aria-hidden="true">
          <span className="settings-orbit" /><span className="settings-orbit orbit-second" />
          <span className="settings-hero-core"><SlidersHorizontal size={29} /></span>
          <i /><b />
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-navigation" aria-label="Settings categories">
          <span className="settings-nav-label">PREFERENCES</span>
          {sections.map(section => {
            const Icon = section.icon;
            return (
              <button type="button" key={section.id} className={"settings-nav-item " + (activeSection === section.id ? "active" : "")} onClick={() => setActiveSection(section.id)} aria-current={activeSection === section.id ? "page" : undefined}>
                <span className="settings-nav-icon"><Icon size={16} /></span>
                <span><b>{section.label}</b><small>{section.description}</small></span>
                <ChevronRight size={14} className="settings-nav-chevron" />
              </button>
            );
          })}
          <div className="settings-navigation-footer">
            <span className="settings-version-dot" />
            <span><b>FUZE Desktop</b><small>Version 0.1.0 · Preview</small></span>
          </div>
        </aside>

        <div className="settings-content">
          <div className="settings-content-heading">
            <span className="settings-content-icon"><ActiveIcon size={19} /></span>
            <div><span className="phase7-kicker">SETTINGS / {active.label.toUpperCase()}</span><h3>{active.label}</h3></div>
          </div>

          {activeSection === "general" && (
            <div className="settings-section-body">
              <SectionIntro eyebrow="STARTUP & WINDOW" title="Your app, your routine." description="Choose how FUZE opens, behaves in the background and handles the desktop window." />
              <div className="preference-card">
                <SettingSwitch title="Open FUZE at system startup" description="Launch FUZE automatically when you sign in." checked={preferences.openAtLogin} onChange={value => set("openAtLogin", value)} engine />
                <SettingSwitch title="Start minimized" description="Open directly in the background when FUZE launches." checked={preferences.startMinimized} onChange={value => set("startMinimized", value)} engine />
                <SettingSwitch title="Close to system tray" description="Keep FUZE running when the window is closed." checked={preferences.closeToTray} onChange={value => set("closeToTray", value)} engine />
              </div>
              <div className="preference-info-card"><Monitor size={16} /><span><b>Desktop integration required</b><small>Startup registration, tray behavior and window lifecycle are preferences for the native desktop shell. They are saved here but are not applied by this frontend preview.</small></span></div>
            </div>
          )}

          {activeSection === "appearance" && (
            <div className="settings-section-body">
              <SectionIntro eyebrow="VISUAL IDENTITY" title="A workspace that feels like yours." description="Pick a theme and accent palette. Changes are applied immediately across the current FUZE window." />
              <div className="preference-card preference-theme-card">
                <div className="preference-block-heading"><div><b>Color theme</b><small>Choose the canvas and surface appearance.</small></div><span className="preference-live-tag">LIVE</span></div>
                <div className="preference-theme-options">
                  <button type="button" className={"preference-theme-option dark " + (preferences.theme === "dark" ? "selected" : "")} onClick={() => set("theme", "dark")} aria-pressed={preferences.theme === "dark"}>
                    <span className="theme-preview-window"><i /><i /><b /></span><strong><Moon size={13} /> Dark</strong>
                  </button>
                  <button type="button" className={"preference-theme-option light " + (preferences.theme === "light" ? "selected" : "")} onClick={() => set("theme", "light")} aria-pressed={preferences.theme === "light"}>
                    <span className="theme-preview-window"><i /><i /><b /></span><strong><Sun size={13} /> Light</strong>
                  </button>
                </div>
              </div>
              <div className="preference-card">
                <div className="preference-block-heading"><div><b>Accent color</b><small>Choose the highlight color for controls and focus states.</small></div></div>
                <div className="preference-accent-options">
                  {accents.map(accent => <button type="button" key={accent.id} className={"preference-accent-option " + (preferences.accent === accent.id ? "selected" : "")} aria-pressed={preferences.accent === accent.id} onClick={() => set("accent", accent.id)}><i style={{ background: accent.color }} /><span>{accent.label}</span>{preferences.accent === accent.id && <Check size={14} />}</button>)}
                </div>
              </div>
              <div className="preference-card">
                <SettingSwitch title="Compact download rows" description="Reduce vertical spacing in file lists to show more items." checked={preferences.compactMode} onChange={value => set("compactMode", value)} />
              </div>
            </div>
          )}

          {activeSection === "downloads" && (
            <div className="settings-section-body">
              <SectionIntro eyebrow="TRANSFER DEFAULTS" title="A smoother download flow." description="Set your preferred destination and decide how FUZE should handle new and interrupted transfers." />
              <div className="preference-card">
                <div className="preference-block-heading"><div><b>Default download folder</b><small>New direct downloads will use this destination.</small></div></div>
                <div className="preference-path-row"><Folder size={17} /><input aria-label="Default download folder" value={preferences.defaultDownloadPath} onChange={event => set("defaultDownloadPath", event.target.value)} /><Button size="sm" variant="secondary" onClick={() => onToast("Native folder picker is not connected yet")}>Browse</Button></div>
                <p className="preference-inline-note">The path is saved as a preference. The Browse action needs the native folder picker.</p>
              </div>
              <div className="preference-card">
                <div className="preference-block-heading"><div><b>Download behavior</b><small>Choose sensible defaults for your transfer library.</small></div></div>
                <SettingSwitch title="Resume interrupted downloads" description="Mark unfinished transfers to resume after the app restarts." checked={preferences.autoResume} onChange={value => set("autoResume", value)} engine />
                <SettingSwitch title="Retry failed downloads" description="Allow the engine to retry transient transfer failures." checked={preferences.retryFailed} onChange={value => set("retryFailed", value)} engine />
                <SettingSwitch title="Confirm before removing" description="Ask before removing a download from the library." checked={preferences.confirmBeforeRemove} onChange={value => set("confirmBeforeRemove", value)} />
              </div>
              <div className="preference-card">
                <div className="preference-block-heading"><div><b>Concurrent activity</b><small>Limits apply when the native download engine is connected.</small></div></div>
                <label className="preference-range-row"><span><b>Maximum active downloads</b><strong>{preferences.maxConcurrentDownloads}</strong></span><input type="range" min="1" max="20" value={preferences.maxConcurrentDownloads} onChange={event => set("maxConcurrentDownloads", Number(event.target.value))} /></label>
                <label className="preference-range-row"><span><b>Connections per download</b><strong>{preferences.connectionsPerDownload}</strong></span><input type="range" min="1" max="32" value={preferences.connectionsPerDownload} onChange={event => set("connectionsPerDownload", Number(event.target.value))} /></label>
              </div>
            </div>
          )}

          {activeSection === "network" && (
            <div className="settings-section-body">
              <SectionIntro eyebrow="BANDWIDTH & CONNECTIONS" title="Keep traffic in balance." description="Define optional transfer speed ceilings and connection budgets for the future native engine." />
              <div className="preference-card">
                <div className="preference-block-heading"><div><b>Speed limits</b><small>Enter 0 to leave a direction unlimited.</small></div></div>
                <NumberPreference label="Download speed limit" description="Maximum combined incoming transfer rate." value={preferences.downloadLimit} unit="MB/s" max={100000} onChange={value => set("downloadLimit", value)} />
                <NumberPreference label="Upload speed limit" description="Maximum combined outgoing transfer rate." value={preferences.uploadLimit} unit="MB/s" max={100000} onChange={value => set("uploadLimit", value)} />
              </div>
              <div className="preference-card">
                <div className="preference-block-heading"><div><b>Connection budget</b><small>Default values for new download sessions.</small></div></div>
                <label className="preference-range-row"><span><b>Connections per download</b><strong>{preferences.connectionsPerDownload}</strong></span><input type="range" min="1" max="32" value={preferences.connectionsPerDownload} onChange={event => set("connectionsPerDownload", Number(event.target.value))} /></label>
                <label className="preference-range-row"><span><b>Maximum active downloads</b><strong>{preferences.maxConcurrentDownloads}</strong></span><input type="range" min="1" max="20" value={preferences.maxConcurrentDownloads} onChange={event => set("maxConcurrentDownloads", Number(event.target.value))} /></label>
              </div>
              <div className="preference-info-card"><Gauge size={16} /><span><b>Limits are saved, not enforced</b><small>Live throttling and connection allocation require native engine support. These settings do not currently change network traffic.</small></span></div>
            </div>
          )}

          {activeSection === "notifications" && (
            <div className="settings-section-body">
              <SectionIntro eyebrow="ALERTS & FEEDBACK" title="Only the updates you need." description="Control which events should create notifications and whether FUZE should play a sound." />
              <div className="preference-card">
                <SettingSwitch title="Enable notifications" description="Master control for FUZE activity notifications." checked={preferences.notificationsEnabled} onChange={value => set("notificationsEnabled", value)} />
                <div className={"preference-nested-settings " + (!preferences.notificationsEnabled ? "disabled" : "")}>
                  <SettingSwitch title="Download completed" description="Notify me when a file finishes." checked={preferences.notifyCompleted} onChange={value => set("notifyCompleted", value)} />
                  <SettingSwitch title="Download failed" description="Notify me if a transfer needs attention." checked={preferences.notifyFailed} onChange={value => set("notifyFailed", value)} />
                  <SettingSwitch title="Notification sound" description="Play a short sound with supported alerts." checked={preferences.notificationSound} onChange={value => set("notificationSound", value)} engine />
                </div>
              </div>
              {!preferences.notificationsEnabled && <p className="preference-inline-note">Event notifications are disabled while the master switch is off.</p>}
              <div className="preference-info-card"><Bell size={16} /><span><b>System notification delivery is not connected</b><small>Notification preferences are saved locally. OS-level notification permissions and sound playback need the native desktop integration.</small></span></div>
            </div>
          )}

          {activeSection === "privacy" && (
            <div className="settings-section-body">
              <SectionIntro eyebrow="CONTROL & TRANSPARENCY" title="Your device. Your data." description="Choose optional convenience and safety features. Sensitive actions remain off unless you enable them." />
              <div className="preference-card">
                <SettingSwitch title="Monitor clipboard for links" description="Detect copied download or magnet links so they can be offered for import." checked={preferences.clipboardMonitoring} onChange={value => set("clipboardMonitoring", value)} engine />
                <SettingSwitch title="Scan completed files" description="Ask the native security integration to scan files before opening." checked={preferences.scanCompletedFiles} onChange={value => set("scanCompletedFiles", value)} engine />
                <SettingSwitch title="Share anonymous diagnostics" description="Allow optional crash and performance diagnostics to be sent." checked={preferences.shareDiagnostics} onChange={value => set("shareDiagnostics", value)} engine />
              </div>
              <div className="preference-info-card"><ShieldCheck size={16} /><span><b>Privacy by default</b><small>Clipboard monitoring and diagnostics are off by default. No clipboard content or diagnostics are collected by this frontend preview.</small></span></div>
            </div>
          )}

          {activeSection === "updates" && (
            <div className="settings-section-body">
              <SectionIntro eyebrow="RELEASE MANAGEMENT" title="Stay current, on your terms." description="Select how FUZE should check for new versions when the desktop updater becomes available." />
              <div className="preference-card">
                <SettingSwitch title="Automatically check for updates" description="Check for new FUZE releases when the app starts." checked={preferences.autoCheckUpdates} onChange={value => set("autoCheckUpdates", value)} engine />
                <div className="preference-block-heading preference-channel-heading"><div><b>Update channel</b><small>Choose which release stream to follow.</small></div></div>
                <div className="preference-channel-options">
                  <button type="button" className={preferences.updateChannel === "stable" ? "selected" : ""} aria-pressed={preferences.updateChannel === "stable"} onClick={() => set("updateChannel", "stable")}><span><b>Stable</b><small>Recommended · tested releases</small></span>{preferences.updateChannel === "stable" && <Check size={15} />}</button>
                  <button type="button" className={preferences.updateChannel === "preview" ? "selected" : ""} aria-pressed={preferences.updateChannel === "preview"} onClick={() => set("updateChannel", "preview")}><span><b>Preview</b><small>Early builds · may change</small></span>{preferences.updateChannel === "preview" && <Check size={15} />}</button>
                </div>
              </div>
              <div className="preference-update-card"><span className="preference-update-mark"><Zap size={18} /></span><span><b>FUZE Desktop 0.1.0</b><small>Current frontend preview build · updater not connected</small></span><Button size="sm" variant="secondary" onClick={() => onToast("Update service is not connected yet")}>Check now</Button></div>
            </div>
          )}

          {activeSection === "integrations" && (
            <div className="settings-section-body f6-settings-section">
              <SectionIntro eyebrow="NATIVE SERVICES & ADAPTERS" title="Connect the engines behind FUZE." description="See which desktop services are ready for the frontend and which still need a native implementation." />

              <div className="f6-engine-overview">
                <div className="f6-engine-mark"><Server size={22} /></div>
                <div className="f6-engine-summary">
                  <span className="f6-status-neutral">FRONTEND PREVIEW · NATIVE BRIDGE UNAVAILABLE</span>
                  <b>FUZE is running without a desktop engine.</b>
                  <p>This repository branch contains the React/Vite frontend. A Tauri shell, Rust command bridge and native service runtime are not present here.</p>
                </div>
                <span className="f6-engine-state"><i /> Not connected</span>
              </div>

              <div className="f6-integration-grid">
                <IntegrationCard
                  icon={CloudDownload}
                  title="HTTP / HTTPS download engine"
                  description="Real file requests, segmented transfers, pause/resume, retries and integrity checks."
                  detail="Requires the native transfer service and typed progress events."
                  status="Not connected"
                />
                <IntegrationCard
                  icon={Magnet}
                  title="BitTorrent engine"
                  description="Magnet metadata, trackers, DHT, peer connections, piece selection and seeding."
                  detail="Requires a native BitTorrent runtime and safe filesystem integration."
                  status="Not connected"
                />
                <IntegrationCard
                  icon={Film}
                  title="Media extraction adapter"
                  description="Source metadata, available formats, thumbnails and permitted media processing."
                  detail="Requires an authorized source adapter and native media pipeline."
                  status="Not connected"
                />
                <IntegrationCard
                  icon={Smartphone}
                  title="Desktop services"
                  description="System tray, startup registration, native notifications and background scheduling."
                  detail="Requires Tauri plugins, OS permission handling and lifecycle events."
                  status="Not connected"
                />
                <IntegrationCard
                  icon={Folder}
                  title="Filesystem provider"
                  description="Folder picker, real destination paths, open/reveal, file scanning and cleanup."
                  detail="Requires scoped filesystem commands and path validation."
                  status="Not connected"
                />
                <IntegrationCard
                  icon={ClipboardList}
                  title="Clipboard provider"
                  description="Permissioned link detection and user-approved import suggestions."
                  detail="Requires explicit native permission and clipboard change events."
                  status="Not connected"
                />
              </div>

              <div className="f6-contract-panel">
                <div className="f6-contract-heading"><span><Code2 size={16} /> Integration contract</span><span className="f6-status-neutral">DESIGN TARGET</span></div>
                <p>The native layer should expose typed commands and events rather than letting UI components call OS services directly.</p>
                <div className="f6-contract-chips">
                  <code>engine.get_status</code>
                  <code>download.start / pause / resume</code>
                  <code>torrent.add / set_file_priority</code>
                  <code>media.inspect / prepare</code>
                  <code>permission.request / status</code>
                  <code>engine.event.progress / state</code>
                </div>
                <small>These are proposed contract names for the next integration work, not implemented commands.</small>
              </div>
            </div>
          )}

          {activeSection === "permissions" && (
            <div className="settings-section-body f6-settings-section">
              <SectionIntro eyebrow="DEVICE ACCESS & CONSENT" title="Know what FUZE needs access to." description="Review the purpose of each desktop permission and the related preference currently saved in this frontend." />

              <div className="f6-permission-banner">
                <ShieldCheck size={19} />
                <span><b>No operating-system permissions have been requested.</b><small>Changing a preference here only saves a local setting. This preview does not open Windows permission prompts or read device data.</small></span>
              </div>

              <div className="f6-permission-list">
                <PermissionRow icon={Folder} title="File system access" purpose="Choose download folders, write completed files and reveal them in Explorer." preference="Folder path saved" />
                <PermissionRow icon={ClipboardList} title="Clipboard read access" purpose="Offer copied HTTP, HTTPS or magnet links for review before adding." preference={preferences.clipboardMonitoring ? "Preference enabled" : "Preference off"} />
                <PermissionRow icon={Bell} title="Notifications" purpose="Show completion/failure alerts and optional notification sounds." preference={preferences.notificationsEnabled ? "Preference enabled" : "Preference off"} />
                <PermissionRow icon={Laptop} title="Startup and system tray" purpose="Register startup behavior and keep FUZE available in the notification area." preference={preferences.openAtLogin || preferences.closeToTray ? "Preference enabled" : "Preference off"} />
                <PermissionRow icon={FileCheck} title="Completed-file scanning" purpose="Request a configured security scan before opening a downloaded file." preference={preferences.scanCompletedFiles ? "Preference enabled" : "Preference off"} />
              </div>

              <div className="f6-permission-footnote"><CircleHelp size={14} /><span>FUZE should request each capability only when the user invokes the related feature, explain why it is needed and provide a way to revoke access. No blanket permission request is made at startup.</span></div>
            </div>
          )}

          {activeSection === "diagnostics" && (
            <div className="settings-section-body f6-settings-section">
              <SectionIntro eyebrow="RUNTIME HEALTH & SUPPORT" title="A clear picture of this FUZE build." description="Review the current preview environment or export a small diagnostic report for troubleshooting." />

              <div className="f6-diagnostics-grid">
                <div className="f6-diagnostic-card"><span>Application</span><b>FUZE Desktop 0.1.0</b><small>React + TypeScript + Vite frontend</small></div>
                <div className="f6-diagnostic-card"><span>Runtime mode</span><b>Browser preview</b><small>No native desktop process attached</small></div>
                <div className="f6-diagnostic-card"><span>Native command bridge</span><b className="f6-diagnostic-pending">Unavailable</b><small>No Tauri/Rust bridge in this branch</small></div>
                <div className="f6-diagnostic-card"><span>Preference storage</span><b>Browser local storage</b><small>Device-local preview configuration</small></div>
              </div>

              <div className="f6-report-panel">
                <div className="f6-report-icon"><ClipboardList size={20} /></div>
                <div className="f6-report-copy">
                  <b>Export a safe diagnostic report</b>
                  <p>Create a JSON report locally. It includes the app version, preview/runtime status and selected non-sensitive preference flags.</p>
                  <small>It excludes download names, source URLs, destination paths, clipboard contents and downloaded file data. Nothing is uploaded.</small>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  leadingIcon={<Download size={14} />}
                  onClick={() => {
                    const report = {
                      schemaVersion: 1,
                      generatedAt: new Date().toISOString(),
                      application: { name: "FUZE Desktop", version: "0.1.0", mode: "frontend-preview" },
                      runtime: { renderer: "React + Vite", nativeShell: "not-included", commandBridge: "unavailable" },
                      integrations: { http: "not-connected", bittorrent: "not-connected", mediaExtractor: "not-connected", filesystem: "not-connected", clipboard: "not-connected", desktopServices: "not-connected" },
                      preferences: {
                        theme: preferences.theme,
                        accent: preferences.accent,
                        compactMode: preferences.compactMode,
                        updateChannel: preferences.updateChannel,
                        notificationsEnabled: preferences.notificationsEnabled,
                        clipboardMonitoringPreference: preferences.clipboardMonitoring,
                        diagnosticsSharingPreference: preferences.shareDiagnostics
                      },
                      privacy: { includesDownloadNames: false, includesSourceUrls: false, includesDestinationPaths: false, includesClipboardContent: false, includesFileBytes: false, uploaded: false }
                    };
                    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
                    const objectUrl = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = objectUrl;
                    link.download = "fuze-diagnostics-" + new Date().toISOString().slice(0, 10) + ".json";
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    URL.revokeObjectURL(objectUrl);
                    onToast("Safe diagnostic report exported locally");
                  }}
                >Export report</Button>
              </div>

              <div className="f6-diagnostics-notice"><Info size={14} /><span><b>Diagnostics sharing is not active.</b> Your existing preference is saved locally only. This preview does not send crash reports, telemetry or performance data.</span></div>
            </div>
          )}

          <div className="settings-content-footer">
            <span><Check size={14} /> Changes save automatically on this device.</span>
            <Button size="sm" variant="secondary" leadingIcon={<RotateCcw size={13} />} onClick={onReset}>Reset all preferences</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
