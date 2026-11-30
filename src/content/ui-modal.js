/**
 * WhatsApp Media Downloader (Lite): in-page settings and download dialog.
 */

(function (global) {
  'use strict';

  let hostEl = null;
  let shadowRoot = null;
  let isOpen = false;

  let currentLang = 'en';
  let activeScope = 'today';
  let currentPreset = 'today';
  let selectedStartDate = new Date();
  let selectedEndDate = new Date();
  let selectingStep = 0;
  let viewYear = new Date().getFullYear();
  let viewMonth = new Date().getMonth();
  let isDownloading = false;
  let activeChat = null;

  const CSS_STYLES =
    '/* WhatsApp Media Downloader (Lite) - Multi-Language & Buy Me a Coffee */\n\n:host, :root, body, .wpp-modal-container {\n  /* Default: Modern WhatsApp Dark Theme (Crisp, High Contrast) */\n  --bg-app: #111b21;\n  --bg-card: #202c33;\n  --bg-card-subtle: #182229;\n  --bg-input: #2a3942;\n  --text-main: #e9edef;\n  --text-muted: #8696a0;\n  --border-color: #2a3942;\n  --border-focus: #00a884;\n  --primary: #00a884;\n  --primary-hover: #02c39a;\n  --primary-bg: rgba(0, 168, 132, 0.18);\n  --primary-glow: rgba(0, 168, 132, 0.35);\n  --danger: #ea4335;\n  --danger-hover: #ff5242;\n  --danger-bg: rgba(234, 67, 53, 0.18);\n  --chip-bg: #182229;\n  --chip-border: #2a3942;\n  --chip-text: #d1d7db;\n  --pill-bg: #182229;\n  --pill-text: #8696a0;\n  --pill-active-bg: #00a884;\n  --pill-active-text: #ffffff;\n  --radius-sm: 8px;\n  --radius-md: 12px;\n  --radius-lg: 16px;\n  --shadow-sm: 0 2px 6px rgba(0, 0, 0, 0.25);\n  --cal-range-bg: rgba(0, 168, 132, 0.25);\n}\n\n:host(.light), .light, body.light, .wpp-modal-container.light {\n  --bg-app: #f0f2f5;\n  --bg-card: #ffffff;\n  --bg-card-subtle: #f8fafc;\n  --bg-input: #ffffff;\n  --text-main: #111b21;\n  --text-muted: #667781;\n  --border-color: #e2e8f0;\n  --border-focus: #00a884;\n  --primary: #00a884;\n  --primary-hover: #008f6f;\n  --primary-bg: rgba(0, 168, 132, 0.1);\n  --primary-glow: rgba(0, 168, 132, 0.25);\n  --danger: #ea4335;\n  --danger-hover: #d33828;\n  --danger-bg: rgba(234, 67, 53, 0.1);\n  --chip-bg: #f8fafc;\n  --chip-border: #e2e8f0;\n  --chip-text: #334155;\n  --pill-bg: #e2e8f0;\n  --pill-text: #475569;\n  --pill-active-bg: #00a884;\n  --pill-active-text: #ffffff;\n  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.05);\n  --cal-range-bg: #dcf8c6;\n}\n\n* {\n  box-sizing: border-box;\n  margin: 0;\n  padding: 0;\n  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;\n  user-select: none;\n}\n\nbody {\n  width: 360px;\n  background-color: var(--bg-app);\n  color: var(--text-main);\n  font-size: 13px;\n  line-height: 1.4;\n  overflow-x: hidden;\n}\n\n.app-container {\n  padding: 12px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  position: relative;\n}\n\n/* Header */\n.app-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n\n.logo-title {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n\n.wpp-logo-wrapper {\n  width: 32px;\n  height: 32px;\n  background: var(--primary-bg);\n  border-radius: 50%;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  border: 1px solid rgba(0, 168, 132, 0.25);\n}\n\n.wpp-icon {\n  width: 18px;\n  height: 18px;\n  color: var(--primary);\n}\n\n.header-text {\n  display: flex;\n  flex-direction: column;\n}\n\n.app-name {\n  font-size: 13.5px;\n  font-weight: 700;\n  color: var(--text-main);\n}\n\n.app-version {\n  font-size: 10px;\n  color: var(--text-muted);\n  font-weight: 500;\n}\n\n/* Language Selector */\n.lang-selector-wrapper {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  background: var(--bg-card);\n  border: 1px solid var(--border-color);\n  padding: 2px 6px;\n  border-radius: 20px;\n  box-shadow: var(--shadow-sm);\n}\n\n.lang-globe-icon {\n  font-size: 13px;\n}\n\n.lang-select {\n  background: transparent;\n  color: var(--text-main);\n  border: none;\n  font-size: 11px;\n  font-weight: 600;\n  outline: none;\n  cursor: pointer;\n  padding: 2px 0;\n}\n\n.lang-select option {\n  background: var(--bg-card);\n  color: var(--text-main);\n}\n\n/* Chat Status Card */\n.chat-status-card {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  background-color: var(--bg-card);\n  border: 1px solid var(--border-color);\n  border-radius: var(--radius-md);\n  padding: 10px 14px;\n  box-shadow: var(--shadow-sm);\n}\n\n.chat-avatar {\n  width: 36px;\n  height: 36px;\n  background-color: var(--bg-card-subtle);\n  border: 1px solid var(--border-color);\n  border-radius: 50%;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  flex-shrink: 0;\n}\n\n.chat-avatar-svg {\n  width: 20px;\n  height: 20px;\n  color: var(--text-muted);\n}\n\n.chat-status-info {\n  display: flex;\n  flex-direction: column;\n  flex: 1;\n  min-width: 0;\n}\n\n.chat-status-label {\n  font-size: 10.5px;\n  color: var(--text-muted);\n  font-weight: 500;\n}\n\n.chat-status-name {\n  font-size: 13.5px;\n  font-weight: 600;\n  color: var(--text-main);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.chat-status-dot {\n  width: 8px;\n  height: 8px;\n  border-radius: 50%;\n  background-color: #eab308;\n  flex-shrink: 0;\n  box-shadow: 0 0 0 2px var(--bg-card);\n}\n\n.chat-status-dot.active {\n  background-color: var(--primary);\n  box-shadow: 0 0 6px var(--primary);\n}\n\n/* Section Cards */\n.section-card {\n  background-color: var(--bg-card);\n  border: 1px solid var(--border-color);\n  border-radius: var(--radius-md);\n  padding: 12px;\n  box-shadow: var(--shadow-sm);\n}\n\n.section-header-compact {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  margin-bottom: 10px;\n}\n\n.section-title {\n  font-size: 12.5px;\n  font-weight: 700;\n  color: var(--text-main);\n}\n\n.section-hint {\n  font-size: 10.5px;\n  color: var(--text-muted);\n}\n\n/* Media Grid */\n.media-grid {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 8px;\n}\n\n.media-chip {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  background: var(--chip-bg);\n  border: 1px solid var(--chip-border);\n  border-radius: var(--radius-sm);\n  padding: 8px 10px;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n\n.media-chip input[type="checkbox"] {\n  display: none;\n}\n\n.chip-content {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n}\n\n.chip-icon {\n  font-size: 14px;\n}\n\n.chip-label {\n  font-size: 12px;\n  font-weight: 500;\n  color: var(--chip-text);\n}\n\n.chip-check {\n  font-size: 11px;\n  font-weight: 700;\n  color: transparent;\n  width: 18px;\n  height: 18px;\n  border-radius: 4px;\n  border: 1.5px solid var(--chip-border);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  transition: all 0.15s ease;\n}\n\n.media-chip:has(input:checked) {\n  background: var(--primary-bg);\n  border-color: var(--primary);\n}\n\n.media-chip:has(input:checked) .chip-label {\n  color: var(--primary);\n  font-weight: 600;\n}\n\n.media-chip:has(input:checked) .chip-check {\n  background: var(--primary);\n  border-color: var(--primary);\n  color: #ffffff;\n}\n\n/* Date Range Section */\n.date-section-card {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.date-summary-tag {\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--primary);\n  background: var(--primary-bg);\n  padding: 2px 8px;\n  border-radius: 12px;\n  border: 1px solid rgba(0, 168, 132, 0.25);\n}\n\n/* Preset Pills (4 requested options) */\n.date-preset-pills {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 5px;\n  background: var(--bg-card-subtle);\n  padding: 4px;\n  border-radius: 8px;\n  border: 1px solid var(--border-color);\n}\n\n.preset-pill {\n  padding: 6px 2px;\n  font-size: 10.5px;\n  font-weight: 600;\n  text-align: center;\n  border: none;\n  background: transparent;\n  color: var(--pill-text);\n  border-radius: 6px;\n  cursor: pointer;\n  transition: all 0.15s ease;\n  white-space: nowrap;\n}\n\n.preset-pill:hover:not(.active) {\n  background: rgba(0, 168, 132, 0.08);\n  color: var(--primary);\n}\n\n.preset-pill.active {\n  background: var(--pill-active-bg);\n  color: var(--pill-active-text);\n  box-shadow: 0 1px 4px rgba(0, 168, 132, 0.35);\n}\n\n/* Custom Clickable Date Trigger Box */\n.custom-date-trigger {\n  display: flex;\n  align-items: center;\n  background: var(--bg-card-subtle);\n  border: 1px solid var(--border-color);\n  border-radius: var(--radius-sm);\n  padding: 8px 12px;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n\n.custom-date-trigger:hover {\n  border-color: var(--primary);\n  background: var(--primary-bg);\n}\n\n.date-trigger-side {\n  flex: 1;\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n\n.trigger-label {\n  font-size: 10px;\n  color: var(--text-muted);\n  font-weight: 600;\n}\n\n.trigger-value {\n  font-size: 12px;\n  font-weight: 700;\n  color: var(--text-main);\n}\n\n.trigger-arrow {\n  padding: 0 10px;\n  color: var(--text-muted);\n  font-size: 14px;\n  font-weight: 700;\n}\n\n.trigger-icon-box {\n  width: 28px;\n  height: 28px;\n  border-radius: 6px;\n  background: var(--primary-bg);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n}\n\n.trigger-cal-svg {\n  width: 16px;\n  height: 16px;\n  color: var(--primary);\n}\n\n/* Embedded WhatsApp-styled Custom Calendar Panel */\n.custom-calendar-panel {\n  background: var(--bg-input);\n  border: 1px solid var(--border-color);\n  border-radius: var(--radius-md);\n  padding: 12px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  animation: fadeIn 0.2s ease;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);\n}\n\n.cal-nav-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n\n.cal-month-title {\n  font-size: 13px;\n  font-weight: 700;\n  color: var(--text-main);\n}\n\n.cal-nav-btn {\n  width: 28px;\n  height: 28px;\n  border-radius: 6px;\n  background: var(--bg-card-subtle);\n  border: 1px solid var(--border-color);\n  color: var(--text-main);\n  font-size: 16px;\n  font-weight: 700;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n\n.cal-nav-btn:hover {\n  background: var(--primary);\n  color: #ffffff;\n  border-color: var(--primary);\n}\n\n.cal-weekdays {\n  display: grid;\n  grid-template-columns: repeat(7, 1fr);\n  text-align: center;\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--text-muted);\n  padding-bottom: 4px;\n  border-bottom: 1px solid var(--border-color);\n}\n\n.cal-days-grid {\n  display: grid;\n  grid-template-columns: repeat(7, 1fr);\n  gap: 2px;\n}\n\n.cal-day-cell {\n  height: 32px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--text-main);\n  border-radius: 6px;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n\n.cal-day-cell:hover:not(.disabled) {\n  background: var(--primary-bg);\n  color: var(--primary);\n}\n\n.cal-day-cell.other-month {\n  color: var(--text-muted);\n  opacity: 0.35;\n}\n\n.cal-day-cell.today {\n  border: 1px solid var(--primary);\n}\n\n.cal-day-cell.range-start,\n.cal-day-cell.range-end {\n  background: var(--primary) !important;\n  color: #ffffff !important;\n  font-weight: 700;\n}\n\n.cal-day-cell.in-range {\n  background: var(--cal-range-bg);\n  color: var(--primary);\n  border-radius: 0;\n}\n\n.cal-footer {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding-top: 6px;\n  border-top: 1px solid var(--border-color);\n}\n\n.cal-hint-text {\n  font-size: 11px;\n  color: var(--text-muted);\n}\n\n.cal-close-btn {\n  background: var(--bg-card-subtle);\n  border: 1px solid var(--border-color);\n  color: var(--text-main);\n  padding: 4px 10px;\n  border-radius: 6px;\n  font-size: 11.5px;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}\n\n.cal-close-btn:hover {\n  background: var(--primary);\n  color: #ffffff;\n  border-color: var(--primary);\n}\n\n/* Progress Card */\n.progress-card {\n  background-color: var(--bg-card);\n  border: 1px solid var(--border-color);\n  border-radius: var(--radius-md);\n  padding: 12px;\n  box-shadow: var(--shadow-sm);\n}\n\n.progress-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  margin-bottom: 8px;\n}\n\n.progress-title {\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--text-main);\n}\n\n.progress-percent {\n  font-size: 13px;\n  font-weight: 700;\n  color: var(--primary);\n}\n\n.progress-bar-bg {\n  background-color: var(--bg-card-subtle);\n  border-radius: 6px;\n  height: 8px;\n  overflow: hidden;\n  margin-bottom: 6px;\n  border: 1px solid var(--border-color);\n}\n\n.progress-bar-fill {\n  background: linear-gradient(90deg, #008f6f, #00a884);\n  height: 100%;\n  border-radius: 6px;\n  transition: width 0.2s ease;\n}\n\n.progress-subtext {\n  font-size: 11px;\n  color: var(--text-muted);\n}\n\n/* Alerts */\n.alert-box {\n  padding: 10px 12px;\n  border-radius: var(--radius-sm);\n  font-size: 12px;\n  line-height: 1.4;\n  animation: fadeIn 0.2s ease;\n}\n\n@keyframes fadeIn {\n  from { opacity: 0; transform: translateY(-3px); }\n  to { opacity: 1; transform: translateY(0); }\n}\n\n.alert-box.info {\n  background: var(--primary-bg);\n  color: var(--primary);\n  border: 1px solid rgba(0, 168, 132, 0.3);\n}\n\n.alert-box.error {\n  background: var(--danger-bg);\n  color: var(--danger);\n  border: 1px solid rgba(234, 67, 53, 0.3);\n}\n\n/* Action Buttons */\n.action-buttons {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.btn-primary {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  background: linear-gradient(135deg, #00a884, #008f6f);\n  color: #ffffff;\n  border: none;\n  border-radius: var(--radius-sm);\n  padding: 12px 18px;\n  font-size: 14px;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 3px 8px rgba(0, 168, 132, 0.35);\n  transition: all 0.2s ease;\n}\n\n.btn-primary:hover:not(:disabled) {\n  background: linear-gradient(135deg, #02b690, #009977);\n  box-shadow: 0 4px 12px rgba(0, 168, 132, 0.45);\n  transform: translateY(-1px);\n}\n\n.btn-primary:active:not(:disabled) {\n  transform: translateY(0);\n}\n\n.btn-primary:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n  transform: none;\n  box-shadow: none;\n}\n\n.btn-danger {\n  background-color: var(--danger-bg);\n  color: var(--danger);\n  border: 1px solid rgba(234, 67, 53, 0.3);\n  border-radius: var(--radius-sm);\n  padding: 10px 14px;\n  font-size: 13px;\n  font-weight: 600;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n\n.btn-danger:hover {\n  background-color: var(--danger);\n  color: #ffffff;\n}\n\n.btn-icon {\n  width: 17px;\n  height: 17px;\n}\n\n/* Buy Me A Coffee Official Button Styling */\n.bmc-container {\n  display: flex;\n  justify-content: center;\n  padding-top: 4px;\n}\n\n.bmc-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  background-color: #FFDD00 !important;\n  color: #000000 !important;\n  border: 1px solid #000000 !important;\n  padding: 7px 18px !important;\n  border-radius: 8px !important;\n  font-family: \'Cookie\', cursive, -apple-system, BlinkMacSystemFont, sans-serif !important;\n  font-size: 16px !important;\n  font-weight: 700 !important;\n  text-decoration: none !important;\n  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15) !important;\n  transition: all 0.2s ease !important;\n  cursor: pointer !important;\n  width: 100%;\n  text-align: center;\n}\n\n.bmc-btn:hover {\n  background-color: #ffea4c !important;\n  transform: translateY(-1px) !important;\n  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25) !important;\n}\n\n.bmc-btn:active {\n  transform: translateY(0) !important;\n}\n\n.bmc-icon {\n  font-size: 18px !important;\n  line-height: 1 !important;\n}\n\n.bmc-text {\n  letter-spacing: 0.3px !important;\n}\n\n\n/* In-Chat Scope Settings Styling */\n.scope-select-wrapper {\n  margin-top: 4px;\n}\n\n.styled-scope-select {\n  width: 100%;\n  background-color: var(--bg-card-subtle);\n  color: var(--text-main);\n  border: 1px solid var(--border-color);\n  border-radius: var(--radius-sm);\n  padding: 8px 12px;\n  font-size: 12.5px;\n  font-weight: 600;\n  outline: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n\n.styled-scope-select:focus {\n  border-color: var(--primary);\n  box-shadow: 0 0 0 2px var(--primary-glow);\n}\n\n.styled-scope-select option {\n  background-color: var(--bg-card);\n  color: var(--text-main);\n}\n\n/* Header Actions & Settings Popover */\n.header-actions {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.header-icon-btn {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 28px;\n  height: 28px;\n  background: var(--bg-card);\n  border: 1px solid var(--border-color);\n  border-radius: 50%;\n  color: var(--text-muted);\n  cursor: pointer;\n  transition: all 0.2s ease;\n  box-shadow: var(--shadow-sm);\n  padding: 0;\n  outline: none;\n}\n\n.header-icon-btn:hover,\n.header-icon-btn.active {\n  background: var(--primary-bg);\n  border-color: var(--primary);\n  color: var(--primary);\n  transform: rotate(30deg);\n}\n\n.header-gear-svg {\n  width: 15px;\n  height: 15px;\n  stroke: currentColor;\n}\n\n.settings-popover {\n  position: absolute;\n  top: 48px;\n  left: 12px;\n  right: 12px;\n  background: var(--bg-card);\n  border: 1px solid var(--border-focus);\n  border-radius: var(--radius-md);\n  padding: 12px 14px;\n  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);\n  z-index: 200;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  animation: popoverFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);\n}\n\n@keyframes popoverFadeIn {\n  from {\n    opacity: 0;\n    transform: translateY(-6px);\n  }\n  to {\n    opacity: 1;\n    transform: translateY(0);\n  }\n}\n\n.settings-popover-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n\n.settings-popover-title {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 12px;\n  font-weight: 700;\n  color: var(--text-main);\n}\n\n.settings-popover-close {\n  background: transparent;\n  border: none;\n  color: var(--text-muted);\n  font-size: 14px;\n  cursor: pointer;\n  padding: 2px 6px;\n  border-radius: 4px;\n  line-height: 1;\n}\n\n.settings-popover-close:hover {\n  background: rgba(234, 67, 53, 0.15);\n  color: #ea4335;\n}\n\n\n\n  .wpp-modal-backdrop {\n    position: fixed;\n    inset: 0;\n    background: rgba(11, 20, 26, 0.7);\n    backdrop-filter: blur(4px);\n    -webkit-backdrop-filter: blur(4px);\n    z-index: 999999;\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    padding: 16px;\n    opacity: 0;\n    visibility: hidden;\n    transition: opacity 0.2s ease, visibility 0.2s ease;\n  }\n  .wpp-modal-backdrop.visible {\n    opacity: 1;\n    visibility: visible;\n  }\n  .wpp-modal-container {\n    background-color: var(--bg-app);\n    color: var(--text-main);\n    width: 100%;\n    max-width: 380px;\n    max-height: 90vh;\n    border-radius: 16px;\n    border: 1px solid var(--border-color);\n    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);\n    display: flex;\n    flex-direction: column;\n    overflow: hidden;\n    position: relative;\n    transform: scale(0.94);\n    transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);\n    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;\n    font-size: 13px;\n    line-height: 1.4;\n    user-select: none;\n  }\n  .wpp-modal-backdrop.visible .wpp-modal-container {\n    transform: scale(1);\n  }\n  .wpp-modal-scrollable {\n    overflow-y: auto;\n    padding: 12px;\n    display: flex;\n    flex-direction: column;\n    gap: 10px;\n    position: relative;\n    background-color: var(--bg-app);\n  }\n  .wpp-modal-scrollable::-webkit-scrollbar {\n    width: 6px;\n  }\n  .wpp-modal-scrollable::-webkit-scrollbar-thumb {\n    background: rgba(134, 150, 160, 0.3);\n    border-radius: 3px;\n  }\n  .wpp-modal-close-btn {\n    background: var(--bg-card-subtle);\n    border: 1px solid var(--border-color);\n    color: var(--text-muted);\n    width: 28px;\n    height: 28px;\n    border-radius: 50%;\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    cursor: pointer;\n    font-size: 15px;\n    line-height: 1;\n    transition: all 0.2s ease;\n    flex-shrink: 0;\n  }\n  .wpp-modal-close-btn:hover {\n    background: rgba(234, 67, 53, 0.18);\n    border-color: #ea4335;\n    color: #ea4335;\n    transform: scale(1.1);\n  }\n';

  function getI18n() {
    const dict = global.WPP_I18N || {};
    return dict[currentLang] || dict.en || {};
  }

  function detectTheme() {
    if (document.body.classList.contains('dark') || document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    if (document.body.classList.contains('light') || document.documentElement.classList.contains('light')) {
      return 'light';
    }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'dark';
  }

  function initModalDom() {
    if (hostEl) return;

    hostEl = document.createElement('div');
    hostEl.id = 'wppSettingsModalHost';
    document.body.appendChild(hostEl);

    shadowRoot = hostEl.attachShadow({ mode: 'open' });

    // Inject CSS
    const styleEl = document.createElement('style');
    styleEl.textContent = CSS_STYLES;
    shadowRoot.appendChild(styleEl);

    // Modal DOM
    const overlayEl = document.createElement('div');
    overlayEl.className = 'wpp-modal-backdrop';
    overlayEl.id = 'modalBackdrop';
    overlayEl.innerHTML = `
      <div class="wpp-modal-container" id="modalCard">
        <div class="wpp-modal-scrollable app-container">
          <!-- Header -->
          <header class="app-header">
            <div class="logo-title">
              <div class="wpp-logo-wrapper">
                <svg class="wpp-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-5.46-4.45-9.92-9.91-9.92zm.03 16.75c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a7.86 7.86 0 0 1-1.2-4.17c0-4.37 3.56-7.93 7.94-7.93 4.38 0 7.94 3.56 7.94 7.93 0 4.38-3.56 7.93-7.89 7.93zm4.35-5.94c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.44-1.34-1.68-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.46-.4-.4-.54-.4h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2 0 1.18.86 2.32.98 2.48.12.16 1.7 2.6 4.12 3.64.58.25 1.03.4 1.38.51.58.18 1.1.16 1.52.1.46-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28z"/>
                </svg>
              </div>
              <div class="header-text">
                <span class="app-name" id="i18n_appName">مُحمِّل وسائط واتساب</span>
                <span class="app-version" id="i18n_liteBadge">v1.0 (Lite)</span>
              </div>
            </div>

            <!-- Header Actions: Language, Settings, Close -->
            <div class="header-actions">
              <div class="lang-selector-wrapper">
                <span class="lang-globe-icon">🌐</span>
                <select id="langSelect" class="lang-select" title="Change Language / تغيير اللغة">
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                  <option value="es">Español</option>
                  <option value="pt">Português (BR)</option>
                  <option value="hi">हिन्दी</option>
                  <option value="fil">Filipino</option>
                  <option value="id">Indonesia</option>
                  <option value="tr">Türkçe</option>
                  <option value="fr">Français</option>
                  <option value="de">Deutsch</option>
                  <option value="it">Italiano</option>
                  <option value="ru">Русский</option>
                  <option value="zh">简体中文</option>
                  <option value="ja">日本語</option>
                  <option value="ko">한국어</option>
                  <option value="ur">اردو</option>
                  <option value="fa">فارسی</option>
                </select>
              </div>

              <!-- Settings Gear Button in Header -->
              <button type="button" class="header-icon-btn" id="headerSettingsBtn" title="In-Chat Settings / إعدادات زر الشات">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="header-gear-svg">
                  <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z"/>
                </svg>
              </button>

              <!-- Close Button -->
              <button type="button" class="wpp-modal-close-btn" id="modalCloseBtn" title="Close / إغلاق">✕</button>
            </div>
          </header>

          <!-- In-Chat Quick Scope Settings Popover (Floats without expanding page height) -->
          <div class="settings-popover" id="settingsPopover" style="display: none;">
            <div class="settings-popover-header">
              <span class="settings-popover-title">
                <span>⚙️</span>
                <span id="i18n_settingsTitle">إعدادات الزر السريع في الشات</span>
              </span>
              <button type="button" class="settings-popover-close" id="settingsPopoverClose">✕</button>
            </div>
            <div class="scope-select-wrapper">
              <select id="quickScopeSelect" class="styled-scope-select">
                <option value="today" id="opt_today">اليوم فقط</option>
                <option value="2days" id="opt_2days">آخر يومين (مع اليوم)</option>
                <option value="3days" id="opt_3days">آخر 3 أيام (مع اليوم)</option>
                <option value="7days" id="opt_7days">أسبوع (مع اليوم)</option>
              </select>
            </div>
            <span class="section-hint" id="i18n_settingsHint">يحدد ما سيقوم زر الشات السريع بتحميله بنقرة واحدة</span>
          </div>

          <!-- Active Chat Card -->
          <div class="chat-status-card" id="chatStatusCard">
            <div class="chat-avatar" id="chatAvatar">
              <svg viewBox="0 0 24 24" fill="currentColor" class="chat-avatar-svg">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            <div class="chat-status-info">
              <span class="chat-status-label" id="i18n_chatLabel">المحادثة النشطة</span>
              <span class="chat-status-name" id="chatName">جاري التحقق من واتساب...</span>
            </div>
            <div class="chat-status-dot" id="chatStatusDot"></div>
          </div>

          <!-- Media Types Selection -->
          <div class="section-card">
            <div class="section-header-compact">
              <span class="section-title" id="i18n_mediaTypes">نوع الوسائط</span>
              <span class="section-hint" id="i18n_mediaHint">الصور والمستندات محددة افتراضياً</span>
            </div>
            <div class="media-grid">
              <label class="media-chip">
                <input type="checkbox" id="type_image" checked>
                <span class="chip-content">
                  <span class="chip-icon">🖼️</span>
                  <span class="chip-label" id="i18n_images">الصور</span>
                </span>
                <span class="chip-check">✓</span>
              </label>
              <label class="media-chip">
                <input type="checkbox" id="type_document" checked>
                <span class="chip-content">
                  <span class="chip-icon">📄</span>
                  <span class="chip-label" id="i18n_documents">المستندات</span>
                </span>
                <span class="chip-check">✓</span>
              </label>
              <label class="media-chip">
                <input type="checkbox" id="type_video">
                <span class="chip-content">
                  <span class="chip-icon">🎥</span>
                  <span class="chip-label" id="i18n_videos">الفيديوهات</span>
                </span>
                <span class="chip-check">✓</span>
              </label>
              <label class="media-chip">
                <input type="checkbox" id="type_audio">
                <span class="chip-content">
                  <span class="chip-icon">🎵</span>
                  <span class="chip-label" id="i18n_audio">الصوت</span>
                </span>
                <span class="chip-check">✓</span>
              </label>
              <label class="media-chip">
                <input type="checkbox" id="type_ptt">
                <span class="chip-content">
                  <span class="chip-icon">🎙️</span>
                  <span class="chip-label" id="i18n_ptt">تسجيل صوتي</span>
                </span>
                <span class="chip-check">✓</span>
              </label>
              <label class="media-chip">
                <input type="checkbox" id="type_sticker">
                <span class="chip-content">
                  <span class="chip-icon">🏷️</span>
                  <span class="chip-label" id="i18n_stickers">الملصقات</span>
                </span>
                <span class="chip-check">✓</span>
              </label>
            </div>
          </div>

          <!-- Date Range Section with Custom WhatsApp-style Calendar -->
          <div class="section-card date-section-card">
            <div class="section-header-compact">
              <span class="section-title" id="i18n_dateRange">نطاق التاريخ</span>
              <span class="date-summary-tag" id="dateSummaryTag">اليوم فقط</span>
            </div>

            <!-- Quick Preset Pills -->
            <div class="date-preset-pills">
              <button type="button" class="preset-pill active" data-preset="today" id="pill_today">اليوم</button>
              <button type="button" class="preset-pill" data-preset="yesterday" id="pill_yesterday">أمس</button>
              <button type="button" class="preset-pill" data-preset="todayAndYesterday" id="pill_todayAndYesterday">اليوم وأمس</button>
              <button type="button" class="preset-pill" data-preset="last7" id="pill_last7">آخر 7 أيام</button>
            </div>

            <!-- Custom Date Trigger -->
            <div class="custom-date-trigger" id="customDateTrigger" title="انقر لتغيير التاريخ">
              <div class="date-trigger-side">
                <span class="trigger-label" id="i18n_from">من</span>
                <span class="trigger-value" id="startDateDisplay">...</span>
              </div>
              <div class="trigger-arrow">←</div>
              <div class="date-trigger-side">
                <span class="trigger-label" id="i18n_to">إلى</span>
                <span class="trigger-value" id="endDateDisplay">...</span>
              </div>
              <div class="trigger-icon-box">
                <svg viewBox="0 0 24 24" fill="currentColor" class="trigger-cal-svg">
                  <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM7 11h5v5H7z"/>
                </svg>
              </div>
            </div>

            <!-- Embedded Custom Calendar Panel -->
            <div class="custom-calendar-panel" id="calendarPanel" style="display: none;">
              <div class="cal-nav-header">
                <button type="button" class="cal-nav-btn" id="calPrevMonth" title="Previous">›</button>
                <span class="cal-month-title" id="calMonthTitle">...</span>
                <button type="button" class="cal-nav-btn" id="calNextMonth" title="Next">‹</button>
              </div>
              <div class="cal-weekdays" id="calWeekdaysRow"></div>
              <div class="cal-days-grid" id="calDaysGrid"></div>
              <div class="cal-footer">
                <span class="cal-hint-text" id="calHintText">...</span>
                <button type="button" class="cal-close-btn" id="calCloseBtn">إغلاق</button>
              </div>
            </div>
          </div>

          <!-- Progress / Status Box -->
          <div class="progress-card" id="progressCard" style="display: none;">
            <div class="progress-header">
              <span class="progress-title" id="progressStatusText">جاري التجهيز...</span>
              <span class="progress-percent" id="progressPercentText">0%</span>
            </div>
            <div class="progress-bar-bg">
              <div class="progress-bar-fill" id="progressBarFill" style="width: 0%;"></div>
            </div>
            <div class="progress-subtext" id="progressSubText">0 / 0</div>
          </div>

          <!-- Alert Box -->
          <div class="alert-box" id="alertBox" style="display: none;"></div>

          <!-- Actions -->
          <div class="action-buttons">
            <button class="btn-primary" id="btnDownload">
              <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
              </svg>
              <span id="i18n_btnDownload">تحميل الوسائط (ZIP)</span>
            </button>
            <button class="btn-danger" id="btnStop" style="display: none;">
              <span id="i18n_btnStop">إيقاف التحميل</span>
            </button>
          </div>

          <!-- Buy Me A Coffee Button -->
          <div class="bmc-container">
            <a href="https://buymeacoffee.com/ksa402" target="_blank" rel="noopener noreferrer" class="bmc-btn" id="bmcBtn" title="Support the developer!">
              <span class="bmc-icon">☕</span>
              <span class="bmc-text">Buy me a coffee</span>
            </a>
          </div>
        </div>
      </div>
    `;

    shadowRoot.appendChild(overlayEl);
    wireEventListeners();
  }

  function wireEventListeners() {
    const backdrop = shadowRoot.getElementById('modalBackdrop');
    const card = shadowRoot.getElementById('modalCard');
    const closeBtn = shadowRoot.getElementById('modalCloseBtn');
    const langSelect = shadowRoot.getElementById('langSelect');
    const headerSettingsBtn = shadowRoot.getElementById('headerSettingsBtn');
    const settingsPopover = shadowRoot.getElementById('settingsPopover');
    const settingsPopoverClose = shadowRoot.getElementById('settingsPopoverClose');
    const quickScopeSelect = shadowRoot.getElementById('quickScopeSelect');
    const customDateTrigger = shadowRoot.getElementById('customDateTrigger');
    const calendarPanel = shadowRoot.getElementById('calendarPanel');
    const calCloseBtn = shadowRoot.getElementById('calCloseBtn');
    const calPrevMonth = shadowRoot.getElementById('calPrevMonth');
    const calNextMonth = shadowRoot.getElementById('calNextMonth');
    const btnDownload = shadowRoot.getElementById('btnDownload');
    const btnStop = shadowRoot.getElementById('btnStop');
    const presetPills = shadowRoot.querySelectorAll('.preset-pill');

    // Close listeners
    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal();
    });
    card.addEventListener('click', function (e) {
      e.stopPropagation();
    });

    // Language selector
    langSelect.addEventListener('change', function () {
      applyLanguage(langSelect.value);
    });

    // Header Settings Popover toggle
    if (headerSettingsBtn && settingsPopover) {
      headerSettingsBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const isVisible = settingsPopover.style.display !== 'none';
        settingsPopover.style.display = isVisible ? 'none' : 'flex';
        headerSettingsBtn.classList.toggle('active', !isVisible);
        if (calendarPanel) calendarPanel.style.display = 'none';
      });

      if (settingsPopoverClose) {
        settingsPopoverClose.addEventListener('click', function (e) {
          e.stopPropagation();
          settingsPopover.style.display = 'none';
          headerSettingsBtn.classList.remove('active');
        });
      }

      settingsPopover.addEventListener('click', function (e) {
        e.stopPropagation();
      });

      card.addEventListener('click', function (e) {
        if (settingsPopover.style.display !== 'none') {
          if (!settingsPopover.contains(e.target) && !headerSettingsBtn.contains(e.target)) {
            settingsPopover.style.display = 'none';
            headerSettingsBtn.classList.remove('active');
          }
        }
      });
    }

    // Scope selector
    try {
      activeScope = localStorage.getItem('wpp_popup_scope') || 'today';
    } catch (e) {}
    quickScopeSelect.value = activeScope;
    quickScopeSelect.addEventListener('change', function () {
      activeScope = quickScopeSelect.value;
      try {
        localStorage.setItem('wpp_popup_scope', activeScope);
      } catch (e) {}
      if (typeof global.WPP_MODAL.onScopeChanged === 'function') {
        global.WPP_MODAL.onScopeChanged(activeScope);
      }
    });

    // Preset pills
    presetPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        applyPreset(pill.dataset.preset);
      });
    });

    // Calendar Toggle
    customDateTrigger.addEventListener('click', function (e) {
      e.stopPropagation();
      const isVisible = calendarPanel.style.display !== 'none';
      calendarPanel.style.display = isVisible ? 'none' : 'flex';
      if (!isVisible) {
        if (settingsPopover) settingsPopover.style.display = 'none';
        renderCalendar();
      }
    });

    calCloseBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      calendarPanel.style.display = 'none';
      selectingStep = 0;
    });

    calPrevMonth.addEventListener('click', function (e) {
      e.stopPropagation();
      viewMonth--;
      if (viewMonth < 0) {
        viewMonth = 11;
        viewYear--;
      }
      renderCalendar();
    });

    calNextMonth.addEventListener('click', function (e) {
      e.stopPropagation();
      viewMonth++;
      if (viewMonth > 11) {
        viewMonth = 0;
        viewYear++;
      }
      renderCalendar();
    });

    // Download Actions
    btnDownload.addEventListener('click', handleDownload);
    btnStop.addEventListener('click', handleStop);

    // Load & Persist Media Types
    try {
      const savedTypes = localStorage.getItem('wpp_media_types');
      if (savedTypes) {
        const parsed = JSON.parse(savedTypes);
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.image === 'boolean')
            shadowRoot.getElementById('type_image').checked = parsed.image;
          if (typeof parsed.document === 'boolean')
            shadowRoot.getElementById('type_document').checked = parsed.document;
          if (typeof parsed.video === 'boolean')
            shadowRoot.getElementById('type_video').checked = parsed.video;
          if (typeof parsed.audio === 'boolean')
            shadowRoot.getElementById('type_audio').checked = parsed.audio;
          if (typeof parsed.ptt === 'boolean') shadowRoot.getElementById('type_ptt').checked = parsed.ptt;
          if (typeof parsed.sticker === 'boolean')
            shadowRoot.getElementById('type_sticker').checked = parsed.sticker;
        }
      }
    } catch (e) {}

    shadowRoot.querySelectorAll('.media-chip input[type="checkbox"]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        const currentTypes = {
          image: shadowRoot.getElementById('type_image').checked,
          document: shadowRoot.getElementById('type_document').checked,
          video: shadowRoot.getElementById('type_video').checked,
          audio: shadowRoot.getElementById('type_audio').checked,
          ptt: shadowRoot.getElementById('type_ptt').checked,
          sticker: shadowRoot.getElementById('type_sticker').checked,
        };
        try {
          localStorage.setItem('wpp_media_types', JSON.stringify(currentTypes));
        } catch (e) {}
      });
    });

    // Initial setups
    currentLang = global.WPP_DETECT_LANG ? global.WPP_DETECT_LANG() : 'en';
    applyLanguage(currentLang);
    applyPreset('today');
  }

  function applyLanguage(lang) {
    const dict = global.WPP_I18N || {};
    if (!dict[lang]) lang = 'en';
    currentLang = lang;
    try {
      localStorage.setItem('wpp_lite_lang', lang);
    } catch (e) {}

    const t = dict[lang];
    const card = shadowRoot.getElementById('modalCard');
    if (card) {
      card.dir = t.dir || 'ltr';
      card.lang = lang;
    }

    const langSelect = shadowRoot.getElementById('langSelect');
    if (langSelect) langSelect.value = lang;

    // Update text elements
    const map = {
      i18n_appName: t.appName,
      i18n_liteBadge: t.liteBadge,
      i18n_chatLabel: t.chatLabel,
      i18n_mediaTypes: t.mediaTypes,
      i18n_mediaHint: t.mediaHint,
      i18n_images: t.images,
      i18n_documents: t.documents,
      i18n_videos: t.videos,
      i18n_audio: t.audio,
      i18n_ptt: t.ptt,
      i18n_stickers: t.stickers,
      i18n_dateRange: t.dateRange,
      i18n_from: t.from,
      i18n_to: t.to,
      i18n_btnDownload: t.btnDownload,
      i18n_btnStop: t.btnStop,
      pill_today: t.today,
      pill_yesterday: t.yesterday,
      pill_todayAndYesterday: t.todayAndYesterday,
      pill_last7: t.last7,
      calCloseBtn: t.calClose,
      i18n_settingsTitle: t.settingsTitle,
      i18n_settingsHint: t.settingsHint,
      opt_today: t.scope_today,
      opt_2days: t.scope_2days,
      opt_3days: t.scope_3days,
      opt_7days: t.scope_7days,
    };

    for (let id in map) {
      const el = shadowRoot.getElementById(id);
      if (el && map[id]) el.textContent = map[id];
    }

    const bmcText = shadowRoot.querySelector('.bmc-text');
    if (bmcText) bmcText.textContent = t.bmcText || 'Buy me a coffee';

    updateDisplay();
    renderCalendar();

    if (typeof global.WPP_MODAL.onLanguageChanged === 'function') {
      global.WPP_MODAL.onLanguageChanged(lang);
    }
  }

  function applyPreset(preset) {
    currentPreset = preset;
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const pills = shadowRoot.querySelectorAll('.preset-pill');
    pills.forEach(function (p) {
      p.classList.toggle('active', p.dataset.preset === preset);
    });

    switch (preset) {
      case 'today': {
        selectedStartDate = new Date(now);
        selectedEndDate = new Date(now);
        break;
      }
      case 'yesterday': {
        const y = new Date(now);
        y.setDate(now.getDate() - 1);
        selectedStartDate = y;
        selectedEndDate = new Date(y);
        break;
      }
      case 'todayAndYesterday': {
        const y = new Date(now);
        y.setDate(now.getDate() - 1);
        selectedStartDate = y;
        selectedEndDate = new Date(now);
        break;
      }
      case 'last7': {
        const past = new Date(now);
        past.setDate(now.getDate() - 6);
        selectedStartDate = past;
        selectedEndDate = new Date(now);
        break;
      }
    }

    viewMonth = selectedEndDate.getMonth();
    viewYear = selectedEndDate.getFullYear();
    selectingStep = 0;
    const calPanel = shadowRoot.getElementById('calendarPanel');
    if (calPanel) calPanel.style.display = 'none';

    updateDisplay();
    renderCalendar();
  }

  function formatDateInLang(d) {
    const t = getI18n();
    const months = t.months || [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    const month = months[d.getMonth()];
    if (t.dir === 'rtl') {
      return d.getDate() + ' ' + month + ' ' + d.getFullYear();
    } else {
      return month + ' ' + d.getDate() + ', ' + d.getFullYear();
    }
  }

  function isSameDay(d1, d2) {
    if (!d1 || !d2) return false;
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }

  function updateDisplay() {
    const t = getI18n();
    const startEl = shadowRoot.getElementById('startDateDisplay');
    const endEl = shadowRoot.getElementById('endDateDisplay');
    if (startEl) startEl.textContent = formatDateInLang(selectedStartDate);
    if (endEl) endEl.textContent = formatDateInLang(selectedEndDate);

    const summaryTag = shadowRoot.getElementById('dateSummaryTag');
    if (summaryTag) {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);

      if (isSameDay(selectedStartDate, selectedEndDate)) {
        if (isSameDay(selectedStartDate, now)) {
          summaryTag.textContent = t.todayOnly;
        } else if (isSameDay(selectedStartDate, yesterday)) {
          summaryTag.textContent = t.yesterdayOnly;
        } else {
          summaryTag.textContent = formatDateInLang(selectedStartDate);
        }
      } else {
        if (isSameDay(selectedStartDate, yesterday) && isSameDay(selectedEndDate, now)) {
          summaryTag.textContent = t.todayAndYesterday;
        } else {
          const diffDays = Math.round((selectedEndDate - selectedStartDate) / (1000 * 60 * 60 * 24)) + 1;
          summaryTag.textContent = diffDays + ' ' + (t.daysCount || 'days');
        }
      }
    }
  }

  function renderCalendar() {
    const t = getI18n();
    const calMonthTitle = shadowRoot.getElementById('calMonthTitle');
    const calWeekdaysRow = shadowRoot.getElementById('calWeekdaysRow');
    const calDaysGrid = shadowRoot.getElementById('calDaysGrid');
    const calHintText = shadowRoot.getElementById('calHintText');
    if (!calMonthTitle || !calWeekdaysRow || !calDaysGrid) return;

    const months = t.months || [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    const weekdays = t.weekdays || ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    calMonthTitle.textContent = (months[viewMonth] || '') + ' ' + viewYear;

    calWeekdaysRow.innerHTML = '';
    weekdays.forEach(function (day) {
      const d = document.createElement('div');
      d.className = 'cal-weekday';
      d.textContent = day;
      calWeekdaysRow.appendChild(d);
    });

    if (calHintText) {
      if (selectingStep === 0) {
        calHintText.textContent = t.calHintStart;
      } else {
        calHintText.textContent = t.calHintEnd;
      }
    }

    calDaysGrid.innerHTML = '';

    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const cell = document.createElement('div');
      cell.className = 'cal-day-cell other-month';
      cell.textContent = prevMonthDays - i;
      calDaysGrid.appendChild(cell);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startNorm = new Date(selectedStartDate);
    startNorm.setHours(0, 0, 0, 0);
    const endNorm = new Date(selectedEndDate);
    endNorm.setHours(0, 0, 0, 0);

    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(viewYear, viewMonth, day);
      cellDate.setHours(0, 0, 0, 0);

      const cell = document.createElement('div');
      cell.className = 'cal-day-cell';
      cell.textContent = day;

      if (isSameDay(cellDate, today)) {
        cell.classList.add('today');
      }

      if (isSameDay(cellDate, startNorm)) {
        cell.classList.add('range-start');
      }
      if (isSameDay(cellDate, endNorm)) {
        cell.classList.add('range-end');
      }
      if (cellDate > startNorm && cellDate < endNorm) {
        cell.classList.add('in-range');
      }

      cell.addEventListener('click', function (e) {
        e.stopPropagation();
        handleDayClick(cellDate);
      });

      calDaysGrid.appendChild(cell);
    }

    const totalCells = firstDayIndex + daysInMonth;
    const remaining = 7 - (totalCells % 7);
    if (remaining < 7) {
      for (let i = 1; i <= remaining; i++) {
        const cell = document.createElement('div');
        cell.className = 'cal-day-cell other-month';
        cell.textContent = i;
        calDaysGrid.appendChild(cell);
      }
    }
  }

  function handleDayClick(date) {
    const t = getI18n();
    const calHintText = shadowRoot.getElementById('calHintText');
    const calPanel = shadowRoot.getElementById('calendarPanel');

    // Deselect pills
    shadowRoot.querySelectorAll('.preset-pill').forEach(function (p) {
      p.classList.remove('active');
    });

    if (selectingStep === 0) {
      selectedStartDate = new Date(date);
      selectedEndDate = new Date(date);
      selectingStep = 1;
      if (calHintText) calHintText.textContent = t.calHintEnd;
      updateDisplay();
      renderCalendar();
    } else {
      if (date < selectedStartDate) {
        selectedEndDate = new Date(selectedStartDate);
        selectedStartDate = new Date(date);
      } else {
        selectedEndDate = new Date(date);
      }
      selectingStep = 0;
      if (calHintText) calHintText.textContent = t.calHintDone;
      updateDisplay();
      renderCalendar();

      // Auto-close on end date selection!
      setTimeout(function () {
        if (calPanel) calPanel.style.display = 'none';
      }, 250);
    }
  }

  function setDownloadingState(running) {
    isDownloading = running;
    const btnDownload = shadowRoot.getElementById('btnDownload');
    const btnStop = shadowRoot.getElementById('btnStop');
    const progressCard = shadowRoot.getElementById('progressCard');
    const progressBarFill = shadowRoot.getElementById('progressBarFill');
    const progressPercentText = shadowRoot.getElementById('progressPercentText');
    const progressStatusText = shadowRoot.getElementById('progressStatusText');
    const progressSubText = shadowRoot.getElementById('progressSubText');

    if (running) {
      btnDownload.style.display = 'none';
      btnStop.style.display = 'block';
      progressCard.style.display = 'block';
      progressBarFill.style.width = '0%';
      progressPercentText.textContent = '0%';
      progressStatusText.textContent = '...';
      progressSubText.textContent = '';
      hideAlert();
    } else {
      btnDownload.style.display = 'flex';
      btnStop.style.display = 'none';
    }
  }

  function showAlert(msg, type) {
    type = type || 'info';
    const alertBox = shadowRoot.getElementById('alertBox');
    if (!alertBox) return;
    alertBox.textContent = msg;
    alertBox.className = 'alert-box ' + type;
    alertBox.style.display = 'block';
  }

  function hideAlert() {
    const alertBox = shadowRoot.getElementById('alertBox');
    if (alertBox) alertBox.style.display = 'none';
  }

  function handleDownload() {
    hideAlert();
    const t = getI18n();

    const types = {
      image: shadowRoot.getElementById('type_image').checked,
      document: shadowRoot.getElementById('type_document').checked,
      video: shadowRoot.getElementById('type_video').checked,
      audio: shadowRoot.getElementById('type_audio').checked,
      ptt: shadowRoot.getElementById('type_ptt').checked,
      sticker: shadowRoot.getElementById('type_sticker').checked,
    };

    if (!Object.values(types).some(Boolean)) {
      showAlert(t.selectOneType, 'error');
      return;
    }

    const start = new Date(selectedStartDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(selectedEndDate);
    end.setHours(23, 59, 59, 999);

    setDownloadingState(true);

    window.postMessage(
      {
        source: 'WPP_BRIDGE_CONTENT',
        action: 'START_DOWNLOAD',
        data: {
          types: types,
          startDate: start.getTime(),
          endDate: end.getTime(),
        },
      },
      '*',
    );
  }

  function handleStop() {
    const t = getI18n();
    const btnStop = shadowRoot.getElementById('btnStop');
    if (btnStop) {
      btnStop.disabled = true;
      btnStop.textContent = t.stopping;
    }

    window.postMessage(
      {
        source: 'WPP_BRIDGE_CONTENT',
        action: 'STOP_DOWNLOAD',
      },
      '*',
    );

    setTimeout(function () {
      if (btnStop) {
        btnStop.disabled = false;
        btnStop.textContent = t.btnStop;
      }
    }, 2000);
  }

  function openModal() {
    initModalDom();
    isOpen = true;
    const backdrop = shadowRoot.getElementById('modalBackdrop');
    backdrop.classList.add('visible');

    const card = shadowRoot.getElementById('modalCard');
    if (card) {
      const theme = detectTheme();
      card.classList.remove('dark', 'light');
      card.classList.add(theme);
    }

    // Query active chat from wa-bridge
    window.postMessage(
      {
        source: 'WPP_BRIDGE_CONTENT',
        action: 'GET_STATUS',
      },
      '*',
    );

    // Instant DOM fallback for active chat name
    try {
      const headerTitle = document.querySelector('#main header span[dir="auto"]');
      if (headerTitle && headerTitle.textContent) {
        updateChatStatus({ ready: true, hasChat: true, chatName: headerTitle.textContent });
      }
    } catch (e) {}
  }

  function closeModal() {
    if (!isOpen || !shadowRoot) return;
    isOpen = false;
    const backdrop = shadowRoot.getElementById('modalBackdrop');
    if (backdrop) backdrop.classList.remove('visible');
    const calPanel = shadowRoot.getElementById('calendarPanel');
    if (calPanel) calPanel.style.display = 'none';
    const settingsPopover = shadowRoot.getElementById('settingsPopover');
    if (settingsPopover) settingsPopover.style.display = 'none';
    const headerSettingsBtn = shadowRoot.getElementById('headerSettingsBtn');
    if (headerSettingsBtn) headerSettingsBtn.classList.remove('active');
  }

  function toggleModal() {
    if (isOpen) closeModal();
    else openModal();
  }

  function updateChatStatus(data) {
    if (!shadowRoot) return;
    const t = getI18n();
    const chatNameEl = shadowRoot.getElementById('chatName');
    const chatStatusDot = shadowRoot.getElementById('chatStatusDot');
    const btnDownload = shadowRoot.getElementById('btnDownload');
    if (!chatNameEl || !chatStatusDot || !btnDownload) return;

    if (!data.ready) {
      chatNameEl.textContent = data.message || t.checkingChat;
      chatStatusDot.className = 'chat-status-dot';
      btnDownload.disabled = true;
    } else if (!data.hasChat) {
      chatNameEl.textContent = t.noChat;
      chatStatusDot.className = 'chat-status-dot';
      btnDownload.disabled = true;
      activeChat = null;
    } else {
      chatNameEl.textContent = data.chatName || 'Chat';
      chatStatusDot.className = 'chat-status-dot active';
      activeChat = data;
      if (!isDownloading) btnDownload.disabled = false;
    }
  }

  function handlePageEvent(action, data) {
    if (!shadowRoot) return;
    const t = getI18n();
    data = data || {};

    const progressCard = shadowRoot.getElementById('progressCard');
    const progressBarFill = shadowRoot.getElementById('progressBarFill');
    const progressPercentText = shadowRoot.getElementById('progressPercentText');
    const progressStatusText = shadowRoot.getElementById('progressStatusText');
    const progressSubText = shadowRoot.getElementById('progressSubText');

    switch (action) {
      case 'STATUS_RESPONSE':
        updateChatStatus(data);
        break;
      case 'DOWNLOAD_STATUS':
        if (progressStatusText) progressStatusText.textContent = data.message || '...';
        break;
      case 'DOWNLOAD_STARTED':
        if (progressCard) progressCard.style.display = 'block';
        if (progressStatusText) progressStatusText.textContent = '...';
        if (progressSubText) progressSubText.textContent = '0 / ' + data.total;
        break;
      case 'DOWNLOAD_PROGRESS': {
        const pct = data.percent || 0;
        if (progressBarFill) progressBarFill.style.width = pct + '%';
        if (progressPercentText) progressPercentText.textContent = pct + '%';
        if (progressStatusText) progressStatusText.textContent = data.fileName || '';
        if (progressSubText) progressSubText.textContent = data.current + ' / ' + data.total;
        break;
      }
      case 'DOWNLOAD_COMPLETE':
        setDownloadingState(false);
        if (progressBarFill) progressBarFill.style.width = '100%';
        if (progressPercentText) progressPercentText.textContent = '100%';
        if (progressStatusText) progressStatusText.textContent = t.downloadSuccess;
        if (progressSubText)
          progressSubText.textContent = data.downloaded + ' / ' + data.total + ' -> ' + data.fileName;
        showAlert(t.downloadSuccess + ' (' + data.fileName + ')', 'info');
        break;
      case 'DOWNLOAD_EMPTY':
        setDownloadingState(false);
        showAlert(t.noMediaFound, 'error');
        break;
      case 'DOWNLOAD_ERROR':
        setDownloadingState(false);
        showAlert(data.error || t.downloadError, 'error');
        break;
      case 'DOWNLOAD_CANCELLED':
        setDownloadingState(false);
        break;
    }
  }

  // Escape key closes modal
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) {
      closeModal();
    }
  });

  // Public API
  global.WPP_MODAL = {
    open: openModal,
    close: closeModal,
    toggle: toggleModal,
    isOpen: function () {
      return isOpen;
    },
    updateChatStatus: updateChatStatus,
    handlePageEvent: handlePageEvent,
    onScopeChanged: null,
    onLanguageChanged: null,
  };
})(typeof window !== 'undefined' ? window : this);
