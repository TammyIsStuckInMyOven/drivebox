export function renderHomeHtml(siteName: string, origin: string): string {
  const safeName = siteName.replace(/[<>&"]/g, "");
  return `<!doctype html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName}</title>
  <script>
    (function () {
      try {
        if (localStorage.getItem("db_theme") === "light") {
          document.documentElement.classList.remove("dark");
        }
      } catch (e) {}
    })();
  </script>
  <style>
    :root {
      color-scheme: light;
      --bg: #ffffff;
      --fg: #18181b;
      --muted: #71717a;
      --subtle: #a1a1aa;
      --border: #e4e4e7;
      --hover: #f4f4f5;
      --accent: #18181b;
      --accent-fg: #fafafa;
      --ok: #16a34a;
      --danger: #dc2626;
      --scroll-thumb: rgba(24, 24, 27, 0.18);
      --scroll-thumb-hover: rgba(24, 24, 27, 0.35);
    }
    html.dark {
      color-scheme: dark;
      --bg: #09090b;
      --fg: #f4f4f5;
      --muted: #a1a1aa;
      --subtle: #52525b;
      --border: #27272a;
      --hover: #18181b;
      --accent: #f4f4f5;
      --accent-fg: #09090b;
      --ok: #4ade80;
      --danger: #f87171;
      --scroll-thumb: rgba(255, 255, 255, 0.14);
      --scroll-thumb-hover: rgba(255, 255, 255, 0.28);
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      scrollbar-width: thin;
      scrollbar-color: var(--scroll-thumb) transparent;
    }
    *::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    *::-webkit-scrollbar-track {
      background: transparent;
    }
    *::-webkit-scrollbar-thumb {
      background: var(--scroll-thumb);
      border-radius: 999px;
    }
    *::-webkit-scrollbar-thumb:hover {
      background: var(--scroll-thumb-hover);
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg);
      color: var(--fg);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    main {
      max-width: 576px;
      margin: 0 auto;
      padding: 64px 24px 96px;
      width: 100%;
    }
    .shell {
      display: flex;
      min-height: 100vh;
    }
    .feed-sidebar {
      display: none;
      width: 340px;
      flex-shrink: 0;
      border-right: 1px solid var(--border);
      padding: 28px 20px 48px;
      height: 100vh;
      position: sticky;
      top: 0;
      overflow-y: auto;
      background: var(--bg);
      transition: width 0.22s cubic-bezier(0.16, 1, 0.3, 1), padding 0.22s ease, opacity 0.2s ease;
    }
    .feed-sidebar.visible {
      display: block;
      animation: fadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    .feed-sidebar.collapsed {
      width: 0;
      padding-left: 0;
      padding-right: 0;
      border-right: none;
      opacity: 0;
      overflow: hidden;
      pointer-events: none;
    }
    .sidebar-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--border);
    }
    .sidebar-head h2 {
      font-size: 11px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--subtle);
    }
    .main-wrap {
      flex: 1;
      min-width: 0;
    }
    @media (max-width: 900px) {
      .shell { flex-direction: column; }
      .feed-sidebar {
        width: 100%;
        height: auto;
        position: static;
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
      .feed-sidebar.collapsed {
        display: none;
      }
    }
    header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 16px;
    }
    .head-actions {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
    }
    .unlocked-pill {
      display: none;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--muted);
    }
    .unlocked-pill.show {
      display: inline-flex;
      animation: fadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--ok);
    }
    h1 { font-size: 18px; font-weight: 500; letter-spacing: -0.01em; }
    .neko-ears {
      display: inline-block;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      line-height: 1;
      color: var(--muted);
      margin-bottom: 3px;
      user-select: none;
      cursor: pointer;
      opacity: 0.8;
      transition: color 0.15s ease, opacity 0.15s ease, transform 0.15s ease;
    }
    .neko-ears:hover {
      color: var(--fg);
      opacity: 1;
    }
    .sub { font-size: 13px; color: var(--muted); margin-top: 2px; }
    .text-btn {
      background: none;
      border: none;
      color: var(--muted);
      font-size: 12px;
      cursor: pointer;
      padding: 0;
      transition: color 0.12s ease;
    }
    .text-btn:hover { color: var(--fg); }

    /* Lock gate */
    .gate {
      margin-top: 32px;
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .gate.unlocking {
      opacity: 0;
      transform: translateY(-6px) scale(0.985);
      pointer-events: none;
    }
    .gate.hidden { display: none; }
    .row {
      display: flex;
      gap: 8px;
    }
    input[type="password"],
    input[type="text"],
    select,
    textarea {
      background: transparent;
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 11px;
      color: var(--fg);
      font-size: 13px;
      font-family: inherit;
      outline: none;
      transition: border-color 0.15s ease;
    }
    input:focus, select:focus, textarea:focus { border-color: var(--muted); }
    input.err-border { border-color: var(--danger); }
    input[type="password"] { flex: 1; padding: 9px 12px; }
    select { background: var(--bg); cursor: pointer; }
    .btn {
      background: var(--accent);
      color: var(--accent-fg);
      border: none;
      border-radius: 6px;
      padding: 9px 16px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: opacity 0.12s ease, transform 0.1s ease;
    }
    .btn:hover { opacity: 0.88; }
    .btn:active { transform: scale(0.98); }
    .btn:disabled { opacity: 0.55; cursor: default; }
    .gate-msg {
      margin-top: 10px;
      font-size: 12px;
      color: var(--muted);
      min-height: 18px;
    }
    .gate-msg.err { color: var(--danger); }
    .gate-msg.ok { color: var(--ok); }

    /* Subtle apply dropdown on lock screen */
    .apply-details {
      margin-top: 20px;
      border-top: 1px solid var(--border);
      padding-top: 14px;
    }
    .apply-details summary {
      list-style: none;
      cursor: pointer;
      font-size: 12px;
      color: var(--muted);
      display: inline-flex;
      align-items: center;
      gap: 6px;
      user-select: none;
      transition: color 0.12s ease;
    }
    .apply-details summary::-webkit-details-marker { display: none; }
    .apply-details summary:hover { color: var(--fg); }
    .apply-details summary::before {
      content: "▸";
      font-size: 10px;
      transition: transform 0.15s ease;
    }
    .apply-details[open] summary::before { transform: rotate(90deg); }
    .apply-form {
      margin-top: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      animation: revealUp 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    .apply-form textarea {
      min-height: 68px;
      resize: vertical;
      font-size: 13px;
    }
    .apply-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .app-item {
      padding: 10px 0;
      border-bottom: 1px solid var(--border);
      font-size: 13px;
    }
    .app-item:last-child { border-bottom: none; }
    .app-top {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .app-reason {
      margin-top: 4px;
      font-size: 12px;
      color: var(--muted);
      white-space: pre-wrap;
      word-break: break-word;
    }

    /* Clean 2-tab switcher (Upload | Feed) */
    .tabs {
      margin-top: 24px;
      display: flex;
      align-items: center;
      gap: 20px;
      border-bottom: 1px solid var(--border);
    }
    .tab-btn {
      background: none;
      border: none;
      border-bottom: 1.5px solid transparent;
      margin-bottom: -1px;
      padding: 8px 0;
      font-size: 13px;
      color: var(--muted);
      cursor: pointer;
      transition: color 0.12s ease, border-color 0.12s ease;
    }
    .tab-btn:hover { color: var(--fg); }
    .tab-btn.active {
      color: var(--fg);
      border-bottom-color: var(--fg);
      font-weight: 500;
    }
    .feed-toggle {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--muted);
      cursor: pointer;
      user-select: none;
    }
    .feed-toggle input { cursor: pointer; accent-color: var(--fg); }
    .feed-list {
      margin-top: 18px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .feed-card {
      border-bottom: 1px solid var(--border);
      padding-bottom: 18px;
    }
    .feed-card:last-child { border-bottom: none; }
    .feed-media {
      width: 100%;
      border-radius: 6px;
      overflow: hidden;
      background: var(--hover);
    }
    .feed-media video,
    .feed-media img {
      width: 100%;
      max-height: 240px;
      object-fit: contain;
      display: block;
      background: #000;
    }
    .feed-media pre {
      padding: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 240px;
      overflow: auto;
      color: var(--muted);
    }
    .feed-meta {
      margin-top: 10px;
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .feed-title {
      display: block;
      font-size: 14px;
      font-weight: 500;
      color: var(--fg);
      text-decoration: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .feed-title:hover { text-decoration: underline; }
    .feed-by {
      margin-top: 2px;
      font-size: 12px;
      color: var(--muted);
    }

    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-6px); }
      40% { transform: translateX(6px); }
      60% { transform: translateX(-4px); }
      80% { transform: translateX(4px); }
    }
    .shake { animation: shake 0.34s cubic-bezier(0.36, 0.07, 0.19, 0.97) both; }

    @keyframes revealUp {
      from { opacity: 0; transform: translateY(12px); filter: blur(4px); }
      to { opacity: 1; transform: translateY(0); filter: blur(0); }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .workspace { display: none; }
    .workspace.open {
      display: block;
      animation: revealUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .dropzone {
      margin-top: 28px;
      border: 1px dashed var(--border);
      border-radius: 8px;
      padding: 40px 20px;
      text-align: center;
      cursor: pointer;
      transition: background 0.14s ease, border-color 0.14s ease, transform 0.14s ease;
    }
    .dropzone:hover, .dropzone.drag {
      background: var(--hover);
      border-color: var(--muted);
    }
    .dropzone.drag { transform: scale(1.01); }
    .dropzone p { font-size: 14px; color: var(--fg); }
    .dropzone span { display: block; margin-top: 4px; font-size: 12px; color: var(--muted); }

    .staged-bar {
      display: none;
      margin-top: 10px;
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 6px;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 13px;
      animation: fadeIn 0.18s ease both;
    }
    .staged-bar.show { display: flex; }
    .staged-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--fg);
    }
    .upload-actions {
      display: none;
      margin-top: 10px;
      gap: 8px;
      align-items: center;
    }
    .upload-actions.show { display: flex; }
    .btn-ghost {
      background: transparent;
      color: var(--fg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.12s ease, border-color 0.12s ease;
    }
    .btn-ghost:hover {
      background: var(--hover);
      border-color: var(--muted);
    }
    .btn-ghost:disabled { opacity: 0.55; cursor: default; }

    /* Minimal inline clip trimmer */
    .trimmer {
      display: none;
      margin-top: 10px;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      animation: revealUp 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    .trimmer.open { display: block; }
    .trimmer video {
      width: 100%;
      max-height: 280px;
      border-radius: 6px;
      background: #000;
      display: block;
    }
    .trim-controls {
      margin-top: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .trim-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      color: var(--muted);
    }
    .trim-row label {
      width: 36px;
      flex-shrink: 0;
    }
    .trim-row input[type="range"] {
      flex: 1;
      accent-color: var(--fg);
      cursor: pointer;
    }
    .trim-time {
      width: 48px;
      text-align: right;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      color: var(--fg);
      flex-shrink: 0;
    }
    .trim-foot {
      margin-top: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 12px;
      color: var(--muted);
    }

    /* Compact upload options */
    .opts {
      margin-top: 10px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .opts input[type="text"] {
      flex: 1;
      min-width: 140px;
      padding: 6px 10px;
      font-size: 12px;
    }
    .opts select {
      padding: 6px 10px;
      font-size: 12px;
      color: var(--muted);
    }
    .opts .text-btn {
      margin-left: auto;
      padding: 4px 2px;
    }

    /* Inline pastebin box */
    .paste-box {
      display: none;
      margin-top: 12px;
      animation: revealUp 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    .paste-box.open { display: block; }
    .paste-box textarea {
      width: 100%;
      min-height: 110px;
      resize: vertical;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
    }
    .paste-actions {
      margin-top: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .paste-actions input {
      width: 180px;
      padding: 6px 10px;
      font-size: 12px;
    }
    .paste-actions .btn {
      padding: 6px 12px;
      font-size: 12px;
    }

    .status {
      margin-top: 14px;
      font-size: 13px;
      color: var(--muted);
      min-height: 20px;
    }
    .status.err { color: var(--danger); }
    .progress-wrap {
      margin-top: 8px;
      height: 3px;
      background: var(--border);
      border-radius: 2px;
      overflow: hidden;
      display: none;
    }
    .progress-bar {
      height: 100%;
      width: 0%;
      background: var(--fg);
      transition: width 0.1s linear;
    }
    .result {
      margin-top: 12px;
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 6px;
      font-size: 13px;
      animation: revealUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    .result a {
      color: var(--fg);
      text-decoration: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .result a:hover { text-decoration: underline; }

    section { margin-top: 40px; }
    .sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }
    h2 {
      font-size: 11px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--subtle);
    }
    .search-input {
      width: 100%;
      margin-bottom: 10px;
      padding: 7px 10px;
      font-size: 12px;
    }
    .file-list { list-style: none; }
    @media (hover: hover) {
      .file-list > li,
      .feed-list > .feed-card {
        transition: opacity 180ms ease;
      }
      .file-list:hover > li,
      .feed-list:hover > .feed-card {
        opacity: 0.38;
      }
      .file-list > li:hover,
      .feed-list > .feed-card:hover {
        opacity: 1;
      }
    }
    .file-row-wrap {
      border-radius: 6px;
    }
    .file-item {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 10px;
      margin: 0 -10px;
      border-radius: 6px;
      font-size: 13px;
      transition: background 0.12s ease;
    }
    .file-item:hover { background: var(--hover); }
    .file-meta {
      display: flex;
      align-items: baseline;
      gap: 8px;
      flex: 1;
      min-width: 0;
    }
    .file-name {
      color: var(--fg);
      text-decoration: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .file-name:hover { text-decoration: underline; }
    .exp-tag {
      font-size: 11px;
      color: var(--subtle);
      flex-shrink: 0;
    }
    .file-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
      font-size: 12px;
      color: var(--muted);
    }
    .del-btn:hover { color: var(--danger); }

    .preview-pane {
      display: none;
      margin: 6px 0 12px;
      padding: 10px;
      border: 1px solid var(--border);
      border-radius: 6px;
      animation: fadeIn 0.2s ease both;
    }
    .preview-pane.open { display: block; }
    .preview-pane img,
    .preview-pane video {
      max-width: 100%;
      max-height: 360px;
      border-radius: 4px;
      display: block;
    }
    .preview-pane pre {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 260px;
      overflow: auto;
      color: var(--muted);
    }

    footer {
      margin-top: 56px;
      padding-top: 24px;
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <div class="shell">
    <!-- Left Collapsible Feed Sidebar (visible by default once unlocked) -->
    <aside class="feed-sidebar" id="feedSidebar">
      <div class="sidebar-head">
        <h2 id="feedHeading">Feed</h2>
        <div class="head-actions" style="gap:10px;">
          <button type="button" class="text-btn" id="refreshFeedBtn">refresh</button>
          <button type="button" class="text-btn" id="collapseFeedBtn">hide</button>
        </div>
      </div>
      <div class="feed-list" id="feedList"></div>
    </aside>

    <div class="main-wrap">
  <main>
    <header>
      <div>
        <span class="neko-ears" id="nekoLogo" title="(=^･ω･^=)">(=^･ω･^=)</span>
        <h1>${safeName}</h1>
        <p class="sub" id="quotaSub">Private file host backed by Google Drive</p>
      </div>
      <div class="head-actions">
        <button type="button" class="text-btn" id="showFeedBtn" style="display:none;">show feed</button>
        <span class="unlocked-pill" id="unlockedPill">
          <span class="dot"></span>
          <span id="roleLabel">unlocked</span>
          <span>&middot;</span>
          <button type="button" class="text-btn" id="lockBtn">lock</button>
        </span>
        <button type="button" class="text-btn" id="themeBtn">light</button>
      </div>
    </header>

    <!-- Passphrase Gate -->
    <div class="gate" id="gateWrap">
      <form id="gateForm">
        <div class="row" id="gateRow">
          <input type="password" id="pass" placeholder="Enter passphrase" autocomplete="current-password" autofocus />
          <button type="submit" class="btn" id="unlockBtn">Unlock</button>
        </div>
        <div class="gate-msg" id="gateMsg"></div>
      </form>

      <details class="apply-details" id="applyDetails">
        <summary>need a passphrase? request access</summary>
        <form class="apply-form" id="applyForm">
          <input type="text" id="applyDiscord" placeholder="Discord username (e.g. username)" maxlength="40" required />
          <textarea id="applyReason" placeholder="Why do you want access?" maxlength="300" required></textarea>
          <div class="apply-foot">
            <span class="gate-msg" id="applyMsg" style="margin:0;"></span>
            <button type="submit" class="btn" id="applyBtn" style="padding:7px 14px;font-size:12px;">Submit</button>
          </div>
        </form>
      </details>

      <div style="margin-top:20px;font-size:12px;color:var(--muted);">
        <a href="https://github.com/TammyIsStuckInMyOven/drivebox" target="_blank" rel="noreferrer" style="color:inherit;text-decoration:none;" onmouseover="this.style.color='var(--fg)'" onmouseout="this.style.color='var(--muted)'">
          self-host your own on github &nearr;
        </a>
      </div>
    </div>

    <!-- Unlocked Upload Workspace -->
    <div class="workspace" id="workspace">
      <div class="dropzone" id="dropzone" style="margin-top:24px;">
        <p>Drop files here, click to browse, or paste (Ctrl+V)</p>
        <span>Pick a file, set your options, then choose Upload or Upload to Feed</span>
        <input type="file" id="fileInput" hidden multiple />
      </div>

      <div class="staged-bar" id="stagedBar">
        <span class="staged-name" id="stagedName"></span>
        <div class="head-actions" style="gap:10px;">
          <button type="button" class="text-btn" id="shrinkBtn" style="display:none;">shrink for discord</button>
          <button type="button" class="text-btn" id="remuxBtn" style="display:none;">convert to .mp4</button>
          <button type="button" class="text-btn" id="trimToggleBtn" style="display:none;">trim clip</button>
          <button type="button" class="text-btn" id="clearStagedBtn">clear</button>
        </div>
      </div>

      <div class="staged-bar" id="qualityGate" style="display:none;flex-direction:column;align-items:stretch;gap:10px;padding:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:13px;color:var(--fg);">(=^･ω･^=) choose quality before uploading</span>
          <span style="font-size:11px;color:var(--muted);">1080p &middot; 30fps</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-ghost" id="keepQualityBtn" style="flex:1;min-width:120px;">Keep Quality</button>
          <button type="button" class="btn" id="compressChoiceBtn" style="flex:1;min-width:180px;padding:8px 14px;">Compress (faster, less storage)</button>
        </div>
      </div>

      <div class="trimmer" id="trimmerBox">
        <video id="trimVideo" controls playsinline></video>
        <div class="trim-controls">
          <div class="trim-row">
            <label for="trimStart">start</label>
            <input type="range" id="trimStart" min="0" max="0" step="0.1" value="0" />
            <span class="trim-time" id="trimStartVal">0:00</span>
            <button type="button" class="text-btn" id="setStartNowBtn">here</button>
          </div>
          <div class="trim-row">
            <label for="trimEnd">end</label>
            <input type="range" id="trimEnd" min="0" max="0" step="0.1" value="0" />
            <span class="trim-time" id="trimEndVal">0:00</span>
            <button type="button" class="text-btn" id="setEndNowBtn">here</button>
          </div>
          <div class="trim-foot">
            <span id="trimDurText">0.0s selected</span>
            <button type="button" class="btn" id="applyTrimBtn" style="padding:6px 12px;font-size:12px;">Apply Trim</button>
          </div>
        </div>
      </div>

      <div class="opts">
        <input type="text" id="slugInput" placeholder="custom slug / feed name" maxlength="48" />
        <select id="expirySelect" title="Link expiration">
          <option value="">permanent</option>
          <option value="1h">expires in 1h</option>
          <option value="24h">expires in 24h</option>
          <option value="7d">expires in 7d</option>
        </select>
        <button type="button" class="text-btn" id="pasteToggleBtn">paste text</button>
      </div>

      <div class="upload-actions" id="uploadActions">
        <button type="button" class="btn" id="uploadPrivateBtn" style="padding:8px 14px;">Upload</button>
        <button type="button" class="btn-ghost" id="uploadFeedBtn">Upload to Feed</button>
      </div>

      <div class="paste-box" id="pasteBox">
        <textarea id="pasteText" placeholder="Paste text or code snippet here..."></textarea>
        <div class="paste-actions">
          <input type="text" id="pasteFilename" placeholder="filename.txt (optional)" />
          <button type="button" class="btn" id="pasteSubmitBtn">Upload text</button>
        </div>
      </div>

      <div class="progress-wrap" id="progWrap"><div class="progress-bar" id="progBar"></div></div>
      <div class="status" id="status" role="status"></div>

      <div class="result" id="result">
        <a id="resultLink" href="#" target="_blank" rel="noreferrer"></a>
        <button type="button" class="text-btn" id="copyBtn">copy</button>
      </div>

      <section id="recentSec">
        <div class="sec-head">
          <h2>Recent Uploads</h2>
          <button type="button" class="text-btn" id="refreshBtn">refresh</button>
        </div>
        <div class="row" style="margin-bottom:10px;">
          <input type="text" class="search-input" id="searchInput" placeholder="Filter files..." style="margin-bottom:0;flex:1;" />
          <select id="uploaderFilter" style="display:none;padding:6px 10px;font-size:12px;color:var(--muted);">
            <option value="">all uploaders</option>
          </select>
        </div>
        <ul class="file-list" id="fileList"></ul>
      </section>

      <section id="appsSec" style="display:none;">
        <div class="sec-head">
          <h2>Access Requests</h2>
          <span class="exp-tag" id="appsMsg"></span>
        </div>
        <ul class="file-list" id="appsList"></ul>
      </section>

      <section id="keysSec" style="display:none;">
        <div class="sec-head">
          <h2>Access Keys (Admin)</h2>
          <span class="exp-tag" id="keyMsg"></span>
        </div>
        <form class="opts" id="addKeyForm" style="margin-top:0;margin-bottom:12px;">
          <input type="text" id="keyLabelInput" placeholder="friend name (e.g. sam)" maxlength="24" required />
          <input type="text" id="keyPassInput" placeholder="passphrase (blank = auto)" maxlength="48" />
          <button type="submit" class="btn" style="padding:6px 12px;font-size:12px;">Add</button>
        </form>
        <ul class="file-list" id="keyList"></ul>
      </section>

      <footer>
        <span>${safeName}</span>
        <button type="button" class="text-btn" id="sharexBtn">download sharex config (.sxcu)</button>
      </footer>
    </div>
  </main>
    </div>
  </div>

  <script>
    const ORIGIN = ${JSON.stringify(origin)};
    const gateWrap = document.getElementById("gateWrap");
    const gateForm = document.getElementById("gateForm");
    const gateRow = document.getElementById("gateRow");
    const gateMsg = document.getElementById("gateMsg");
    const applyForm = document.getElementById("applyForm");
    const applyDiscord = document.getElementById("applyDiscord");
    const applyReason = document.getElementById("applyReason");
    const applyBtn = document.getElementById("applyBtn");
    const applyMsg = document.getElementById("applyMsg");
    const passInput = document.getElementById("pass");
    const unlockBtn = document.getElementById("unlockBtn");
    const workspace = document.getElementById("workspace");
    const unlockedPill = document.getElementById("unlockedPill");
    const roleLabel = document.getElementById("roleLabel");
    const quotaSub = document.getElementById("quotaSub");
    const lockBtn = document.getElementById("lockBtn");

    const dropzone = document.getElementById("dropzone");
    const fileInput = document.getElementById("fileInput");
    const stagedBar = document.getElementById("stagedBar");
    const stagedName = document.getElementById("stagedName");
    const qualityGate = document.getElementById("qualityGate");
    const keepQualityBtn = document.getElementById("keepQualityBtn");
    const compressChoiceBtn = document.getElementById("compressChoiceBtn");
    const shrinkBtn = document.getElementById("shrinkBtn");
    const remuxBtn = document.getElementById("remuxBtn");
    const trimToggleBtn = document.getElementById("trimToggleBtn");
    const clearStagedBtn = document.getElementById("clearStagedBtn");
    const trimmerBox = document.getElementById("trimmerBox");
    const trimVideo = document.getElementById("trimVideo");
    const trimStart = document.getElementById("trimStart");
    const trimEnd = document.getElementById("trimEnd");
    const trimStartVal = document.getElementById("trimStartVal");
    const trimEndVal = document.getElementById("trimEndVal");
    const setStartNowBtn = document.getElementById("setStartNowBtn");
    const setEndNowBtn = document.getElementById("setEndNowBtn");
    const trimDurText = document.getElementById("trimDurText");
    const applyTrimBtn = document.getElementById("applyTrimBtn");
    const uploadActions = document.getElementById("uploadActions");
    const uploadPrivateBtn = document.getElementById("uploadPrivateBtn");
    const uploadFeedBtn = document.getElementById("uploadFeedBtn");
    const slugInput = document.getElementById("slugInput");
    const expirySelect = document.getElementById("expirySelect");
    const feedSidebar = document.getElementById("feedSidebar");
    const feedHeading = document.getElementById("feedHeading");
    const refreshFeedBtn = document.getElementById("refreshFeedBtn");
    const collapseFeedBtn = document.getElementById("collapseFeedBtn");
    const showFeedBtn = document.getElementById("showFeedBtn");
    const feedList = document.getElementById("feedList");
    const pasteToggleBtn = document.getElementById("pasteToggleBtn");
    const pasteBox = document.getElementById("pasteBox");
    const pasteText = document.getElementById("pasteText");
    const pasteFilename = document.getElementById("pasteFilename");
    const pasteSubmitBtn = document.getElementById("pasteSubmitBtn");

    const statusEl = document.getElementById("status");
    const progWrap = document.getElementById("progWrap");
    const progBar = document.getElementById("progBar");
    const resultEl = document.getElementById("result");
    const resultLink = document.getElementById("resultLink");
    const copyBtn = document.getElementById("copyBtn");
    const searchInput = document.getElementById("searchInput");
    const uploaderFilter = document.getElementById("uploaderFilter");
    const fileList = document.getElementById("fileList");
    const refreshBtn = document.getElementById("refreshBtn");
    const keysSec = document.getElementById("keysSec");
    const appsSec = document.getElementById("appsSec");
    const appsList = document.getElementById("appsList");
    const appsMsg = document.getElementById("appsMsg");
    const addKeyForm = document.getElementById("addKeyForm");
    const keyLabelInput = document.getElementById("keyLabelInput");
    const keyPassInput = document.getElementById("keyPassInput");
    const keyList = document.getElementById("keyList");
    const keyMsg = document.getElementById("keyMsg");
    const themeBtn = document.getElementById("themeBtn");
    const sharexBtn = document.getElementById("sharexBtn");

    let activePass = "";
    let activeRole = "friend";
    let allFiles = [];
    let stagedFiles = [];
    let completedInBatch = 0;
    let uploadRunning = false;
    let pasteRunning = false;
    let progressHideTimer;
    const pendingDriveUploads = new WeakMap();
    let qualityChosen = false;
    let trimObjectUrl = null;
    let ffmpegInstance = null;

    function updateThemeLabel() {
      themeBtn.textContent = document.documentElement.classList.contains("dark") ? "light" : "dark";
    }
    updateThemeLabel();
    themeBtn.onclick = () => {
      const dark = document.documentElement.classList.toggle("dark");
      try { localStorage.setItem("db_theme", dark ? "dark" : "light"); } catch (e) {}
      updateThemeLabel();
    };

    const nekoEl = document.getElementById("nekoLogo");
    const NEKO_CLICKS = ["(=^-ω-^=)", "(=^◡^=)", "(^･o･^)ﾉ”", "(=^･ｪ･^=)"];
    let nekoIdx = 0;
    let nekoResetTimer = null;
    function setNeko(face, holdMs) {
      if (!nekoEl) return;
      nekoEl.textContent = face;
      clearTimeout(nekoResetTimer);
      if (holdMs) {
        nekoResetTimer = setTimeout(() => {
          if (nekoEl && !document.hidden) nekoEl.textContent = "(=^･ω･^=)";
        }, holdMs);
      }
    }
    if (nekoEl) {
      nekoEl.addEventListener("mouseenter", () => {
        if (nekoEl.textContent === "(=^･ω･^=)") nekoEl.textContent = "(=^･ｪ･^=)";
      });
      nekoEl.addEventListener("mouseleave", () => {
        if (nekoEl.textContent === "(=^･ｪ･^=)") nekoEl.textContent = "(=^･ω･^=)";
      });
      nekoEl.addEventListener("click", () => {
        setNeko(NEKO_CLICKS[nekoIdx % NEKO_CLICKS.length], 2200);
        nekoIdx++;
      });
      document.addEventListener("visibilitychange", () => {
        setNeko(document.hidden ? "(=-ω-=) zzz" : "(=^･ω･^=)");
      });
    }

    function setStatus(msg, isErr) {
      statusEl.textContent = msg;
      statusEl.className = isErr ? "status err" : "status";
      if (isErr) {
        setNeko("(=；ェ；=)", 4000);
      } else if (msg && /\.\.\.$|compressing|uploading|loading|starting|converting|trimming/i.test(msg)) {
        setNeko("(=^･o･^=)ﾉ");
      } else if (msg && /uploaded|compressed|done|copied|trimmed|ready/i.test(msg)) {
        setNeko("(=^◡^=)", 3000);
      } else if (!msg) {
        setNeko("(=^･ω･^=)");
      }
    }

    function fmtSize(bytes) {
      const n = Number(bytes || 0);
      if (n < 1024) return n + " B";
      if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
      if (n < 1073741824) return (n / 1048576).toFixed(1) + " MB";
      if (n < 1099511627776) return (n / 1073741824).toFixed(2) + " GB";
      return (n / 1099511627776).toFixed(2) + " TB";
    }

    function fmtExpiry(ts) {
      if (!ts) return "";
      const diff = ts - Date.now();
      if (diff <= 0) return "expired";
      const mins = Math.round(diff / 60000);
      if (mins < 60) return mins + "m left";
      const hrs = Math.round(mins / 60);
      if (hrs < 48) return hrs + "h left";
      return Math.round(hrs / 24) + "d left";
    }

    function updateQuota(quota) {
      if (quota && quota.limit > 0) {
        quotaSub.textContent = fmtSize(quota.usage) + " / " + fmtSize(quota.limit) + " used";
      }
    }

    function showResult(url) {
      resultLink.href = url;
      resultLink.textContent = url;
      resultEl.style.display = "flex";
      setStatus("Uploaded.");
      copyBtn.textContent = "copy";
      navigator.clipboard?.writeText(url)
        .then(() => { copyBtn.textContent = "copied"; })
        .catch(() => { copyBtn.textContent = "copy"; });
    }

    function isPreviewable(name, mime) {
      const lower = (name || "").toLowerCase();
      if ((mime || "").startsWith("image/") || /\.(png|jpe?g|gif|webp)$/.test(lower)) return "image";
      if ((mime || "").startsWith("video/") || /\.(mp4|mov|webm|m4v|mkv)$/.test(lower)) return "video";
      if ((mime || "").startsWith("text/") || /\.(txt|md|json|js|ts|py|log)$/.test(lower)) return "text";
      return null;
    }

    function populateUploaderFilter(files) {
      if (activeRole !== "admin") {
        uploaderFilter.style.display = "none";
        return;
      }
      uploaderFilter.style.display = "inline-block";
      const prev = uploaderFilter.value;
      const names = Array.from(new Set(files.map((f) => f.uploadedBy).filter(Boolean))).sort();
      uploaderFilter.innerHTML = '<option value="">all uploaders</option>';
      for (const name of names) {
        const opt = document.createElement("option");
        opt.value = name;
        opt.textContent = name;
        uploaderFilter.appendChild(opt);
      }
      if (names.includes(prev)) uploaderFilter.value = prev;
    }

    function renderFiles(files) {
      const q = (searchInput.value || "").trim().toLowerCase();
      const who = activeRole === "admin" ? (uploaderFilter.value || "") : "";
      const filtered = files.filter((f) => {
        if (who && f.uploadedBy !== who) return false;
        if (!q) return true;
        return (
          (f.name || "").toLowerCase().includes(q) ||
          (f.slug || "").toLowerCase().includes(q) ||
          (f.uploadedBy || "").toLowerCase().includes(q)
        );
      });

      fileList.innerHTML = "";
      if (!filtered.length) {
        fileList.innerHTML = '<li class="sub">' + (q ? "No matching files." : "No files uploaded yet.") + '</li>';
        return;
      }

      for (const f of filtered) {
        const url = f.url;
        const kind = isPreviewable(f.name, f.mimeType);
        const exp = fmtExpiry(f.expiresAt);
        const wrap = document.createElement("li");
        wrap.className = "file-row-wrap";

        const row = document.createElement("div");
        row.className = "file-item";
        row.innerHTML =
          '<div class="file-meta">' +
            '<a class="file-name" href="' + url + '" target="_blank" rel="noreferrer"></a>' +
            (f.uploadedBy ? '<span class="exp-tag">' + f.uploadedBy + '</span>' : '') +
            (exp ? '<span class="exp-tag">' + exp + '</span>' : '') +
          '</div>' +
          '<div class="file-actions">' +
            (f.views > 0 ? '<span class="exp-tag">' + f.views + (f.views === 1 ? ' view' : ' views') + '</span>' : '') +
            '<span>' + fmtSize(f.size) + '</span>' +
            (kind ? '<button type="button" class="text-btn prev-btn">preview</button>' : '') +
            '<button type="button" class="text-btn feed-row-btn">' + (f.inFeed ? 'unshare' : 'feed') + '</button>' +
            '<button type="button" class="text-btn copy-row">copy</button>' +
            (f.canDelete ? '<button type="button" class="text-btn del-btn">delete</button>' : '') +
          '</div>';
        row.querySelector(".file-name").textContent = f.name;

        const previewPane = document.createElement("div");
        previewPane.className = "preview-pane";

        if (kind) {
          const prevBtn = row.querySelector(".prev-btn");
          prevBtn.onclick = async () => {
            const isOpen = previewPane.classList.toggle("open");
            prevBtn.textContent = isOpen ? "hide" : "preview";
            if (isOpen && !previewPane.dataset.loaded) {
              previewPane.dataset.loaded = "1";
              if (kind === "image") {
                const img = document.createElement("img");
                img.src = url;
                img.alt = f.name;
                previewPane.appendChild(img);
              } else if (kind === "video") {
                const vid = document.createElement("video");
                vid.src = url.replace("/f/", "/raw/") + "?preview=1";
                vid.controls = true;
                vid.preload = "metadata";
                previewPane.appendChild(vid);
              } else if (kind === "text") {
                const pre = document.createElement("pre");
                pre.textContent = "Loading...";
                previewPane.appendChild(pre);
                try {
                  const r = await fetch(url);
                  const txt = await r.text();
                  pre.textContent = txt.slice(0, 8000);
                } catch {
                  pre.textContent = "Could not load preview.";
                }
              }
            }
          };
        }

        row.querySelector(".feed-row-btn").onclick = async (ev) => {
          const btn = ev.target;
          if (f.inFeed) {
            const r = await fetch("/api/feed/" + encodeURIComponent(f.id), {
              method: "DELETE",
              headers: { "X-Passphrase": activePass },
            });
            if (r.ok) {
              f.inFeed = false;
              btn.textContent = "feed";
              loadFeed();
            }
          } else {
            const chosen = window.prompt("Enter a short name/slug for the feed:", f.slug || "");
            if (!chosen || !chosen.trim()) return;
            const r = await fetch("/api/feed", {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-Passphrase": activePass },
              body: JSON.stringify({ driveId: f.id, title: chosen.trim() }),
            });
            if (r.ok) {
              f.inFeed = true;
              btn.textContent = "unshare";
              loadFeed();
            }
          }
        };

        row.querySelector(".copy-row").onclick = async (ev) => {
          await navigator.clipboard.writeText(url);
          ev.target.textContent = "copied";
          setTimeout(() => (ev.target.textContent = "copy"), 1200);
        };

        const delBtn = row.querySelector(".del-btn");
        if (delBtn) {
          delBtn.onclick = async () => {
            const delRes = await fetch("/api/files/" + encodeURIComponent(f.id), {
              method: "DELETE",
              headers: { "X-Passphrase": activePass },
            });
            if (delRes.ok) {
              allFiles = allFiles.filter((x) => x.id !== f.id);
              wrap.remove();
            }
          };
        }

        wrap.appendChild(row);
        if (kind) wrap.appendChild(previewPane);
        fileList.appendChild(wrap);
      }
    }

    searchInput.oninput = () => renderFiles(allFiles);
    uploaderFilter.onchange = () => renderFiles(allFiles);

    collapseFeedBtn.onclick = () => {
      feedSidebar.classList.add("collapsed");
      showFeedBtn.style.display = "inline-block";
    };
    showFeedBtn.onclick = () => {
      feedSidebar.classList.remove("collapsed");
      showFeedBtn.style.display = "none";
      loadFeed();
    };
    refreshFeedBtn.onclick = () => loadFeed();

    function fmtAgo(ts) {
      const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
      if (s < 60) return s + "s ago";
      const m = Math.floor(s / 60);
      if (m < 60) return m + "m ago";
      const h = Math.floor(m / 60);
      if (h < 24) return h + "h ago";
      return Math.floor(h / 24) + "d ago";
    }

    async function loadFeed() {
      if (!activePass) return;
      try {
        const res = await fetch("/api/feed", { headers: { "X-Passphrase": activePass } });
        if (!res.ok) return;
        const { items } = await res.json();
        feedHeading.textContent = items.length ? "Feed (" + items.length + ")" : "Feed";
        feedList.innerHTML = "";
        if (!items.length) {
          feedList.innerHTML = '<p class="sub">No shared clips yet — check "post to feed" when uploading or click "feed" on any clip.</p>';
          return;
        }
        for (const item of items) {
          const card = document.createElement("article");
          card.className = "feed-card";
          const kind = isPreviewable(item.name, item.mimeType);

          if (kind === "video") {
            const media = document.createElement("div");
            media.className = "feed-media";
            const vid = document.createElement("video");
            vid.src = item.rawUrl + "?preview=1";
            vid.controls = true;
            vid.preload = "metadata";
            let counted = false;
            vid.onplay = () => {
              if (counted) return;
              counted = true;
              fetch("/api/view/" + encodeURIComponent(item.driveId), {
                method: "POST",
                headers: { "X-Passphrase": activePass },
              }).catch(() => {});
            };
            media.appendChild(vid);
            card.appendChild(media);
          } else if (kind === "image") {
            const media = document.createElement("div");
            media.className = "feed-media";
            const img = document.createElement("img");
            img.src = item.url;
            img.alt = item.title || item.name;
            img.loading = "lazy";
            media.appendChild(img);
            card.appendChild(media);
          } else if (kind === "text") {
            const media = document.createElement("div");
            media.className = "feed-media";
            const pre = document.createElement("pre");
            pre.textContent = "Loading...";
            media.appendChild(pre);
            card.appendChild(media);
            fetch(item.url).then((r) => r.text()).then((t) => { pre.textContent = t.slice(0, 2000); }).catch(() => { pre.textContent = ""; });
          }

          const meta = document.createElement("div");
          meta.className = "feed-meta";
          meta.innerHTML =
            '<div style="min-width:0;flex:1;">' +
              '<a class="feed-title" href="' + item.url + '" target="_blank" rel="noreferrer"></a>' +
              '<p class="feed-by"></p>' +
            '</div>' +
            '<div class="file-actions">' +
              '<button type="button" class="text-btn copy-feed">copy</button>' +
              (item.canRemove ? '<button type="button" class="text-btn del-btn rm-feed">remove</button>' : '') +
            '</div>';
          const v = Number(item.views || 0);
          meta.querySelector(".feed-title").textContent = item.title || item.name;
          meta.querySelector(".feed-by").textContent =
            "shared by " +
            (item.sharedBy || "someone") +
            " · " +
            fmtAgo(item.sharedAt) +
            " · " +
            v +
            (v === 1 ? " view" : " views") +
            (item.size ? " · " + fmtSize(item.size) : "");

          meta.querySelector(".copy-feed").onclick = async (ev) => {
            await navigator.clipboard.writeText(item.url);
            ev.target.textContent = "copied";
            setTimeout(() => (ev.target.textContent = "copy"), 1200);
          };

          const rmBtn = meta.querySelector(".rm-feed");
          if (rmBtn) {
            rmBtn.onclick = async () => {
              const r = await fetch("/api/feed/" + encodeURIComponent(item.driveId), {
                method: "DELETE",
                headers: { "X-Passphrase": activePass },
              });
              if (r.ok) {
                card.remove();
                loadFeed();
                loadRecent();
              }
            };
          }

          card.appendChild(meta);
          feedList.appendChild(card);
        }
      } catch (e) {}
    }

    function renderKeys(keys) {
      keyList.innerHTML = "";
      if (!keys.length) {
        keyList.innerHTML = '<li class="sub">No friend keys yet.</li>';
        return;
      }
      for (const k of keys) {
        const li = document.createElement("li");
        li.className = "file-item";
        const seenText = k.lastSeen ? "seen " + fmtAgo(k.lastSeen) : "never";
        li.innerHTML =
          '<div class="file-meta">' +
            '<span class="file-name"></span>' +
            '<span class="exp-tag" style="font-family:ui-monospace,monospace;"></span>' +
          '</div>' +
          '<div class="file-actions">' +
            '<span class="exp-tag">' + seenText + '</span>' +
            '<button type="button" class="text-btn copy-key">copy</button>' +
            '<button type="button" class="text-btn del-btn revoke-key">revoke</button>' +
          '</div>';
        li.querySelector(".file-name").textContent = k.label;
        li.querySelector(".exp-tag").textContent = k.pass;
        li.querySelector(".copy-key").onclick = async (ev) => {
          await navigator.clipboard.writeText(k.pass);
          ev.target.textContent = "copied";
          setTimeout(() => (ev.target.textContent = "copy"), 1200);
        };
        li.querySelector(".revoke-key").onclick = async () => {
          const res = await fetch("/api/keys/" + encodeURIComponent(k.label), {
            method: "DELETE",
            headers: { "X-Passphrase": activePass },
          });
          if (res.ok) {
            const data = await res.json();
            renderKeys(data.keys || []);
          }
        };
        keyList.appendChild(li);
      }
    }

    async function loadKeys() {
      if (activeRole !== "admin") {
        keysSec.style.display = "none";
        appsSec.style.display = "none";
        return;
      }
      keysSec.style.display = "block";
      try {
        const [kRes, aRes] = await Promise.all([
          fetch("/api/keys", { headers: { "X-Passphrase": activePass } }),
          fetch("/api/applications", { headers: { "X-Passphrase": activePass } }),
        ]);
        if (kRes.ok) {
          const data = await kRes.json();
          renderKeys(data.keys || []);
        }
        if (aRes.ok) {
          const aData = await aRes.json();
          renderApps(aData.applications || []);
        }
      } catch (e) {}
    }

    function renderApps(apps) {
      appsList.innerHTML = "";
      if (!apps.length) {
        appsSec.style.display = "none";
        return;
      }
      appsSec.style.display = "block";
      for (const a of apps) {
        const li = document.createElement("li");
        li.className = "app-item";
        li.innerHTML =
          '<div class="app-top">' +
            '<span class="file-name" style="font-weight:500;"></span>' +
            '<div class="file-actions">' +
              '<button type="button" class="text-btn approve-app" style="color:var(--ok);">approve</button>' +
              '<button type="button" class="text-btn del-btn deny-app">deny</button>' +
            '</div>' +
          '</div>' +
          '<p class="app-reason"></p>';
        li.querySelector(".file-name").textContent = "@" + a.discord;
        li.querySelector(".app-reason").textContent = a.reason;
        li.querySelector(".approve-app").onclick = async () => {
          const res = await fetch("/api/applications/" + encodeURIComponent(a.id), {
            method: "POST",
            headers: { "X-Passphrase": activePass },
          });
          if (res.ok) {
            const data = await res.json();
            renderKeys(data.keys || []);
            renderApps(data.applications || []);
            if (data.key && data.key.pass) {
              try { await navigator.clipboard.writeText(data.key.pass); } catch (e) {}
              appsMsg.textContent = "approved & copied: " + data.key.pass;
              setTimeout(() => (appsMsg.textContent = ""), 3500);
            }
          }
        };
        li.querySelector(".deny-app").onclick = async () => {
          const res = await fetch("/api/applications/" + encodeURIComponent(a.id), {
            method: "DELETE",
            headers: { "X-Passphrase": activePass },
          });
          if (res.ok) {
            const data = await res.json();
            renderApps(data.applications || []);
          }
        };
        appsList.appendChild(li);
      }
    }

    applyForm.onsubmit = async (e) => {
      e.preventDefault();
      applyBtn.disabled = true;
      applyMsg.textContent = "Sending...";
      applyMsg.className = "gate-msg";
      try {
        const res = await fetch("/api/apply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            discord: applyDiscord.value.trim(),
            reason: applyReason.value.trim(),
          }),
        });
        if (!res.ok) {
          applyMsg.textContent = await res.text();
          applyMsg.className = "gate-msg err";
          applyBtn.disabled = false;
          return;
        }
        applyDiscord.value = "";
        applyReason.value = "";
        applyMsg.textContent = "Request sent — I'll DM you on Discord if approved.";
        applyMsg.className = "gate-msg ok";
      } catch (err) {
        applyMsg.textContent = "Network error.";
        applyMsg.className = "gate-msg err";
      } finally {
        applyBtn.disabled = false;
      }
    };

    addKeyForm.onsubmit = async (e) => {
      e.preventDefault();
      if (activeRole !== "admin") return;
      keyMsg.textContent = "";
      const label = keyLabelInput.value.trim();
      const pass = keyPassInput.value.trim();
      if (!label) return;
      try {
        const res = await fetch("/api/keys", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Passphrase": activePass,
          },
          body: JSON.stringify({ label, pass: pass || undefined }),
        });
        if (!res.ok) {
          keyMsg.textContent = await res.text();
          return;
        }
        const data = await res.json();
        keyLabelInput.value = "";
        keyPassInput.value = "";
        renderKeys(data.keys || []);
        if (data.key && data.key.pass) {
          try { await navigator.clipboard.writeText(data.key.pass); } catch (e) {}
          keyMsg.textContent = "added & copied";
          setTimeout(() => (keyMsg.textContent = ""), 2000);
        }
      } catch (err) {
        keyMsg.textContent = "error";
      }
    };

    async function verifyAndUnlock(pass, silent) {
      if (!pass) return;
      unlockBtn.disabled = true;
      unlockBtn.textContent = "...";
      if (!silent) {
        gateMsg.textContent = "";
        gateMsg.className = "gate-msg";
      }

      try {
        const res = await fetch("/api/files", { headers: { "X-Passphrase": pass } });
        if (res.status === 401) {
          if (!silent) {
            passInput.classList.add("err-border");
            gateRow.classList.remove("shake");
            void gateRow.offsetWidth;
            gateRow.classList.add("shake");
            gateMsg.textContent = "Wrong passphrase.";
            gateMsg.className = "gate-msg err";
            setTimeout(() => passInput.classList.remove("err-border"), 700);
          } else {
            try { localStorage.removeItem("db_pass"); } catch (e) {}
          }
          unlockBtn.disabled = false;
          unlockBtn.textContent = "Unlock";
          return;
        }
        if (!res.ok) {
          const errTxt = await res.text();
          gateMsg.textContent = errTxt || "Could not unlock.";
          gateMsg.className = "gate-msg err";
          unlockBtn.disabled = false;
          unlockBtn.textContent = "Unlock";
          return;
        }

        const data = await res.json();
        activePass = pass;
        activeRole = data.role || "friend";
        allFiles = data.files || [];
        roleLabel.textContent = data.label || activeRole;
        updateQuota(data.quota);
        try { localStorage.setItem("db_pass", pass); } catch (e) {}
        populateUploaderFilter(allFiles);
        renderFiles(allFiles);
        loadKeys();

        if (silent) {
          gateWrap.classList.add("hidden");
          workspace.classList.add("open");
          unlockedPill.classList.add("show");
          feedSidebar.classList.add("visible", "collapsed");
          showFeedBtn.style.display = "inline-block";
        } else {
          unlockBtn.textContent = "✓";
          gateMsg.textContent = "Access granted.";
          gateMsg.className = "gate-msg ok";
          setTimeout(() => {
            gateWrap.classList.add("unlocking");
            setTimeout(() => {
              gateWrap.classList.add("hidden");
              gateWrap.classList.remove("unlocking");
              workspace.classList.add("open");
              unlockedPill.classList.add("show");
              feedSidebar.classList.add("visible", "collapsed");
              showFeedBtn.style.display = "inline-block";
              unlockBtn.disabled = false;
              unlockBtn.textContent = "Unlock";
            }, 240);
          }, 260);
        }
      } catch (err) {
        gateMsg.textContent = "Network error.";
        gateMsg.className = "gate-msg err";
        unlockBtn.disabled = false;
        unlockBtn.textContent = "Unlock";
      }
    }

    gateForm.onsubmit = (e) => {
      e.preventDefault();
      verifyAndUnlock(passInput.value.trim(), false);
    };

    lockBtn.onclick = () => {
      if (uploadRunning) return;
      clearStagedBtn.onclick();
      resultEl.style.display = "none";
      activePass = "";
      activeRole = "friend";
      allFiles = [];
      passInput.value = "";
      gateMsg.textContent = "";
      quotaSub.textContent = "Private file host backed by Google Drive";
      try { localStorage.removeItem("db_pass"); } catch (e) {}
      workspace.classList.remove("open");
      unlockedPill.classList.remove("show");
      feedSidebar.classList.remove("visible", "collapsed");
      showFeedBtn.style.display = "none";
      keysSec.style.display = "none";
      appsSec.style.display = "none";
      gateWrap.classList.remove("hidden");
      passInput.focus();
    };

    try {
      const savedPass = localStorage.getItem("db_pass");
      if (savedPass) {
        passInput.value = savedPass;
        verifyAndUnlock(savedPass, true);
      }
    } catch (e) {}

    async function loadRecent() {
      if (!activePass) return;
      try {
        const res = await fetch("/api/files", { headers: { "X-Passphrase": activePass } });
        if (!res.ok) return;
        const data = await res.json();
        allFiles = data.files || [];
        updateQuota(data.quota);
        populateUploaderFilter(allFiles);
        renderFiles(allFiles);
      } catch (e) {}
    }

    function fmtTime(sec) {
      const s = Math.max(0, Number(sec || 0));
      const m = Math.floor(s / 60);
      const rem = (s % 60).toFixed(1).padStart(4, "0");
      return m + ":" + rem;
    }

    function isVideoFile(f) {
      return Boolean(f && ((f.type || "").startsWith("video/") || /\.(mp4|mov|webm|m4v|mkv|wmv|avi|flv|ts)$/i.test(f.name || "")));
    }

    function closeTrimmer() {
      trimmerBox.classList.remove("open");
      trimToggleBtn.textContent = "trim clip";
      trimVideo.pause();
      if (trimObjectUrl) {
        URL.revokeObjectURL(trimObjectUrl);
        trimObjectUrl = null;
      }
      trimVideo.removeAttribute("src");
    }

    function syncTrimLabels() {
      const s = parseFloat(trimStart.value) || 0;
      const e = parseFloat(trimEnd.value) || 0;
      trimStartVal.textContent = fmtTime(s);
      trimEndVal.textContent = fmtTime(e);
      trimDurText.textContent = Math.max(0, e - s).toFixed(1) + "s selected (lossless)";
    }

    trimStart.oninput = () => {
      if (parseFloat(trimStart.value) >= parseFloat(trimEnd.value)) {
        trimStart.value = String(Math.max(0, parseFloat(trimEnd.value) - 0.2));
      }
      trimVideo.currentTime = parseFloat(trimStart.value) || 0;
      syncTrimLabels();
    };

    trimEnd.oninput = () => {
      if (parseFloat(trimEnd.value) <= parseFloat(trimStart.value)) {
        trimEnd.value = String(Math.min(parseFloat(trimEnd.max) || 0, parseFloat(trimStart.value) + 0.2));
      }
      trimVideo.currentTime = parseFloat(trimEnd.value) || 0;
      syncTrimLabels();
    };

    setStartNowBtn.onclick = () => {
      const t = Math.min(trimVideo.currentTime || 0, Math.max(0, (parseFloat(trimEnd.value) || 0) - 0.2));
      trimStart.value = t.toFixed(1);
      syncTrimLabels();
    };

    setEndNowBtn.onclick = () => {
      const t = Math.max(trimVideo.currentTime || 0, (parseFloat(trimStart.value) || 0) + 0.2);
      trimEnd.value = Math.min(parseFloat(trimEnd.max) || t, t).toFixed(1);
      syncTrimLabels();
    };

    trimToggleBtn.onclick = () => {
      if (trimmerBox.classList.contains("open")) {
        closeTrimmer();
        return;
      }
      if (stagedFiles.length !== 1 || !isVideoFile(stagedFiles[0])) return;
      if (trimObjectUrl) URL.revokeObjectURL(trimObjectUrl);
      trimObjectUrl = URL.createObjectURL(stagedFiles[0]);
      trimVideo.src = trimObjectUrl;
      trimVideo.onloadedmetadata = () => {
        const dur = Number.isFinite(trimVideo.duration) ? trimVideo.duration : 0;
        trimStart.max = dur.toFixed(1);
        trimEnd.max = dur.toFixed(1);
        trimStart.value = "0";
        trimEnd.value = dur.toFixed(1);
        syncTrimLabels();
      };
      trimmerBox.classList.add("open");
      trimToggleBtn.textContent = "close trimmer";
    };

    async function loadFFmpeg() {
      if (ffmpegInstance) return ffmpegInstance;
      const base = "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/umd";
      const coreBase = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm";
      if (!window.FFmpegWASM) {
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.src = base + "/ffmpeg.js";
          s.onload = resolve;
          s.onerror = () => reject(new Error("Could not load FFmpeg script"));
          document.head.appendChild(s);
        });
      }
      const { FFmpeg } = window.FFmpegWASM;
      const ff = new FFmpeg();
      async function toBlobURL(url, mime) {
        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to fetch " + url);
        const buf = await res.arrayBuffer();
        return URL.createObjectURL(new Blob([buf], { type: mime }));
      }
      await ff.load({
        classWorkerURL: await toBlobURL(base + "/814.ffmpeg.js", "text/javascript"),
        coreURL: await toBlobURL(coreBase + "/ffmpeg-core.js", "text/javascript"),
        wasmURL: await toBlobURL(coreBase + "/ffmpeg-core.wasm", "application/wasm"),
      });
      ffmpegInstance = ff;
      return ff;
    }

    applyTrimBtn.onclick = async () => {
      if (stagedFiles.length !== 1 || !isVideoFile(stagedFiles[0])) return;
      const file = stagedFiles[0];
      const start = parseFloat(trimStart.value) || 0;
      const end = parseFloat(trimEnd.value) || 0;
      if (end <= start + 0.1) {
        setStatus("End time must be after start time.", true);
        return;
      }

      applyTrimBtn.disabled = true;
      uploadPrivateBtn.disabled = true;
      uploadFeedBtn.disabled = true;
      setStatus("Loading lossless trimmer (first time takes ~3s)...");

      try {
        const ff = await loadFFmpeg();
        setStatus("Trimming " + fmtTime(start) + " → " + fmtTime(end) + "...");
        const ext = (file.name.match(/\.[a-z0-9]+$/i) || [".mp4"])[0].toLowerCase();
        const inName = "input" + ext;
        const outName = "output.mp4";
        const buf = new Uint8Array(await file.arrayBuffer());
        await ff.writeFile(inName, buf);
        await ff.exec([
          "-ss", start.toFixed(2),
          "-to", end.toFixed(2),
          "-i", inName,
          "-c", "copy",
          "-movflags", "+faststart",
          outName,
        ]);
        const outData = await ff.readFile(outName);
        await ff.deleteFile(inName).catch(() => {});
        await ff.deleteFile(outName).catch(() => {});

        const baseName = file.name.replace(/\.[^.]+$/, "");
        const trimmedFile = new File([outData.buffer], baseName + "-trimmed.mp4", { type: "video/mp4" });
        stagedFiles = [trimmedFile];
        closeTrimmer();
        updateStagedUI();
        setStatus("Trimmed cleanly (" + fmtSize(trimmedFile.size) + ") — ready to upload.");
      } catch (err) {
        setStatus("Trim failed: " + (err.message || err) + " (original file kept)", true);
      } finally {
        applyTrimBtn.disabled = false;
        uploadPrivateBtn.disabled = false;
        uploadFeedBtn.disabled = false;
      }
    };

    function getVideoDuration(file) {
      return new Promise((resolve) => {
        const v = document.createElement("video");
        const u = URL.createObjectURL(file);
        v.preload = "metadata";
        v.onloadedmetadata = () => {
          const d = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 30;
          URL.revokeObjectURL(u);
          resolve(d);
        };
        v.onerror = () => {
          URL.revokeObjectURL(u);
          resolve(30);
        };
        v.src = u;
      });
    }

    shrinkBtn.onclick = async () => {
      if (stagedFiles.length !== 1 || !isVideoFile(stagedFiles[0])) return;
      const file = stagedFiles[0];
      shrinkBtn.disabled = true;
      remuxBtn.disabled = true;
      trimToggleBtn.disabled = true;
      uploadPrivateBtn.disabled = true;
      uploadFeedBtn.disabled = true;
      setStatus("Loading compressor (first time takes ~3s)...");
      clearTimeout(progressHideTimer);
      progWrap.style.display = "block";
      progBar.style.width = "0%";

      let onProg = null;
      try {
        const dur = await getVideoDuration(file);
        // Target ~8.5 MB for clips <= 60s (fits even free Discord) or ~40 MB for longer clips (fits Discord embed proxy)
        const targetMB = dur <= 60 ? 8.5 : 40;
        const audioKbps = 128;
        const totalKbps = Math.floor((targetMB * 8192) / Math.max(dur, 1));
        const videoKbps = Math.max(350, Math.min(4500, totalKbps - audioKbps));

        const ff = await loadFFmpeg();
        onProg = ({ progress }) => {
          const pct = Math.max(0, Math.min(100, Math.round((progress || 0) * 100)));
          progBar.style.width = pct + "%";
          setStatus("Shrinking for Discord (" + pct + "%)...");
        };
        ff.on("progress", onProg);

        setStatus("Shrinking " + fmtSize(file.size) + " → ~" + targetMB + " MB for Discord...");
        const ext = (file.name.match(/\.[a-z0-9]+$/i) || [".mp4"])[0].toLowerCase();
        const inName = "shrink_in" + ext;
        const outName = "shrink_out.mp4";
        await ff.writeFile(inName, new Uint8Array(await file.arrayBuffer()));
        const code = await ff.exec([
          "-i", inName,
          "-c:v", "libx264",
          "-preset", "ultrafast",
          "-tune", "zerolatency",
          "-b:v", videoKbps + "k",
          "-maxrate", Math.round(videoKbps * 1.2) + "k",
          "-bufsize", Math.round(videoKbps * 2) + "k",
          "-vf", "fps=30,scale='min(1280,iw)':-2",
          "-pix_fmt", "yuv420p",
          "-c:a", "aac",
          "-b:a", audioKbps + "k",
          "-movflags", "+faststart",
          outName,
        ]);
        if (code !== 0) throw new Error("FFmpeg exited with code " + code);

        const outData = await ff.readFile(outName);
        await ff.deleteFile(inName).catch(() => {});
        await ff.deleteFile(outName).catch(() => {});

        const baseName = file.name.replace(/\.[^.]+$/, "");
        const shrunkFile = new File([outData.buffer], baseName + "-discord.mp4", { type: "video/mp4" });
        const origSize = file.size;
        stagedFiles = [shrunkFile];
        closeTrimmer();
        updateStagedUI();
        progBar.style.width = "100%";
        setStatus("Shrunk " + fmtSize(origSize) + " → " + fmtSize(shrunkFile.size) + " — ready for Discord!");
      } catch (err) {
        setStatus("Shrink failed: " + (err.message || err) + " (original kept)", true);
      } finally {
        if (ffmpegInstance && onProg) {
          try { ffmpegInstance.off("progress", onProg); } catch (e) {}
        }
        shrinkBtn.disabled = false;
        remuxBtn.disabled = false;
        trimToggleBtn.disabled = false;
        uploadPrivateBtn.disabled = false;
        uploadFeedBtn.disabled = false;
        hideProgressSoon();
      }
    };

    remuxBtn.onclick = async () => {
      if (stagedFiles.length !== 1) return;
      const file = stagedFiles[0];
      remuxBtn.disabled = true;
      trimToggleBtn.disabled = true;
      uploadPrivateBtn.disabled = true;
      uploadFeedBtn.disabled = true;
      setStatus("Loading converter (first time takes ~3s)...");
      try {
        const ff = await loadFFmpeg();
        const ext = (file.name.match(/\.[a-z0-9]+$/i) || [".mkv"])[0].toLowerCase();
        const inName = "conv_in" + ext;
        const outName = "conv_out.mp4";
        await ff.writeFile(inName, new Uint8Array(await file.arrayBuffer()));

        const canTryFastRemux = /\.(mkv|mov|flv|ts|m4v)$/i.test(ext);
        let converted = false;

        if (canTryFastRemux) {
          setStatus("Converting " + file.name + " to .mp4 (fast lossless remux)...");
          const code = await ff.exec(["-i", inName, "-c", "copy", "-movflags", "+faststart", outName]);
          if (code === 0) converted = true;
        }

        if (!converted) {
          await ff.deleteFile(outName).catch(() => {});
          setStatus("Re-encoding " + file.name + " to H.264 .mp4 (may take a moment)...");
          const code = await ff.exec([
            "-i", inName,
            "-c:v", "libx264",
            "-preset", "ultrafast",
            "-crf", "22",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "192k",
            "-movflags", "+faststart",
            outName,
          ]);
          if (code !== 0) throw new Error("FFmpeg exited with code " + code);
        }

        const outData = await ff.readFile(outName);
        await ff.deleteFile(inName).catch(() => {});
        await ff.deleteFile(outName).catch(() => {});
        const baseName = file.name.replace(/\.[^.]+$/, "");
        const mp4File = new File([outData.buffer], baseName + ".mp4", { type: "video/mp4" });
        stagedFiles = [mp4File];
        closeTrimmer();
        updateStagedUI();
        setStatus("Converted to .mp4 (" + fmtSize(mp4File.size) + ") — ready for Discord & Feed.");
      } catch (err) {
        setStatus("Convert failed: " + (err.message || err) + " (original kept)", true);
      } finally {
        remuxBtn.disabled = false;
        trimToggleBtn.disabled = false;
        uploadPrivateBtn.disabled = false;
        uploadFeedBtn.disabled = false;
      }
    };

    async function loadScriptOnce(src, globalName) {
      if (window[globalName]) return window[globalName];
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error("Failed to load " + src));
        document.head.appendChild(s);
      });
      return window[globalName];
    }

    async function gpuCompressMp4(file, onProgress) {
      if (typeof VideoDecoder === "undefined" || typeof VideoEncoder === "undefined") {
        throw new Error("WebCodecs unavailable");
      }
      const MP4Box = await loadScriptOnce(
        "https://cdn.jsdelivr.net/npm/mp4box@0.5.3/dist/mp4box.all.min.js",
        "MP4Box"
      );
      const Mp4Muxer = await loadScriptOnce(
        "https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.min.js",
        "Mp4Muxer"
      );

      return await new Promise((resolve, reject) => {
        const mp4file = MP4Box.createFile();
        let videoTrack = null;
        let audioTrack = null;
        let totalSamples = 0;
        let decodedCount = 0;
        let encodedCount = 0;
        let lastEncodedTs = -1e9;
        let decoder = null;
        let encoder = null;
        let muxer = null;
        let muxerOptions = null;
        let audioInitSent = false;
        let failed = false;
        let readyPromise = null;

        function fail(err) {
          if (failed) return;
          failed = true;
          try { if (decoder && decoder.state !== "closed") decoder.close(); } catch {}
          try { if (encoder && encoder.state !== "closed") encoder.close(); } catch {}
          reject(err instanceof Error ? err : new Error(String(err)));
        }

        function getVideoDescription(track) {
          const DS = MP4Box.DataStream || window.DataStream;
          const trak = mp4file.getTrackById(track.id);
          for (const entry of trak.mdia.minf.stbl.stsd.entries) {
            const box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C;
            if (box) {
              const stream = new DS(undefined, 0, DS.BIG_ENDIAN);
              box.write(stream);
              return new Uint8Array(stream.buffer, 8, stream.position - 8);
            }
          }
          return undefined;
        }

        mp4file.onError = (e) => fail(e);

        mp4file.onReady = (info) => {
          readyPromise = (async () => {
            try {
              videoTrack = info.videoTracks[0];
              audioTrack = info.audioTracks[0] || null;
              if (!videoTrack) throw new Error("No video track found");
              totalSamples = videoTrack.nb_samples || 1;

              const srcW = videoTrack.video.width;
              const srcH = videoTrack.video.height;
              const scale = srcW > 1920 ? 1920 / srcW : 1;
              const outW = Math.max(2, Math.round((srcW * scale) / 2) * 2);
              const outH = Math.max(2, Math.round((srcH * scale) / 2) * 2);

              const desc = getVideoDescription(videoTrack);
              const decConfig = {
                codec: videoTrack.codec,
                codedWidth: srcW,
                codedHeight: srcH,
              };
              if (desc) decConfig.description = desc;

              const decSupport = await VideoDecoder.isConfigSupported(decConfig);
              if (!decSupport.supported) throw new Error("Unsupported source codec: " + videoTrack.codec);

              let encCodec = "avc1.4d002a";
              let encConfig = {
                codec: encCodec,
                width: outW,
                height: outH,
                bitrate: 5_000_000,
                framerate: 30,
                hardwareAcceleration: "prefer-hardware",
              };
              let encSupport = await VideoEncoder.isConfigSupported(encConfig);
              if (!encSupport.supported) {
                encCodec = "avc1.42002a";
                encConfig = { ...encConfig, codec: encCodec, hardwareAcceleration: "no-preference" };
                encSupport = await VideoEncoder.isConfigSupported(encConfig);
                if (!encSupport.supported) throw new Error("H.264 VideoEncoder not supported");
              }

              muxerOptions = {
                target: new Mp4Muxer.ArrayBufferTarget(),
                video: { codec: "avc", width: outW, height: outH },
                firstTimestampBehavior: "offset",
                fastStart: "in-memory",
              };
              if (audioTrack && (audioTrack.codec || "").startsWith("mp4a")) {
                muxerOptions.audio = {
                  codec: "aac",
                  numberOfChannels: audioTrack.audio.channel_count || 2,
                  sampleRate: audioTrack.audio.sample_rate || 48000,
                };
              } else {
                audioTrack = null;
              }
              muxer = new Mp4Muxer.Muxer(muxerOptions);

              const scaleCanvas = typeof OffscreenCanvas !== "undefined"
                ? new OffscreenCanvas(outW, outH)
                : Object.assign(document.createElement("canvas"), { width: outW, height: outH });
              const scaleCtx = scaleCanvas.getContext("2d", { alpha: false });
              if (!scaleCtx) throw new Error("2D canvas context unavailable");

              encoder = new VideoEncoder({
                output: (chunk, meta) => {
                  if (!failed) muxer.addVideoChunk(chunk, meta);
                },
                error: (err) => fail(err),
              });
              encoder.configure(encConfig);

              decoder = new VideoDecoder({
                output: (frame) => {
                  if (failed) { frame.close(); return; }
                  const ts = frame.timestamp;
                  if (ts - lastEncodedTs >= 30_000) {
                    lastEncodedTs = ts;
                    const keyFrame = encodedCount % 60 === 0;
                    encodedCount++;
                    scaleCtx.drawImage(frame, 0, 0, outW, outH);
                    const outFrame = new VideoFrame(scaleCanvas, {
                      timestamp: ts,
                      duration: frame.duration || 33_333,
                    });
                    encoder.encode(outFrame, { keyFrame });
                    outFrame.close();
                  }
                  frame.close();
                },
                error: (err) => fail(err),
              });
              decoder.configure(decConfig);

              mp4file.setExtractionOptions(videoTrack.id, null, { nbSamples: 60 });
              if (audioTrack) {
                mp4file.setExtractionOptions(audioTrack.id, null, { nbSamples: 200 });
              }
              mp4file.start();
            } catch (err) {
              fail(err);
            }
          })();
        };

        mp4file.onSamples = (id, user, samples) => {
          if (failed) return;
          if (videoTrack && id === videoTrack.id) {
            for (const s of samples) {
              const chunk = new EncodedVideoChunk({
                type: s.is_sync ? "key" : "delta",
                timestamp: Math.round((s.cts * 1_000_000) / s.timescale),
                duration: Math.round((s.duration * 1_000_000) / s.timescale),
                data: s.data,
              });
              decoder.decode(chunk);
              decodedCount++;
            }
            if (onProgress) {
              onProgress(Math.min(96, Math.round((decodedCount / totalSamples) * 96)));
            }
          } else if (audioTrack && id === audioTrack.id) {
            for (const s of samples) {
              const ts = Math.round((s.cts * 1_000_000) / s.timescale);
              const dur = Math.round((s.duration * 1_000_000) / s.timescale);
              const meta = !audioInitSent
                ? {
                    decoderConfig: {
                      codec: audioTrack.codec,
                      numberOfChannels: audioTrack.audio.channel_count || 2,
                      sampleRate: audioTrack.audio.sample_rate || 48000,
                    },
                  }
                : undefined;
              audioInitSent = true;
              muxer.addAudioChunkRaw(s.data, s.is_sync ? "key" : "delta", ts, dur, meta);
            }
          }
        };

        (async () => {
          try {
            const CHUNK = 4 * 1024 * 1024;
            let offset = 0;
            while (offset < file.size) {
              if (failed) return;
              if (readyPromise) await readyPromise;
              while (
                !failed &&
                ((decoder && decoder.decodeQueueSize > 24) ||
                  (encoder && encoder.encodeQueueSize > 12))
              ) {
                await new Promise((r) => setTimeout(r, 12));
              }
              const slice = file.slice(offset, offset + CHUNK);
              const buf = await slice.arrayBuffer();
              buf.fileStart = offset;
              mp4file.appendBuffer(buf);
              offset += buf.byteLength;
            }
            if (readyPromise) await readyPromise;
            mp4file.flush();
            if (!decoder || !encoder || !muxer) {
              throw new Error("Could not parse MP4 tracks");
            }
            if (decodedCount === 0) {
              throw new Error("No video samples extracted (moov at EOF)");
            }
            if (onProgress) onProgress(98);
            await decoder.flush();
            await encoder.flush();
            decoder.close();
            encoder.close();
            muxer.finalize();
            if (onProgress) onProgress(100);
            const outBuf = muxerOptions.target.buffer;
            const baseName = file.name.replace(/\.[^.]+$/, "");
            resolve(new File([outBuf], baseName + "-1080p30.mp4", { type: "video/mp4" }));
          } catch (err) {
            fail(err);
          }
        })();
      });
    }

    keepQualityBtn.onclick = () => {
      qualityChosen = true;
      updateStagedUI();
      slugInput.focus();
    };

    compressChoiceBtn.onclick = async () => {
      if (stagedFiles.length !== 1 || !isVideoFile(stagedFiles[0])) return;
      const file = stagedFiles[0];
      keepQualityBtn.disabled = true;
      compressChoiceBtn.disabled = true;
      trimToggleBtn.disabled = true;
      setStatus("(=^･ω･^=) starting GPU 1080p30 compressor...");
      clearTimeout(progressHideTimer);
      progWrap.style.display = "block";
      progBar.style.width = "0%";

      let onProg = null;
      try {
        const ext = (file.name.match(/\.[a-z0-9]+$/i) || [".mp4"])[0].toLowerCase();
        const origSize = file.size;
        let compFile = null;

        // Fast GPU hardware path for MP4/MOV
        let gpuSkipReason = "";
        if (/\.(mp4|mov|m4v)$/i.test(ext) && typeof VideoEncoder !== "undefined") {
          try {
            compFile = await gpuCompressMp4(file, (pct) => {
              progBar.style.width = pct + "%";
              setStatus("(=^･ω･^=) GPU compressing to 1080p 30fps (" + pct + "%)...");
            });
          } catch (gpuErr) {
            gpuSkipReason = gpuErr && gpuErr.message ? gpuErr.message : String(gpuErr);
            compFile = null;
          }
        }

        // Universal FFmpeg fallback for .mkv/.wmv/unsupported codecs
        if (!compFile) {
          setStatus(
            gpuSkipReason
              ? "(=^･ω･^=) GPU skipped (" + gpuSkipReason + "), using CPU..."
              : "(=^･ω･^=) loading fallback compressor..."
          );
          const ff = await loadFFmpeg();
          onProg = ({ progress }) => {
            const pct = Math.max(0, Math.min(100, Math.round((progress || 0) * 100)));
            progBar.style.width = pct + "%";
            setStatus(
              "(=^･ω･^=) CPU compressing to 1080p 30fps (" +
                pct +
                "%)" +
                (gpuSkipReason ? " [" + gpuSkipReason + "]" : "") +
                "..."
            );
          };
          ff.on("progress", onProg);

          const inName = "comp_in" + ext;
          const outName = "comp_out.mp4";
          await ff.writeFile(inName, new Uint8Array(await file.arrayBuffer()));

          const copyAudio = /\.(mp4|mov|m4v)$/i.test(ext);
          const args = [
            "-i", inName,
            "-c:v", "libx264",
            "-preset", "ultrafast",
            "-tune", "zerolatency",
            "-crf", "23",
            "-vf", "fps=30,scale='min(1920,iw)':-2",
            "-pix_fmt", "yuv420p",
          ];
          if (copyAudio) {
            args.push("-c:a", "copy");
          } else {
            args.push("-c:a", "aac", "-b:a", "160k");
          }
          args.push("-movflags", "+faststart", outName);

          let code = await ff.exec(args);
          if (code !== 0 && copyAudio) {
            await ff.deleteFile(outName).catch(() => {});
            const fallbackArgs = args.slice(0, args.indexOf("-c:a")).concat(["-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", outName]);
            code = await ff.exec(fallbackArgs);
          }
          if (code !== 0) throw new Error("FFmpeg exited with code " + code);

          const outData = await ff.readFile(outName);
          await ff.deleteFile(inName).catch(() => {});
          await ff.deleteFile(outName).catch(() => {});

          const baseName = file.name.replace(/\.[^.]+$/, "");
          compFile = new File([outData.buffer], baseName + "-1080p30.mp4", { type: "video/mp4" });
        }

        stagedFiles = [compFile];
        qualityChosen = true;
        closeTrimmer();
        updateStagedUI();
        progBar.style.width = "100%";
        setStatus("Compressed " + fmtSize(origSize) + " → " + fmtSize(compFile.size) + " (1080p 30fps) (=^･ω･^=)");
        slugInput.focus();
      } catch (err) {
        setStatus("Compress failed: " + (err.message || err) + " — click Keep Quality or try again.", true);
      } finally {
        if (ffmpegInstance && onProg) {
          try { ffmpegInstance.off("progress", onProg); } catch (e) {}
        }
        keepQualityBtn.disabled = false;
        compressChoiceBtn.disabled = false;
        trimToggleBtn.disabled = false;
        hideProgressSoon();
      }
    };

    function updateStagedUI() {
      if (!stagedFiles.length) {
        stagedBar.classList.remove("show");
        qualityGate.style.display = "none";
        uploadActions.classList.remove("show");
        shrinkBtn.style.display = "none";
        remuxBtn.style.display = "none";
        trimToggleBtn.style.display = "none";
        closeTrimmer();
        return;
      }
      const total = stagedFiles.reduce((acc, f) => acc + (f.size || 0), 0);
      stagedName.textContent =
        stagedFiles.length === 1
          ? stagedFiles[0].name + " · " + fmtSize(stagedFiles[0].size)
          : stagedFiles.length + " files selected · " + fmtSize(total);
      const singleVideo = stagedFiles.length === 1 && isVideoFile(stagedFiles[0]);
      const isMp4 = singleVideo && /\.mp4$/i.test(stagedFiles[0].name || "");
      trimToggleBtn.style.display = singleVideo ? "inline-block" : "none";
      shrinkBtn.style.display = singleVideo && qualityChosen && stagedFiles[0].size > 10 * 1024 * 1024 ? "inline-block" : "none";
      remuxBtn.style.display = singleVideo && qualityChosen && !isMp4 ? "inline-block" : "none";
      stagedBar.classList.add("show");

      if (singleVideo && !qualityChosen) {
        qualityGate.style.display = "flex";
        uploadActions.classList.remove("show");
      } else {
        qualityGate.style.display = "none";
        uploadActions.classList.add("show");
      }
    }

    function stageFiles(files) {
      if (uploadRunning) return;
      closeTrimmer();
      stagedFiles = Array.from(files);
      completedInBatch = 0;
      qualityChosen = false;
      setStatus("");
      resultEl.style.display = "none";
      updateStagedUI();
      if (!(stagedFiles.length === 1 && isVideoFile(stagedFiles[0]))) {
        slugInput.focus();
      }
    }

    clearStagedBtn.onclick = () => {
      if (uploadRunning) return;
      stagedFiles = [];
      completedInBatch = 0;
      qualityChosen = false;
      updateStagedUI();
      setStatus("");
    };

    function hideProgressSoon() {
      clearTimeout(progressHideTimer);
      progressHideTimer = setTimeout(() => { progWrap.style.display = "none"; }, 600);
    }

    async function postUploadJson(path, body) {
      const res = await fetch(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Passphrase": activePass,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout?.(25000),
      });
      if (res.ok) return res.json();
      const error = new Error(await res.text() || "Upload request failed (" + res.status + ")");
      error.status = res.status;
      throw error;
    }

    function sendUpload(method, url, body, headers, onProgress, onSent) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url, true);
        for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);

        let idleTimer;
        const armIdleTimer = (delay = 60000) => {
          clearTimeout(idleTimer);
          idleTimer = setTimeout(() => xhr.abort(), delay);
        };
        xhr.upload.onprogress = (event) => {
          armIdleTimer();
          if (event.lengthComputable) onProgress(event.loaded, event.total);
        };
        xhr.upload.onload = () => {
          armIdleTimer(method === "POST" ? 120000 : 60000);
          onSent?.();
        };
        xhr.onloadend = () => clearTimeout(idleTimer);
        xhr.onerror = () => reject(new Error("Network error during upload"));
        xhr.onabort = () => reject(new Error("Upload stalled"));
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch {
              reject(new Error("Could not read the upload response"));
            }
            return;
          }
          const error = new Error(method === "POST" && xhr.responseText
            ? xhr.responseText
            : "Drive upload failed (" + xhr.status + ")");
          error.status = xhr.status;
          reject(error);
        };
        xhr.send(body);
        armIdleTimer();
      });
    }

    async function uploadToDrive(file, slug, mimeType, onProgress) {
      let upload = pendingDriveUploads.get(file);
      if (!upload || (!upload.file && upload.slug !== slug)) {
        upload = { slug };
        pendingDriveUploads.set(file, upload);
      }
      if (upload.file) return upload.file;

      for (let attempt = 0; ; attempt++) {
        let offset = 0;
        try {
          if (upload.url) {
            const status = await postUploadJson("/api/upload-session/status", {
              uploadUrl: upload.url,
              size: file.size,
            });
            if (status.file) {
              upload.file = status.file;
              return upload.file;
            }
            offset = status.offset;
            onProgress(offset);
            setStatus(offset
              ? "Resuming " + file.name + " from " + fmtSize(offset) + "..."
              : "Retrying " + file.name + "...");
          } else {
            const session = await postUploadJson("/api/upload-session", {
              name: file.name,
              mimeType,
              size: file.size,
              slug: slug || undefined,
            });
            upload.url = session.uploadUrl;
          }

          const headers = { "Content-Type": mimeType };
          if (offset > 0) headers["Content-Range"] = "bytes " + offset + "-" + (file.size - 1) + "/" + file.size;
          const data = await sendUpload("PUT", upload.url, file.slice(offset), headers,
            (loaded) => onProgress(offset + loaded));
          if (!data?.id) throw new Error("Drive did not return the uploaded file");
          upload.file = data;
          return data;
        } catch (err) {
          if (err.status === 410) {
            upload.url = null;
            throw new Error("The Drive upload session expired. Retry to start a new upload.");
          }
          const retryable = !err.status || [308, 404, 408, 429].includes(err.status) || err.status >= 500;
          if (!upload.url || !retryable || attempt >= 3) throw err;
          setStatus("Upload interrupted. Reconnecting...");
          await new Promise((resolve) => setTimeout(resolve, 750 * 2 ** attempt));
        }
      }
    }

    async function uploadFile(file, customSlug, expiry, postToFeed) {
      setStatus("Uploading " + file.name + " (" + fmtSize(file.size) + ")...");
      progBar.style.width = "0%";
      const onProgress = (loaded) => {
        progBar.style.width = Math.floor((loaded / file.size) * 100) + "%";
      };

      if (file.size > 20 * 1024 * 1024) {
        const mimeType = file.type || "application/octet-stream";
        const driveData = await uploadToDrive(file, customSlug, mimeType, onProgress);
        progBar.style.width = "100%";
        setStatus("Creating share link...");
        const data = await postUploadJson("/api/register-link", {
          driveId: driveData.id,
          name: driveData.name || file.name,
          mimeType: driveData.mimeType || mimeType,
          size: driveData.size || String(file.size),
          slug: customSlug || undefined,
          expiry: expiry || undefined,
          feed: postToFeed || undefined,
          title: postToFeed ? customSlug : undefined,
        });
        return data.url;
      }

      const form = new FormData();
      form.append("file", file);
      if (customSlug) form.append("slug", customSlug);
      if (expiry) form.append("expiry", expiry);
      if (postToFeed) {
        form.append("feed", "1");
        form.append("title", customSlug);
      }
      const data = await sendUpload("POST", "/api/upload", form, { "X-Passphrase": activePass },
        (loaded, total) => {
          progBar.style.width = Math.floor((loaded / total) * 100) + "%";
        }, () => {
          progBar.style.width = "100%";
          setStatus("Saving to Drive and creating share link...");
        });
      return data.url;
    }

    async function runStagedUpload(postToFeed) {
      if (!activePass || !stagedFiles.length || uploadRunning || pasteRunning || uploadPrivateBtn.disabled) return;
      const customSlug = slugInput.value.trim();
      const expiry = expirySelect.value;
      if (postToFeed && !customSlug) {
        slugInput.classList.add("err-border");
        slugInput.focus();
        setStatus("Add a slug / name to upload to the feed.", true);
        setTimeout(() => slugInput.classList.remove("err-border"), 1200);
        return;
      }
      const controls = [uploadPrivateBtn, uploadFeedBtn, clearStagedBtn, trimToggleBtn, applyTrimBtn,
        shrinkBtn, remuxBtn, slugInput, expirySelect, fileInput, pasteSubmitBtn, lockBtn];
      uploadRunning = true;
      for (const control of controls) control.disabled = true;
      closeTrimmer();
      clearTimeout(progressHideTimer);
      progWrap.style.display = "block";
      resultEl.style.display = "none";
      let lastUrl;
      let uploadError;
      try {
        while (stagedFiles.length) {
          const suffix = "-" + (completedInBatch + 1);
          const slug = completedInBatch === 0
            ? customSlug
            : postToFeed ? customSlug.slice(0, 48 - suffix.length) + suffix : "";
          const file = stagedFiles[0];
          lastUrl = await uploadFile(file, slug, expiry, postToFeed);
          stagedFiles.shift();
          pendingDriveUploads.delete(file);
          completedInBatch++;
          qualityChosen = true;
          updateStagedUI();
        }
        slugInput.value = "";
        completedInBatch = 0;
      } catch (err) {
        uploadError = err;
      } finally {
        uploadRunning = false;
        for (const control of controls) control.disabled = false;
        hideProgressSoon();
      }
      if (lastUrl) {
        showResult(lastUrl);
        loadRecent();
        if (postToFeed) loadFeed();
      }
      if (uploadError) setStatus((uploadError.message || "Upload failed") + " Retry the remaining files.", true);
    }
    uploadPrivateBtn.onclick = () => runStagedUpload(false);
    uploadFeedBtn.onclick = () => runStagedUpload(true);

    async function uploadPaste(text, filename) {
      if (uploadRunning || pasteRunning || !activePass || !text.trim()) return;
      pasteRunning = true;
      pasteSubmitBtn.disabled = true;
      setStatus("Uploading text...");
      resultEl.style.display = "none";
      try {
        const res = await fetch("/api/paste", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Passphrase": activePass,
          },
          body: JSON.stringify({
            text,
            filename: filename || undefined,
            slug: slugInput.value.trim() || undefined,
            expiry: expirySelect.value || undefined,
          }),
        });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        slugInput.value = "";
        pasteText.value = "";
        pasteFilename.value = "";
        pasteBox.classList.remove("open");
        pasteToggleBtn.textContent = "paste text";
        showResult(data.url);
        loadRecent();
      } catch (err) {
        setStatus(err.message || "Paste upload failed", true);
      } finally {
        pasteRunning = false;
        pasteSubmitBtn.disabled = false;
      }
    }

    pasteToggleBtn.onclick = () => {
      const open = pasteBox.classList.toggle("open");
      pasteToggleBtn.textContent = open ? "close paste" : "paste text";
      if (open) pasteText.focus();
    };

    pasteSubmitBtn.onclick = () => {
      uploadPaste(pasteText.value, pasteFilename.value.trim());
    };

    dropzone.onclick = () => fileInput.click();
    fileInput.onchange = (e) => {
      if (e.target.files.length) stageFiles(e.target.files);
      fileInput.value = "";
    };
    dropzone.ondragover = (e) => { e.preventDefault(); dropzone.classList.add("drag"); };
    dropzone.ondragleave = () => dropzone.classList.remove("drag");
    dropzone.ondrop = (e) => {
      e.preventDefault();
      dropzone.classList.remove("drag");
      if (e.dataTransfer.files.length) stageFiles(e.dataTransfer.files);
    };

    window.addEventListener("paste", (e) => {
      if (!activePass) return;
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      const isTyping = tag === "INPUT" || tag === "TEXTAREA";
      const files = e.clipboardData && e.clipboardData.files;
      if (files && files.length) {
        stageFiles(files);
        return;
      }
      if (!isTyping) {
        const text = e.clipboardData && e.clipboardData.getData("text/plain");
        if (text && text.trim()) {
          uploadPaste(text, "");
        }
      }
    });

    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(resultLink.href);
        copyBtn.textContent = "copied";
        setTimeout(() => (copyBtn.textContent = "copy"), 1500);
      } catch (e) {}
    };

    refreshBtn.onclick = loadRecent;

    sharexBtn.onclick = () => {
      const cfg = {
        Version: "16.1.0",
        Name: ${JSON.stringify(safeName)},
        DestinationType: "ImageUploader, FileUploader",
        RequestMethod: "POST",
        RequestURL: ORIGIN + "/api/upload",
        Headers: { "X-Passphrase": activePass || "YOUR_PASSPHRASE" },
        Body: "MultipartFormData",
        FileFormName: "file",
        URL: "{json:url}",
      };
      const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "drivebox.sxcu";
      a.click();
    };
  </script>
</body>
</html>`;
}
