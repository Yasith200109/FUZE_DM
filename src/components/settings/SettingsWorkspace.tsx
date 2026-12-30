import { useState } from "react";
import {
  Bell, Check, ChevronRight, CircleHelp, Download, Folder, Gauge,
  HardDrive, Laptop, LockKeyhole, Monitor, Moon, Palette, RotateCcw,
  ShieldCheck, SlidersHorizontal, Sun, Upload, Wifi, Zap
} from "lucide-react";
import { Button } from "../ui";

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

type SettingSection = "general" | "appearance" | "downloads" | "network" | "notifications" | "privacy" | "updates";

const sections: { id: SettingSection; label: string; description: string; icon: typeof SlidersHorizontal }[] = [
  { id: "general", label: "General", description: "Startup and app behaviour", icon: Laptop },
  { id: "appearance", label: "Appearance", description: "Theme and visual preferences", icon: Palette },
  { id: "downloads", label: "Downloads", description: "Default paths and transfer rules", icon: Download },
  { id: "network", label: "Network", description: "Speed and connection limits", icon: Wifi },
  { id: "notifications", label: "Notifications", description: "Choose what FUZE tells you", icon: Bell },
  { id: "privacy", label: "Privacy & safety", description: "Local controls and diagnostics", icon: LockKeyhole },
  { id: "updates", label: "Updates", description: "Release preferences", icon: Zap }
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

          <div className="settings-content-footer">
            <span><Check size={14} /> Changes save automatically on this device.</span>
            <Button size="sm" variant="secondary" leadingIcon={<RotateCcw size={13} />} onClick={onReset}>Reset all preferences</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
