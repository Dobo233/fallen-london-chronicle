// ==UserScript==
// @name         沦敦故事回顾 Fallen London Chronicle
// @namespace    fl-chronicle
// @version      1.7.0
// @description  自动完整记录沦敦（Fallen London）里每一次选择的故事、选项与结果原文，可搜索、星标、笔记、导出，不丢一个字。
// @author       Dobo233
// @homepageURL  https://github.com/Dobo233/fallen-london-chronicle
// @supportURL   https://github.com/Dobo233/fallen-london-chronicle/issues
// @downloadURL  https://raw.githubusercontent.com/Dobo233/fallen-london-chronicle/main/dist/fallen-london-chronicle.user.js
// @updateURL    https://raw.githubusercontent.com/Dobo233/fallen-london-chronicle/main/dist/fallen-london-chronicle.user.js
// @license      MIT
// @match        https://www.fallenlondon.com/*
// @match        https://fallenlondon.com/*
// @run-at       document-start
// @grant        none
// @inject-into  page
// @noframes
// ==/UserScript==
(function () {
var FLC_CSS = ":host { all: initial; }\n* { box-sizing: border-box; }\n.root {\n  --bg: #1d1d1d; --panel: #222222; --card: #2a2825; --line: #444037;\n  --ink: rgb(189, 178, 158); --muted: rgb(140, 130, 112); --accent: rgb(252, 172, 0); --accent2: rgb(146, 209, 213); --danger: rgb(177, 24, 24);\n  font-family: Roboto, Helvetica, Arial, \"Noto Sans SC\", \"Microsoft YaHei\", \"PingFang SC\", sans-serif;\n  color: var(--ink); font-size: 15px; line-height: 1.65;\n}\n.fabbar { position: fixed; right: 18px; bottom: 18px; z-index: 2147483000; display: flex; align-items: stretch; gap: 6px; }\n.fab {\n  min-width: 52px; height: 46px; padding: 0 16px; border-radius: 0;\n  background: rgb(66, 104, 107); color: rgb(185, 225, 228); border: 1px solid rgb(45, 82, 86);\n  box-shadow: 0 4px 16px rgba(0,0,0,.45); cursor: pointer;\n  font: 700 14px/46px \"Roboto Slab\", Georgia, \"Noto Serif SC\", serif; letter-spacing: .05em; box-shadow: inset 0 0 0 1px rgb(95,149,155), rgba(0,0,0,.5) 0 3px 6px;\n  display: flex; align-items: center; gap: 6px; user-select: none;\n}\n.fab:hover { background: rgb(82, 128, 132); }\n.fab .badge { font: 600 11px/18px system-ui, sans-serif; background: var(--accent2); color: #10201c; border-radius: 9px; padding: 0 6px; }\n.fab .badge:empty { display: none; }\n.fab.flash { animation: flash .9s ease; }\n.fab.warn { border-color: var(--danger); }\n@keyframes flash { 0% { box-shadow: 0 0 0 0 rgba(201,164,90,.9);} 100% { box-shadow: 0 0 0 16px rgba(201,164,90,0);} }\n\n.overlay { position: fixed; inset: 0; z-index: 2147483001; background: rgba(8,6,4,.72); display: flex; justify-content: center; }\n.overlay.hidden, .hidden { display: none !important; }\n.viewer .overlay { position: static; background: none; min-height: 100vh; }\n.panel { width: min(1080px, 100%); height: 100%; background: var(--bg); display: flex; flex-direction: column; border-left: 1px solid var(--line); border-right: 1px solid var(--line); }\n.viewer .panel { height: auto; min-height: 100vh; }\nheader { position: sticky; top: 0; z-index: 2; background: var(--panel); border-bottom: 1px solid #303030; padding: 10px 16px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }\nheader .title { font: 700 19px \"Roboto Slab\", Georgia, \"Noto Serif SC\", serif; color: rgb(237, 227, 210); margin-right: 6px; white-space: nowrap; }\nheader .count { font-size: 12px; color: var(--muted); margin-left: 6px; }\nheader .grow { flex: 1 1 180px; min-width: 140px; }\ninput[type=search], select, textarea {\n  background: #161616; color: rgb(237, 227, 210); border: 1px solid #444037; border-radius: 0;\n  font: inherit; font-size: 14px; padding: 5px 9px;\n}\ninput[type=search] { width: 100%; }\nselect { max-width: 190px; }\nbutton {\n  background: rgb(66, 104, 107); color: rgb(185, 225, 228); border: 1px solid rgb(45, 82, 86); border-radius: 0;\n  font: 700 12.5px \"Roboto Slab\", Georgia, \"Noto Serif SC\", serif; letter-spacing: .05em; padding: 6px 12px; cursor: pointer; white-space: nowrap;\n  box-shadow: inset 0 0 0 1px rgb(95, 149, 155);\n}\nbutton:hover { background: rgb(82, 128, 132); border-color: rgb(63, 114, 119); color: rgb(185, 225, 228); }\nbutton.primary { background: rgb(66, 104, 107); border-color: rgb(45, 82, 86); color: rgb(185, 225, 228); }\nbutton.danger:hover { border-color: var(--danger); color: #f2b0a4; }\nlabel.chk { font-size: 13px; color: var(--muted); display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; cursor: pointer; }\n.drop { position: relative; }\n.menu { position: absolute; right: 0; top: calc(100% + 4px); z-index: 5; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 6px; min-width: 260px; box-shadow: 0 8px 24px rgba(0,0,0,.5); }\n.menu button { display: block; width: 100%; text-align: left; border: none; background: none; padding: 7px 10px; }\n.menu button:hover { background: #2f281d; }\n.menu .sep { border-top: 1px solid var(--line); margin: 5px 0; }\n.menu .hint { font-size: 12px; color: var(--muted); padding: 2px 10px 6px; }\n\n.settings { background: var(--panel); border-bottom: 1px solid var(--line); padding: 12px 18px; font-size: 14px; }\n.settings label { display: block; margin: 6px 0; cursor: pointer; }\n.settings .note { color: var(--muted); font-size: 12.5px; margin: 8px 0; }\n.settings .row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }\n\n.list { flex: 1; overflow-y: auto; padding: 8px 18px 60px; }\n.viewer .list { overflow: visible; }\n.day { font-size: 13px; color: var(--accent); letter-spacing: .1em; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 1px dashed var(--line); font-weight: normal; }\n.empty { text-align: center; color: var(--muted); padding: 60px 20px; }\n.empty .big { font-size: 18px; color: var(--ink); margin-bottom: 8px; }\n.dropzone { border: 2px dashed var(--line); border-radius: 12px; padding: 40px 20px; margin: 30px auto; max-width: 560px; }\n.dropzone.over { border-color: var(--accent); background: #221d14; }\n\n.rec { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 12px 16px 14px; margin: 10px 0; }\n.rec.starred { border-color: #8a6f3c; box-shadow: inset 3px 0 0 var(--accent); }\n.rec .meta { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: center; font-size: 12px; color: var(--muted); font-family: system-ui, \"Microsoft YaHei\", sans-serif; }\n.rec .meta .sp { flex: 1; }\n.rec .meta button { font-size: 12px; padding: 2px 8px; }\n.rec .meta button.on { color: #f0d79c; border-color: var(--accent); }\n.rec .crumb { margin-top: 6px; font-size: 14px; color: var(--accent2); }\n.rec .crumb .br { color: var(--ink); }\n.rec .crumb .arrow { color: var(--muted); margin: 0 4px; }\n.rec h3 { margin: 8px 0 4px; font-size: 18px; font-weight: 600; color: #f0d79c; }\n.rec h3 .tag { font-size: 11px; font-weight: normal; color: var(--muted); border: 1px solid var(--line); border-radius: 4px; padding: 0 5px; margin-left: 8px; vertical-align: middle; }\n.rec .tabs { display: flex; gap: 6px; margin: 6px 0 2px; }\n.rec .tabs button { font-size: 12px; padding: 2px 9px; }\n.rec .tabs button.on { background: #4a3a1c; color: #f0d79c; border-color: #8a6f3c; }\n.rec .body { white-space: normal; overflow-wrap: anywhere; }\n.rec .body p { margin: .5em 0; }\n.rec .body.pre { white-space: pre-wrap; }\n.rec details { margin-top: 6px; font-size: 14px; }\n.rec details summary { cursor: pointer; color: var(--muted); font-size: 13px; }\n.rec details .sub { border-left: 2px solid var(--line); padding: 2px 0 2px 12px; margin: 6px 0; color: #d4c8ae; }\n.rec details .sub b { color: var(--accent2); font-weight: normal; }\n.rec .msgs { margin: 8px 0 0; padding: 8px 12px; list-style: none; background: #1d1913; border-radius: 6px; font-size: 13.5px; color: #d4c8ae; }\n.rec .msgs li { padding: 2px 0; }\n.rec .msgs li + li { border-top: 1px dotted #3a3226; }\n.rec textarea.note { width: 100%; min-height: 54px; margin-top: 8px; resize: vertical; }\n.rec .notetext { margin-top: 8px; padding: 6px 10px; border-left: 3px solid var(--accent2); background: #1d1913; font-size: 13.5px; white-space: pre-wrap; }\n.rec pre.raw { max-height: 360px; overflow: auto; background: #0e0c09; color: #b9d1c8; font: 12px/1.45 Consolas, monospace; padding: 10px; border-radius: 6px; white-space: pre-wrap; word-break: break-all; }\nmark { background: #6b5320; color: #fff2cc; border-radius: 2px; }\n.more { display: block; margin: 16px auto; }\n.toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 2147483002; background: #2f281d; color: #f0d79c; border: 1px solid #8a6f3c; padding: 8px 16px; border-radius: 8px; font: 14px system-ui, \"Microsoft YaHei\", sans-serif; box-shadow: 0 6px 18px rgba(0,0,0,.5); }\n@media (max-width: 640px) {\n  header { padding: 8px 10px; }\n  .list { padding: 6px 10px 60px; }\n  select { max-width: 46vw; }\n}\n\n/* ================= 沦敦风格视图（按 fallenlondon.com 登录后页面的实测样式） ================= */\n.list.flview {\n  --fl-paper: rgb(237, 227, 210); --fl-tab: rgb(189, 178, 158); --fl-frame: rgb(137, 125, 103);\n  --fl-ink: rgb(40, 37, 32); --fl-muted: rgb(117, 107, 90); --fl-shadow: rgb(145, 133, 110) 0 2px 3px 0;\n  --fl-teal: rgb(66, 104, 107); --fl-teal-b: rgb(45, 82, 86); --fl-teal-t: rgb(185, 225, 228); --fl-link: rgb(63, 114, 119);\n  --fl-slab: \"Roboto Slab\", Georgia, Times, \"Noto Serif SC\", \"Source Han Serif SC\", \"SimSun\", serif;\n  --fl-sans: Roboto, Helvetica, Arial, \"Noto Sans SC\", \"Microsoft YaHei\", \"PingFang SC\", sans-serif;\n  background: #1d1d1d; color: var(--fl-ink);\n  font-family: var(--fl-sans); font-size: 14px; line-height: 1.45;\n  padding: 16px 12px 80px;\n}\n/* .tab-content + .tab-content__bordered-container */\n.flview .fl-tab { position: relative; z-index: 0; max-width: 750px; margin: 0 auto; padding: 16px; }\n.flview .fl-tab::before {\n  content: \"\"; position: absolute; inset: 0; z-index: -2; filter: brightness(.95);\n  background: var(--fl-tab) url(\"https://images.fallenlondon.com/static/bg-paper-dark.png\");\n}\n.flview .fl-tab::after { content: \" \"; position: absolute; inset: 4px; z-index: -1; border: 2px solid var(--fl-frame); pointer-events: none; }\n/* .heading--3.heading--hr */\n.flview .day {\n  font: 700 16.8px/1.45 var(--fl-slab); color: var(--fl-ink); letter-spacing: 0; text-align: left;\n  border: none; border-bottom: 2px solid var(--fl-muted); padding-bottom: .25em; margin: 1.5em 0 1em;\n}\n.flview .day:first-child { margin-top: 0; }\n.flview .empty { color: var(--fl-ink); }\n.flview .more { display: block; margin: 20px auto 0; }\n\n/* 记录之间：游戏的 hr */\n.flview .rec.fl { background: none; border: none; border-radius: 0; padding: 0; margin: 0; box-shadow: none; }\n.flview .rec.fl + .rec.fl { margin-top: 20px; padding-top: 20px; border-top: 2px solid var(--fl-tab); box-shadow: inset 0 1px 0 rgb(43, 43, 43); }\n.flview .rec .meta { color: var(--fl-muted); font: 12.5px var(--fl-sans); padding: 0 0 8px; }\n\n/* .button：Roboto Slab 700 13px 大写 */\n.flview button, .fl-btn {\n  display: inline-block; font: 700 12px/1.38 var(--fl-slab); letter-spacing: .05em; text-transform: uppercase;\n  padding: 4px 11px; border-radius: 0; border: 1px solid var(--fl-teal-b); cursor: pointer;\n  color: var(--fl-link); background: transparent; box-shadow: none;\n}\n.flview button:hover { color: #000; }\n.flview .rec .meta button { font-size: 11.5px; padding: 3px 9px; }\n.flview .rec .meta button.on { color: rgb(29, 29, 29); background: rgb(252, 172, 0); border-color: rgb(186, 127, 0); box-shadow: inset 0 0 0 1px rgb(255, 197, 74); }\n.flview .rec .meta button.danger:hover { color: rgb(236, 161, 161); background: rgb(177, 24, 24); border-color: rgb(90, 15, 15); }\n/* .button--primary */\n.flview .more, .fl-btn {\n  color: var(--fl-teal-t); background: var(--fl-teal); border: 1px solid var(--fl-teal-b);\n  box-shadow: inset 0 0 0 1px rgb(95, 149, 155), rgba(0, 0, 0, .5) 0 1px 2px 0;\n  padding: 10px 20px; font-size: 13px; line-height: normal;\n}\n.flview .more:hover { color: var(--fl-teal-t); background: rgb(82, 128, 132); border-color: var(--fl-link); }\n.fl-btn { cursor: default; }\n\n/* .media--root */\n.fl-root {\n  display: flex; position: relative; padding: 8px; color: var(--fl-ink);\n  background-color: var(--fl-paper);\n  background-image: url(\"https://images.fallenlondon.com/static/bg-paper-watermark.png\"), url(\"https://www.fallenlondon.com/img/bg-paper.png\");\n  background-position: 0 100%, 0 100%; background-repeat: no-repeat, repeat;\n  box-shadow: var(--fl-shadow);\n}\n.fl-storylet { margin-bottom: 0; }\n.fl-left { flex: none; padding: 0 10px 10px 0; }\n.fl-left:has(> .noimg) { display: none; }\n.fl-rootimg img { display: block; width: 93px; height: auto; }\n.fl-body { flex: 1 1 0%; min-width: 0; }\n.fl-h2 { margin: 0 40px 0 0; font: 700 20.16px/1.45 var(--fl-slab); color: var(--fl-ink); hyphens: auto; }\n.fl-h3 { margin: 0 40px 0 0; font: 700 16.8px/1.45 var(--fl-slab); color: var(--fl-ink); }\n.fl-desc { overflow-wrap: anywhere; hyphens: auto; }\n.fl-desc p { margin: 0 0 7px; text-align: justify; }\n.fl-desc p:last-child { margin-bottom: 0; }\n.fl-desc a { color: var(--fl-link); }\n.fl-desc.clamp { display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }\n.flview .fl-link { border: none; padding: 4px 0 0; color: var(--fl-link); text-transform: none; letter-spacing: 0; font: 700 13px var(--fl-sans); }\n.flview .fl-link:hover { color: rgb(37, 66, 69); }\n.flview .rec.fl.starred .fl-root { box-shadow: var(--fl-shadow), inset 0 0 0 2px rgb(252, 172, 0); }\n\n/* .branch.media--branch：缩进 8px，图在小卡片里 */\n.fl-branch {\n  display: flex; margin: 16px 0 0 8px; padding: 8px; color: var(--fl-ink);\n  background: var(--fl-paper) url(\"https://images.fallenlondon.com/static/bg-paper.png\");\n  box-shadow: var(--fl-shadow);\n}\n.fl-branch .fl-left { padding: 0 10px 0 0; }\n.fl-card { box-shadow: rgba(0, 0, 0, .12) 0 1px 3px, rgba(0, 0, 0, .24) 0 1px 2px; }\n.fl-card img { display: block; width: 76px; height: 99px; }\n.fl-branch .fl-desc p, .fl-branch .fl-desc { margin-top: 0; }\n.fl-buttons { display: flex; justify-content: flex-end; padding-top: 8px; }\n\n/* 结果 */\n.fl-outcome { margin-top: 16px; }\n.fl-outcome .tabs { margin: 4px 0 6px; }\n.flview .rec .tabs button { font-size: 11px; padding: 2px 9px; }\n.flview .rec .tabs button.on { color: var(--fl-teal-t); background: var(--fl-teal); border-color: var(--fl-teal-b); }\n.fl-pt { padding-top: 6px; }\n.fl-pt summary { cursor: pointer; color: var(--fl-muted); font-size: 13px; }\n\n/* .branch.media--quality-updates / .quality-update */\n.fl-qu {\n  display: flex; flex-direction: column; margin: 16px 0 0 8px; padding: 8px; color: var(--fl-ink); word-break: break-word;\n  background: var(--fl-paper) url(\"https://images.fallenlondon.com/static/bg-paper.png\");\n  box-shadow: var(--fl-shadow);\n}\n.fl-q { display: flex; margin-bottom: 16px; }\n.fl-q:last-child { margin-bottom: 0; }\n.fl-qleft { flex: none; margin-right: 8px; width: 36px; }\n.fl-qicon { line-height: 1px; box-shadow: rgba(0, 0, 0, .6) 0 1px 2px; }\n.fl-qicon img { display: block; width: 36px; height: 36px; }\n.fl-qicon.noimg { width: 36px; height: 36px; box-shadow: none; background: rgba(117, 107, 90, .2); }\n.fl-qtext { flex: 1; min-width: 0; }\n\n.flview .notetext { background: var(--fl-paper); border-left: 3px solid var(--fl-teal); color: var(--fl-ink); margin: 12px 0 0 8px; box-shadow: var(--fl-shadow); }\n.flview .rec textarea.note { background: #fffaf0; color: var(--fl-ink); border: 1px solid var(--fl-frame); border-radius: 0; font-family: var(--fl-sans); }\n.flview .rec pre.raw { margin-top: 12px; border-radius: 0; }\n.flview mark { background: rgb(255, 218, 138); color: #000; }\n.fl-doc-head { max-width: 750px; margin: 0 auto 14px; color: rgb(189, 178, 158); }\n.fl-doc-title { font: 700 24.19px \"Roboto Slab\", Georgia, \"Noto Serif SC\", serif; color: rgb(237, 227, 210); margin: 10px 0 2px; }\n.fl-doc-sub { color: rgb(117, 107, 90); margin: 0; }\n\n@media (max-width: 640px) {\n  .list.flview { padding: 8px 0 60px; }\n  .flview .fl-tab { padding: 12px; }\n  .fl-rootimg img { width: 62px; }\n  .fl-card img { width: 52px; height: 68px; }\n  .fl-h2, .fl-h3 { margin-right: 0; }\n}\n.flview > .empty, .flview > .empty .big { color: rgb(189, 178, 158); }\n.flview .dropzone { border-color: #444037; }\n\n.status { background: rgb(66, 104, 107); color: rgb(185, 225, 228); font-size: 13px; padding: 7px 16px; border-bottom: 1px solid rgb(45, 82, 86); }\n.rec .meta .jtag { font: 700 11px \"Roboto Slab\", Georgia, serif; letter-spacing: .05em; color: rgb(185, 225, 228); background: rgb(66, 104, 107); padding: 1px 7px; }\n.fl-journal { margin-top: 0; }\n.rec.fl .fl-jdate { font-size: 14px; margin: 2px 0 8px; color: var(--fl-muted); }\n.fl-jmsg, .fl-jmeta { margin-top: 8px; }\n.fl-jmeta { color: var(--fl-muted, #756b5a); font-size: 12.5px; }\n.fl-jmsg { font-style: italic; white-space: pre-wrap; }\n.rec.fl .fl-h3 { color: var(--fl-ink); margin: 0 40px 0 0; font: 700 16.8px/1.45 var(--fl-slab); }\n.rec.fl .fl-h2 { color: var(--fl-ink); }\n\n/* 全部选项：所选高亮，其余淡化（与游戏 .media--semi-transparent 类似） */\n.fl-branches .fl-branch.other { display: none; opacity: .55; }\n.fl-branches.show-all .fl-branch.other { display: flex; }\n.fl-branch.chosen { box-shadow: var(--fl-shadow), inset 3px 0 0 var(--fl-teal); }\n.fl-branch.locked { background-color: rgb(187, 187, 187); background-image: none; }\n.flview .fl-others-toggle { display: block; margin: 8px 0 0 8px; }\n.fl-btn.fl-btn--off { color: rgb(29, 29, 29); background: rgb(102, 102, 102); border-color: rgb(77, 77, 77); box-shadow: none; }\n/* 挑战说明：游戏的 .media--challenge */\n.fl-challenge { display: flex; gap: 8px; background: rgb(189, 178, 158); padding: 5px 8px 8px; margin: 8px 0 2px; }\n.fl-cicon { flex: none; line-height: 1px; box-shadow: rgba(0,0,0,.6) 0 1px 2px; border-radius: 5px; overflow: hidden; align-self: flex-start; margin-top: 3px; }\n.fl-cicon img { display: block; width: 36px; height: 36px; }\n.fl-cicon.noimg { display: none; }\n.fl-h4 { font: 700 14px/1.45 var(--fl-slab, Georgia), serif; color: var(--fl-ink, #282520); }\n.fl-cdesc { font-size: 13.5px; }\n.fl-req { font-size: 12.5px; color: rgb(80, 80, 80); margin-top: 6px; }\n.fl-jbox { border-left: 3px solid var(--fl-teal); }\n.fl-jlabel { font: 700 11px \"Roboto Slab\", Georgia, serif; letter-spacing: .08em; color: var(--fl-teal, #42686b); margin-bottom: 2px; }\n.rec.fl .fl-jbox .fl-h3 { margin: 0; }\n\n/* 同一故事的多次选择合并成一张故事卡 */\n.flview .fl-tab > .fl-group + .rec.fl, .flview .fl-tab > .rec.fl + .fl-group, .flview .fl-tab > .fl-group + .fl-group {\n  margin-top: 20px; padding-top: 20px; border-top: 2px solid var(--fl-tab); box-shadow: inset 0 1px 0 rgb(43, 43, 43);\n}\n.fl-group .fl-gmeta { color: var(--fl-muted); font: 12.5px var(--fl-sans); padding: 0 0 8px; }\n.fl-gmeta .gcount { font: 700 11px \"Roboto Slab\", Georgia, serif; color: rgb(185, 225, 228); background: rgb(66, 104, 107); padding: 1px 7px; }\n.flview .fl-group .rec.fl.sub { margin: 22px 0 0; padding: 0; border: none; box-shadow: none; }\n.fl-pick { font: 700 15px/1.4 var(--fl-slab); color: var(--fl-ink); border-bottom: 2px solid var(--fl-muted); padding-bottom: 3px; margin-bottom: 6px; }\n.fl-pick-n { display: inline-block; font-size: 11.5px; letter-spacing: .05em; color: rgb(185, 225, 228); background: rgb(66, 104, 107); padding: 1px 8px; margin-right: 8px; vertical-align: 2px; }\n.fl-group .rec.sub .meta { padding-bottom: 6px; }\n.fl-group .rec.sub .fl-outcome { margin-top: 0; }\n\n/* 记录开关 */\nheader .recbtn { min-width: 86px; }\nheader .recbtn.paused { background: rgb(102, 102, 102); border-color: rgb(77, 77, 77); color: rgb(29, 29, 29); box-shadow: none; }\n/* 右下角的记录开关 */\n.fabrec {\n  height: 46px; padding: 0 14px; display: flex; align-items: center; gap: 8px; cursor: pointer; border-radius: 0;\n  font: 700 13px \"Roboto Slab\", Georgia, \"Noto Serif SC\", serif; letter-spacing: .03em;\n  background: rgb(40, 37, 32); color: rgb(237, 227, 210); border: 1px solid rgb(117, 107, 90);\n  box-shadow: inset 0 0 0 1px rgba(237, 227, 210, .12), rgba(0, 0, 0, .5) 0 3px 6px;\n}\n.fabrec:hover { background: rgb(58, 54, 47); color: rgb(237, 227, 210); border-color: rgb(137, 125, 103); }\n.fabrec .dot { width: 10px; height: 10px; border-radius: 50%; background: rgb(226, 54, 54); box-shadow: 0 0 0 3px rgba(226, 54, 54, .25); animation: recpulse 1.8s ease-in-out infinite; }\n.fabrec .bars { font-size: 11px; letter-spacing: -1px; }\n.fabrec.paused { background: rgb(102, 102, 102); color: rgb(29, 29, 29); border-color: rgb(77, 77, 77); box-shadow: rgba(0, 0, 0, .5) 0 3px 6px; }\n.fabrec.paused:hover { background: rgb(120, 120, 120); color: rgb(29, 29, 29); }\n.fabrec:focus-visible, .fab:focus-visible { outline: 2px solid rgb(146, 209, 213); outline-offset: 2px; }\n@keyframes recpulse { 50% { box-shadow: 0 0 0 5px rgba(226, 54, 54, .08); } }\n@media (prefers-reduced-motion: reduce) { .fabrec .dot { animation: none; } }\n/* 拖动把手与紧凑模式 */\n.fabbar { touch-action: none; }\n.fabgrip {\n  width: 18px; display: flex; align-items: center; justify-content: center; cursor: grab; user-select: none;\n  font: 700 12px/1 system-ui, sans-serif; letter-spacing: -2px; color: rgb(237, 227, 210);\n  background: rgba(40, 37, 32, .85); border: 1px solid rgb(117, 107, 90);\n}\n.fabbar.dragging, .fabbar.dragging * { cursor: grabbing; }\n.fabbar.dragging { opacity: .85; }\n.fabbar.compact .lbl { display: none; }\n.fabbar.compact .fab, .fabbar.compact .fabrec { height: 38px; min-width: 38px; padding: 0 10px; line-height: 38px; }\n@media (max-width: 600px) {\n  .fabbar { right: 10px; bottom: 10px; gap: 4px; }\n  .fab, .fabrec { height: 40px; line-height: 40px; padding: 0 10px; }\n}\n\n/* ================= 日志本 ================= */\nheader .bookbtn.on { background: rgb(252, 172, 0); border-color: rgb(186, 127, 0); color: rgb(29, 29, 29); box-shadow: inset 0 0 0 1px rgb(255, 197, 74); }\nheader.booksmode .grow, header.booksmode .f-char, header.booksmode .f-story, header.booksmode .chk,\nheader.booksmode .view, header.booksmode .sort, header.booksmode .drop { display: none; }\n.books { flex: 1; min-height: 0; display: flex; }\n.viewer .books { min-height: calc(100vh - 60px); }\n.bside { width: 240px; flex: none; overflow-y: auto; background: #222; border-right: 1px solid #303030; padding: 8px 8px 40px; }\n.bside-h { font: 700 11px \"Roboto Slab\", Georgia, serif; letter-spacing: .12em; color: rgb(117, 107, 90); margin: 14px 8px 6px; }\n.bside-h:first-child { margin-top: 6px; }\n.bitem, .bnew {\n  display: flex; align-items: center; gap: 9px; width: 100%; text-align: left; margin: 2px 0; padding: 6px 8px;\n  background: transparent; border: none; border-left: 3px solid transparent; box-shadow: none; border-radius: 0;\n  color: rgb(189, 178, 158); font: 14px/1.3 Roboto, \"Noto Sans SC\", \"Microsoft YaHei\", sans-serif; letter-spacing: 0; white-space: normal;\n}\n.bitem:hover, .bnew:hover { background: #2c2a26; color: rgb(237, 227, 210); border-color: transparent; }\n.bitem.on { background: #2f2c27; color: rgb(237, 227, 210); border-left-color: rgb(95, 149, 155); }\n.bcover { flex: none; width: 26px; height: 26px; object-fit: cover; display: inline-flex; align-items: center; justify-content: center; font-size: 15px; box-shadow: rgba(0,0,0,.6) 0 1px 2px; background: #1d1d1d; }\n.bname { flex: 1; min-width: 0; overflow-wrap: anywhere; }\n.bnum { font-size: 12px; color: rgb(117, 107, 90); }\n.bnew { color: rgb(146, 209, 213); font-weight: 700; }\n.bmain { flex: 1; min-width: 0; }\n.bhead { margin-bottom: 18px; }\n.flview .btitle { display: block; width: 100%; background: transparent; border: none; border-bottom: 2px solid transparent; border-radius: 0; padding: 2px 0;\n  font: 700 24.19px/1.3 var(--fl-slab); color: var(--fl-ink); }\n.flview input.btitle:hover { border-bottom-color: rgba(117, 107, 90, .4); }\n.flview input.btitle:focus { outline: none; border-bottom-color: var(--fl-teal); }\n.flview .bdesc { display: block; width: 100%; margin-top: 6px; background: rgba(237, 227, 210, .55); color: var(--fl-ink); border: 1px solid rgba(137, 125, 103, .5); border-radius: 0; font: 14px/1.45 var(--fl-sans); resize: vertical; }\n.btools { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 8px; }\n.btools .sp { flex: 1; }\n.bstat { color: var(--fl-muted); font-size: 13px; }\n.flview .btools button.danger:hover { color: rgb(236, 161, 161); background: rgb(177, 24, 24); border-color: rgb(90, 15, 15); }\n.chap { margin-bottom: 30px; }\n.flview .chap-h { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin-top: 0; }\n.chap-n { font: 700 12px var(--fl-slab); letter-spacing: .06em; color: rgb(185, 225, 228); background: rgb(66, 104, 107); padding: 2px 9px; align-self: center; }\n.chap-name { flex: 1; min-width: 0; }\n.chap-tools { display: flex; gap: 4px; }\n.flview .chap-tools button { font-size: 11.5px; padding: 2px 8px; }\n.flview .chap-tools button:disabled { opacity: .35; cursor: default; }\n.bsugg, .bline { background: var(--fl-paper) url(\"https://images.fallenlondon.com/static/bg-paper.png\"); box-shadow: var(--fl-shadow); padding: 10px 12px; margin: 16px 0 0; border-left: 3px solid var(--fl-teal); }\n.rec.fl .bsugg .fl-h3, .bsugg .fl-h3 { margin: 0; }\n.brow { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px dotted rgba(117, 107, 90, .5); }\n.bsugg .brow:first-of-type, .fl-tab > .brow:first-of-type { border-top: none; }\n.fl-tab > .brow { background: var(--fl-paper); padding: 8px 10px; margin-top: 6px; box-shadow: var(--fl-shadow); border-top: none; }\n.brow-t { flex: 1; min-width: 0; display: flex; flex-direction: column; }\n.brow-t b { font: 700 15px/1.35 var(--fl-slab); color: var(--fl-ink); }\n.brow-t span { font-size: 12.5px; color: var(--fl-muted); }\n.bline-steps { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }\n.bstep { display: inline-flex; align-items: center; gap: 6px; background: rgba(189, 178, 158, .45); padding: 4px 8px 4px 4px; }\n.bstep > span { display: flex; flex-direction: column; font: 700 13.5px/1.3 var(--fl-slab); color: var(--fl-ink); }\n.bstep small { font: 12px var(--fl-sans); color: var(--fl-muted); }\n.bline .arrow { color: var(--fl-muted); font-size: 18px; }\n.flview .btitle.static { cursor: default; }\n/* 卡片上的日志本标记与菜单 */\n.bchips { display: inline-flex; flex-wrap: wrap; gap: 4px; }\n.bchip { font: 700 11px/1.6 \"Roboto Slab\", Georgia, \"Noto Serif SC\", serif; color: rgb(40, 37, 32); background: rgb(237, 227, 210); border: 1px solid rgb(137, 125, 103); padding: 0 6px; }\n.fl-gmeta { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: center; }\n.fl-gmeta .sp { flex: 1; }\n.flview .fl-gmeta button { font-size: 11.5px; padding: 3px 9px; }\n.bmenu { position: fixed; z-index: 2147483003; min-width: 230px; max-width: 320px; max-height: 60vh; overflow-y: auto; padding: 6px;\n  background: rgb(237, 227, 210); color: rgb(40, 37, 32); border: 1px solid rgb(137, 125, 103); box-shadow: rgba(0, 0, 0, .5) 0 6px 18px;\n  font: 14px/1.4 Roboto, \"Noto Sans SC\", \"Microsoft YaHei\", sans-serif; }\n.bmenu-h { font: 700 12px \"Roboto Slab\", Georgia, serif; letter-spacing: .08em; color: rgb(117, 107, 90); padding: 4px 6px 6px; }\n.bmenu label { display: flex; gap: 8px; align-items: center; padding: 5px 6px; cursor: pointer; }\n.bmenu label:hover { background: rgba(189, 178, 158, .5); }\n.bmenu-empty { color: rgb(117, 107, 90); padding: 4px 6px 8px; font-size: 13px; }\n.bmenu button { display: block; width: 100%; margin-top: 4px; text-align: left; }\n@media (max-width: 720px) {\n  .books { flex-direction: column; }\n  .bside { width: auto; max-height: 34vh; border-right: none; border-bottom: 1px solid #303030; padding-bottom: 8px; }\n}\n\n/* ================= 译文与重复合并 ================= */\n.trtext { white-space: normal; }\n.trdual { margin-top: 6px; padding: 6px 10px; border-left: 3px solid rgb(66, 104, 107); background: rgba(66, 104, 107, .09); color: rgb(40, 37, 32); white-space: normal; }\n.trsub { display: block; font-size: .78em; font-weight: 700; color: rgb(66, 104, 107); margin-top: 1px; }\n.fl-qtext .trdual { margin-top: 3px; padding: 3px 8px; }\n.fl-pick-x { display: inline-block; margin-left: 8px; font: 700 11.5px var(--fl-sans, sans-serif); color: rgb(117, 107, 90); vertical-align: 1px; }\n.fl-block { margin-top: 22px; }\n.fl-block > .fl-pick { margin-top: 0; }\n.flview .fl-group .fl-block .rec.fl.sub { margin-top: 0; }\n.fl-rep-note { margin: 8px 0 0 8px; font-size: 12.5px; color: rgb(117, 107, 90); font-style: italic; }\n.flview .fl-group .rec.fl.sub.mini { margin: 10px 0 0 8px; padding: 6px 0 0 10px; border-left: 2px solid rgba(117, 107, 90, .45); }\n.fl-rep-h { font: 700 13px var(--fl-slab, Georgia), serif; color: rgb(66, 104, 107); }\n.rec.mini .fl-qu { margin-top: 6px; }\nheader select.lang { max-width: 90px; }\n.fl-pick .trsub { display: inline; margin-left: 6px; font-size: .85em; }\n\n/* 解锁条件（游戏的 .quality-requirement） */\n.fl-buttons { align-items: center; gap: 6px; flex-wrap: wrap; }\n.fl-reqicons { display: inline-flex; flex-wrap: wrap; gap: 4px; margin-right: 4px; }\n.fl-reqicon { display: inline-block; line-height: 1px; border-radius: 5px; box-shadow: rgba(0,0,0,.6) 0 1px 2px; cursor: help; }\n.fl-reqicon img { display: block; width: 32px; height: 32px; border-radius: 5px; }\n.fl-reqicon.locked { box-shadow: 0 0 0 2px rgb(206, 28, 28), rgba(0,0,0,.6) 0 1px 2px; }\n.fl-reqicon.locked img { opacity: .55; }\n.fl-reqdot { display: block; width: 32px; height: 32px; border-radius: 5px; background: rgba(117, 107, 90, .35); }\n.fl-reqlist { list-style: none; margin: 6px 0 0; padding: 0; font-size: 12.5px; color: rgb(85, 78, 66); }\n.fl-reqlist li { padding: 1px 0; }\n.fl-reqlist li.locked { color: rgb(160, 30, 30); }\n.fl-reqlist .quality-name { font-weight: 700; }\n.fl-streq { clear: both; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 6px; margin-top: 6px; }\n.fl-streq .fl-reqlist { margin: 0; }\n.fl-segnote { margin: 26px 0 12px; padding: 4px 10px; font: 700 12.5px var(--fl-slab, Georgia), \"Noto Serif SC\", serif; color: rgb(185, 225, 228); background: rgb(66, 104, 107); display: inline-block; }\n\n/* ================= 多选 ================= */\nheader .selbtn.on { background: rgb(66, 104, 107); color: rgb(185, 225, 228); border-color: rgb(45, 82, 86); }\n.selbar { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; padding: 8px 14px; background: rgb(40, 37, 32); border-top: 1px solid rgb(117, 107, 90); color: rgb(237, 227, 210); font-size: 13px; }\n.selbar .sp { flex: 1; }\n.selbar b { color: rgb(146, 209, 213); }\n.selbar .selhint { color: rgb(140, 130, 112); font-size: 12px; }\n.selbar button.primary { background: rgb(66, 104, 107); color: rgb(185, 225, 228); border-color: rgb(45, 82, 86); }\n.selbar button:disabled { opacity: .45; cursor: default; }\n.selmode .list .fl-group[data-key], .selmode .list .fl-tab > article.rec[data-id], .selmode .list > article.rec[data-id] { position: relative; cursor: pointer; }\n.selmode .list .fl-group[data-key] *, .selmode .list .fl-tab > article.rec[data-id] *, .selmode .list > article.rec[data-id] * { cursor: pointer; }\n.selmode .list .fl-group[data-key]::before, .selmode .list .fl-tab > article.rec[data-id]::before, .selmode .list > article.rec[data-id]::before {\n  content: \"\"; position: absolute; z-index: 3; left: -8px; top: -8px; width: 22px; height: 22px; border-radius: 50%;\n  background: rgb(237, 227, 210); border: 2px solid rgb(117, 107, 90); box-shadow: 0 1px 3px rgba(0,0,0,.5);\n}\n.selmode .list .picked::before { content: \"✓\" !important; background: rgb(66, 104, 107) !important; border-color: rgb(185, 225, 228) !important; color: #fff; font: 700 14px/22px system-ui, sans-serif; text-align: center; }\n.selmode .list .picked { outline: 3px solid rgb(66, 104, 107); outline-offset: 4px; }\n.selmode .list .nopick::before { display: none; }\n.selmode .list .fl-group[data-key]:hover, .selmode .list .fl-tab > article.rec[data-id]:hover { outline: 2px dashed rgb(66, 104, 107); outline-offset: 4px; }\n.selmode .list .picked:hover { outline-style: solid; }\n.brow.pickable { cursor: pointer; }\n.brow.pickable .pickbox { display: flex; align-items: center; padding: 4px; }\n.brow.pickable .pickbox input { width: 17px; height: 17px; accent-color: rgb(66, 104, 107); cursor: pointer; }\n.fl-tab > .brow.pickable.picked { background: rgb(214, 232, 230); box-shadow: inset 4px 0 0 rgb(66, 104, 107), var(--fl-shadow); }\n\n/* ================= 日志本：视图切换 / 按进程 ================= */\n.bd-seg { display: inline-flex; }\n.bd-seg button + button { margin-left: -1px; }\n.flview .bd-seg button.on, .bd-seg button.on { background: rgb(66, 104, 107); color: rgb(185, 225, 228); border-color: rgb(45, 82, 86); }\n.vtag { font: 700 11.5px var(--fl-sans); color: rgb(66, 104, 107); background: rgba(146, 209, 213, .35); padding: 1px 8px; align-self: center; }\n.vskip { margin: -6px 0 10px; font-style: italic; }\n.chap.visit { margin-bottom: 26px; }\n.btools.chapbar { margin: -6px 0 14px; }\n.bsugg.compact { margin: 0 0 10px; padding: 8px 12px; }\n.bsugg.compact h3 { display: inline; font-size: 14px; }\n.bsugg.compact .fl-jlabel { display: none; }\n.bsugg.compact .btools { margin-top: 2px; }\n.bsugg.compact .bsugg-list { max-height: 34vh; overflow-y: auto; }\n\n/* ================= 日志本 · 线索板 ================= */\n.panel.wide { width: 100%; }\n.bmain.boardmode { display: flex; flex-direction: column; overflow: hidden; padding-bottom: 12px; }\n.bmain.boardmode > .fl-tab.boardtab { flex: 1; min-height: 0; display: flex; flex-direction: column; max-width: none; width: 100%; box-sizing: border-box; margin: 0; }\n.boardtab .bhead { margin-bottom: 10px; }\n.boardtab .bhead .bdesc { min-height: 0; }\n.boardhost { flex: 1; min-height: 460px; position: relative; }\n.board { position: absolute; inset: 0; display: flex; flex-direction: column; outline: none; }\n.bd-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 0 0 8px; }\n.bd-tools .sp { flex: 1; }\n.bd-tools button.on { background: rgb(177, 38, 30); color: #fff; border-color: rgb(110, 20, 15); }\n.bd-tools .bd-seg button.on { background: rgb(66, 104, 107); color: rgb(185, 225, 228); border-color: rgb(45, 82, 86); }\n.bd-chk { display: inline-flex; align-items: center; gap: 4px; font: 12.5px var(--fl-sans); color: rgb(40, 37, 32); cursor: pointer; }\n.bd-view { flex: 1; position: relative; overflow: hidden; cursor: grab; touch-action: none; user-select: none; }\n.bd-view.panning { cursor: grabbing; }\n.board.linking .bd-card { cursor: crosshair; }\n.bd-stage { position: absolute; left: 0; top: 0; transform-origin: 0 0; }\n.bd-svg { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }\n.bd-cards, .bd-lbls { position: absolute; left: 0; top: 0; }\n.bd-lbls { pointer-events: none; }\n.bd-card {\n  position: absolute; width: 200px; height: 156px; box-sizing: border-box; padding: 14px 10px 8px 62px; cursor: pointer;\n  display: flex; flex-direction: column; gap: 2px; overflow: visible; transition: box-shadow .15s;\n}\n.bd-card .bd-img { position: absolute; left: 10px; top: 16px; width: 44px; height: 57px; overflow: hidden; }\n.bd-card .bd-img img { width: 100%; height: 100%; object-fit: cover; display: block; }\n.bd-card .bd-img.noimg { background: rgba(0,0,0,.12); }\n.bd-t { font: 700 13.5px/1.25 var(--fl-slab); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }\n.bd-sub { font: 11px/1.3 var(--fl-sans); }\n.bd-teaser { position: absolute; left: 10px; right: 10px; bottom: 8px; font: italic 11.5px/1.35 var(--fl-sans); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }\n.bd-pin { position: absolute; left: 50%; top: -9px; width: 24px; height: 24px; margin-left: -12px; z-index: 2; pointer-events: none; }\n.bd-card.dragging { z-index: 20; cursor: grabbing; }\n.bd-x { position: absolute; right: 4px; top: 4px; z-index: 3; padding: 0 6px !important; font-size: 11px !important; line-height: 18px !important; }\n.bd-note { padding: 18px 10px 10px; }\n.bd-note textarea { flex: 1; width: 100%; resize: none; border: none; background: transparent; font: italic 14px/1.4 Georgia, \"Noto Serif SC\", serif; outline: none; cursor: text; }\n.bd-hint { position: absolute; left: 50%; top: 10px; transform: translateX(-50%); z-index: 30; background: rgba(20, 16, 12, .88); color: rgb(237, 227, 210); padding: 5px 14px; font-size: 13px; pointer-events: none; }\n.bd-lbl { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font: 11px/1.3 var(--fl-sans); padding: 1px 6px; max-width: 220px; overflow: hidden; text-overflow: ellipsis; }\n.board:not(.labels) .bd-lbl:not(.hot) { display: none; }\n.bd-e { fill: none; }\n.bd-drawer { position: absolute; right: 0; top: 40px; bottom: 0; width: min(600px, 94%); z-index: 40; display: flex; flex-direction: column; background: #1d1d1d; box-shadow: -8px 0 24px rgba(0,0,0,.55); }\n.bd-dh { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: rgb(40, 37, 32); color: rgb(237, 227, 210); font: 700 15px var(--fl-slab); }\n.bd-dh .bd-dt { flex: 1; min-width: 0; }\n.bd-dh button { color: rgb(237, 227, 210); border-color: rgb(117, 107, 90); }\n.flview .bd-drawer .fl-tab.bd-db { flex: 1; overflow-y: auto; max-width: none; margin: 0; }\n.bd-visit + .bd-visit { margin-top: 26px; padding-top: 16px; border-top: 2px solid rgb(137, 125, 103); }\n.bd-vh { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: baseline; margin-bottom: 10px; font: 12.5px var(--fl-sans); color: rgb(117, 107, 90); }\n.bd-vh b { font: 700 14px var(--fl-slab); color: rgb(40, 37, 32); }\n\n/* —— 主题一：软木线索板 —— */\n.theme-cork .bd-view {\n  background: rgb(92, 52, 26) url(\"data:image/jpeg;base64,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\") repeat; background-size: 320px;\n  border: 10px solid rgb(58, 40, 26); box-shadow: inset 0 0 90px rgba(0,0,0,.65), inset 0 0 0 1px rgba(0,0,0,.6), 0 2px 6px rgba(0,0,0,.5);\n  border-image: linear-gradient(135deg, rgb(86, 60, 38), rgb(46, 31, 20) 40%, rgb(74, 52, 33) 70%, rgb(40, 27, 18)) 1;\n}\n.theme-cork .bd-card {\n  background: rgb(240, 226, 196) url(\"data:image/jpeg;base64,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\") repeat; background-size: 320px; color: rgb(48, 38, 28);\n  transform: rotate(var(--rot)); box-shadow: 2px 5px 10px rgba(0,0,0,.55), 0 0 0 1px rgba(80, 60, 40, .25);\n}\n.theme-cork .bd-card.staged::after { content: \"\"; position: absolute; inset: 0; border-left: 5px solid rgba(66, 104, 107, .55); pointer-events: none; }\n.theme-cork .bd-card:hover { box-shadow: 3px 9px 18px rgba(0,0,0,.6), 0 0 0 1px rgba(80, 60, 40, .35); }\n.theme-cork .bd-card.dragging { transform: rotate(0deg) scale(1.03); box-shadow: 6px 16px 28px rgba(0,0,0,.6); }\n.theme-cork .bd-card.sel { box-shadow: 0 0 0 3px rgb(252, 172, 0), 3px 9px 18px rgba(0,0,0,.6); }\n.theme-cork .bd-card.linkfrom { box-shadow: 0 0 0 3px rgb(177, 38, 30), 3px 9px 18px rgba(0,0,0,.6); }\n.theme-cork .bd-pin { background: url(\"data:image/png;base64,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\") center / contain no-repeat; filter: drop-shadow(2px 3px 2px rgba(0,0,0,.55)); }\n.theme-cork .bd-sub { color: rgb(110, 92, 70); }\n.theme-cork .bd-teaser { color: rgb(90, 74, 56); }\n.theme-cork .bd-note { background-color: rgb(245, 222, 140); background-blend-mode: multiply; }\n.theme-cork .bd-note textarea { color: rgb(50, 36, 20); }\n.theme-cork .bd-e { stroke: rgb(178, 30, 26); stroke-width: 2.2; stroke-linecap: round; filter: drop-shadow(1px 3px 1.5px rgba(0,0,0,.55)); }\n.theme-cork .bd-e.later { stroke-dasharray: 7 6; opacity: .8; }\n.theme-cork .bd-e.custom { stroke: rgb(226, 190, 70); stroke-width: 2.6; }\n.theme-cork .bd-e.hot { stroke: rgb(232, 52, 40); stroke-width: 3.4; }\n.theme-cork .bd-lbl { background: rgb(244, 233, 207); color: rgb(60, 44, 30); box-shadow: 1px 2px 3px rgba(0,0,0,.45); transform: translate(-50%, -50%) rotate(-2deg); }\n.theme-cork .bd-lbl.hot { background: rgb(255, 240, 200); color: rgb(150, 20, 14); font-weight: 700; z-index: 2; }\n\n/* —— 主题二：沦敦风格流程图 —— */\n.theme-flow .bd-view { background: #1a1a1a radial-gradient(rgba(189, 178, 158, .14) 1px, transparent 1.4px) 0 0 / 22px 22px; border: 1px solid rgb(68, 64, 55); }\n.theme-flow .bd-card { background: rgb(40, 37, 32); color: rgb(237, 227, 210); border: 1px solid rgb(117, 107, 90); box-shadow: 0 3px 8px rgba(0,0,0,.5); }\n.theme-flow .bd-card.staged { border-left: 4px solid rgb(146, 209, 213); }\n.theme-flow .bd-card:hover { border-color: rgb(189, 178, 158); }\n.theme-flow .bd-card.sel { border-color: rgb(252, 172, 0); box-shadow: 0 0 0 2px rgb(252, 172, 0); }\n.theme-flow .bd-card.linkfrom { box-shadow: 0 0 0 2px rgb(226, 54, 54); }\n.theme-flow .bd-pin { display: none; }\n.theme-flow .bd-card { padding-top: 10px; }\n.theme-flow .bd-card .bd-img { top: 10px; }\n.theme-flow .bd-sub { color: rgb(146, 209, 213); }\n.theme-flow .bd-teaser { color: rgb(160, 150, 132); }\n.theme-flow .bd-note { background: rgb(66, 60, 40); }\n.theme-flow .bd-note textarea { color: rgb(237, 227, 210); }\n.theme-flow .bd-e { stroke: rgb(146, 209, 213); stroke-width: 1.6; opacity: .75; }\n.theme-flow .bd-arrhead { fill: rgb(146, 209, 213); }\n.theme-flow .bd-e.later { stroke-dasharray: 5 5; opacity: .5; }\n.theme-flow .bd-e.custom { stroke: rgb(252, 172, 0); opacity: 1; }\n.theme-flow .bd-e.hot { stroke: rgb(252, 172, 0); stroke-width: 2.6; opacity: 1; }\n.theme-flow .bd-lbl { background: #1d1d1d; color: rgb(146, 209, 213); border: 1px solid rgb(45, 82, 86); }\n.theme-flow .bd-lbl.hot { color: rgb(252, 172, 0); border-color: rgb(186, 127, 0); z-index: 2; }\n.theme-cork .bd-arrhead { display: none; }\n@media (max-width: 700px) {\n  .boardhost { min-height: 60vh; }\n  .bd-tools { gap: 4px; }\n  .bd-tools .bd-chk { display: none; }\n  .bd-drawer { top: 0; width: 100%; }\n}\n.selmode .list, .brow.pickable { -webkit-user-select: none; user-select: none; }\n";
/* 沦敦故事回顾 —— 共享界面与工具（油猴脚本和离线查看器共用） */
var FLC = (function () {
  'use strict';

  var FONT_LINK = '<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Roboto+Slab:400,700|Roboto:400,400i,700,700i&display=swap">';

  /* ---------- 译文显示：原文 / 译文 / 对照 ---------- */
  var LANG = 'orig';
  function setLang(v) { LANG = (v === 'tr' || v === 'dual') ? v : 'orig'; }
  function trHtml(t) { return esc(t).replace(/\n/g, '<br>'); }
  /** 正文类：按当前模式返回原文、译文，或原文下面跟着译文 */
  function TB(orig, tr) {
    if (!tr || LANG === 'orig') return toSafeHtml(orig);
    if (LANG === 'tr') return '<div class="trtext">' + trHtml(tr) + '</div>';
    return toSafeHtml(orig) + '<div class="trdual">' + trHtml(tr) + '</div>';
  }
  /** 标题类 */
  function TT(orig, tr) {
    if (!tr || LANG === 'orig') return toSafeHtml(orig);
    if (LANG === 'tr') return esc(tr);
    return toSafeHtml(orig) + '<span class="trsub">' + esc(tr) + '</span>';
  }
  /** 导出纯文本用 */
  function PT(orig, tr) {
    var o = htmlToText(orig);
    if (!tr || LANG === 'orig') return o;
    if (LANG === 'tr') return tr;
    return o + '\n' + tr;
  }
  function trOf(r, key) { return (r && r.tr && r.tr[key]) || null; }
  /** 一条记录的变化消息译文（只有条数对得上才逐条对应） */
  function msgTr(r, i) {
    var o = trOf(r, 'outcome'); if (!o || !o.messages || !r.messages) return '';
    if (o.aligned) return o.messages[i] || '';
    // 旧记录：译文是按页面顺序存的，和服务器顺序不一定一样 —— 按数字和英文词重新配对
    if (!r._mt) r._mt = alignTr(r.messages.map(function (m) { return m.text; }), o.messages);
    return r._mt[i] || '';
  }
  /** 把一组原文和一组（顺序可能不同的）译文配对：先按共同的数字、英文单词打分配对，剩下的按顺序 */
  function alignTr(orig, trs) {
    function toks(s) {
      var t = {}, plain = htmlToText(s).toLowerCase();
      (plain.match(/\d+/g) || []).forEach(function (n) { t['#' + n] = 2; });
      (plain.match(/[a-z][a-z'-]{2,}/g) || []).forEach(function (w) { if (!/^(the|and|you|your|has|have|not|from|with|now|this|that|are|was|new|total|been|for|its|it's|gained|lost)$/.test(w)) t[w] = 1; });
      return t;
    }
    var A = orig.map(toks), B = trs.map(toks), pairs = [];
    A.forEach(function (a, i) { B.forEach(function (b, j) {
      var sc = 0; Object.keys(a).forEach(function (k) { if (b[k]) sc += a[k]; });
      if (sc > 0) pairs.push([sc, i, j]);
    }); });
    pairs.sort(function (x, y) { return y[0] - x[0] || x[1] - y[1]; });
    var out = orig.map(function () { return null; }), usedB = {};
    pairs.forEach(function (p) { if (out[p[1]] === null && !usedB[p[2]]) { out[p[1]] = trs[p[2]]; usedB[p[2]] = 1; } });
    var rest = trs.filter(function (t, j) { return !usedB[j]; }), left = out.filter(function (v) { return v === null; }).length;
    // 剩下的只有数量正好一致时才按顺序补齐；否则宁可不配，也不配错
    var fill = rest.length === left;
    return out.map(function (v) { return v !== null ? v : (fill && rest.length ? rest.shift() : ''); });
  }

  /* ---------- 文本工具 ---------- */
  var ALLOWED = new Set(['B','I','EM','STRONG','BR','P','SPAN','DIV','U','S','SMALL','SUP','SUB','UL','OL','LI',
    'BLOCKQUOTE','HR','H1','H2','H3','H4','H5','H6','A','FONT','CENTER','TABLE','TBODY','TR','TD','TH']);
  var DROP = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','IMG','LINK','META','SVG','VIDEO','AUDIO','FORM','INPUT','BUTTON']);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var HAS_ENTITY = /&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]{1,31});/i;
  function looksHtml(s) { return /<\s*\/?\s*[a-z][^>]*>/i.test(s || ''); }
  function parse(html) {
    var doc = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html');
    return doc.body.firstChild;
  }
  function clean(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 1) {
        if (DROP.has(n.tagName)) { n.remove(); return; }
        clean(n);
        if (!ALLOWED.has(n.tagName)) {
          var frag = n.ownerDocument.createDocumentFragment();
          while (n.firstChild) frag.appendChild(n.firstChild);
          n.replaceWith(frag);
          return;
        }
        Array.prototype.slice.call(n.attributes).forEach(function (a) { n.removeAttribute(a.name); });
      } else if (n.nodeType !== 3) {
        n.remove();
      }
    });
  }
  /** 把游戏给的描述（可能是 HTML，也可能是纯文本）转成安全可显示的 HTML，不丢任何文字 */
  function toSafeHtml(s) {
    s = s == null ? '' : String(s);
    if (!looksHtml(s)) {
      if (!HAS_ENTITY.test(s)) return esc(s).replace(/\r?\n/g, '<br>');
      // 纯文本里带了 &ndash; 之类的实体：只转义尖括号，让实体正常解码
      s = s.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br>');
    }
    var root = parse(s);
    clean(root);
    return root.innerHTML;
  }
  /** HTML → 纯文本（保留段落换行） */
  function htmlToText(s) {
    s = s == null ? '' : String(s);
    if (!looksHtml(s)) {
      if (!HAS_ENTITY.test(s)) return s.trim();
      var ta = document.createElement('textarea'); ta.innerHTML = s; return ta.value.trim();
    }
    var root = parse(s);
    root.querySelectorAll('br').forEach(function (b) { b.replaceWith('\n'); });
    root.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,blockquote,tr').forEach(function (b) { b.append('\n\n'); });
    return root.textContent.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtTime(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function dayLabel(r) { return (r.kind === 'journal' && !(r.journal && r.journal.date)) ? '游戏日志（游戏内日期）' : fmtDay(r.t); }
  function fmtDay(t) { var d = new Date(t); return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日'; }
  function stamp() { var d = new Date(); return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()); }

  function journalBlock(r) {
    var j = r.journal || {}, parts = [];
    if (j.flDate) parts.push(j.flDate);
    if (j.tags && j.tags.length) parts.push('标签：' + j.tags.join('、'));
    return parts;
  }
  function storyName(r) {
    if (r.kind === 'raw') return '（接口原始记录）';
    if (r.kind === 'journal') return '游戏日志';
    return (r.storylet && r.storylet.name) || (r.outcome && r.outcome.name) || '（未知故事）';
  }
  function searchText(r) {
    if (r._s) return r._s;
    var parts = [r.char, r.area, r.note];
    if (r.storylet) parts.push(r.storylet.name, htmlToText(r.storylet.description));
    if (r.branch) parts.push(r.branch.name, htmlToText(r.branch.description));
    if (r.storylet && r.storylet.requirements) r.storylet.requirements.forEach(function (q) { parts.push(htmlToText(q.tooltip || q.name)); });
    if (r.storylet && r.storylet.branches) r.storylet.branches.forEach(function (b) { (b.requirements || []).forEach(function (q) { parts.push(htmlToText(q.tooltip || q.name)); }); parts.push(htmlToText(b.name), htmlToText(b.description)); (b.challenges || []).forEach(function (c) { parts.push(htmlToText(c.name), htmlToText(c.description)); }); });
    if (r.journalEntry) parts.push(htmlToText(r.journalEntry.title), htmlToText(r.journalEntry.playerMessage), r.journalEntry.flDate);
    if (r.journaled) parts.push(r.journaled.message);
    if (r.tr) (function walk(x) { if (typeof x === 'string') parts.push(x); else if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { walk(x[k]); }); })(r.tr);
    if (r.outcome) parts.push(r.outcome.name, htmlToText(r.outcome.description));
    (r.messages || []).forEach(function (m) { parts.push(htmlToText(m.text)); });
    parts.push(r.pageText);
    if (r.kind === 'raw' && r.raw) parts.push(r.raw.url, r.raw.res);
    if (r.journal) parts.push(r.journal.playerMessage, r.journal.flDate, (r.journal.tags || []).join(' '));
    r._s = parts.filter(Boolean).join('\n').toLowerCase();
    return r._s;
  }
  function strip(r) { var o = {}; for (var k in r) if (k.charAt(0) !== '_') o[k] = r[k]; return o; }

  /* ---------- 存储 ---------- */
  function makeIDBStore(name) {
    var STORE = 'records', dbp = null;
    function db() {
      if (!dbp) dbp = new Promise(function (res, rej) {
        var r = indexedDB.open(name, 1);
        r.onupgradeneeded = function () {
          var d = r.result;
          if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' }).createIndex('t', 't');
        };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      });
      return dbp;
    }
    function tx(mode, fn) {
      return db().then(function (d) {
        return new Promise(function (res, rej) {
          var t = d.transaction(STORE, mode), req = fn(t.objectStore(STORE));
          t.oncomplete = function () { res(req ? req.result : undefined); };
          t.onerror = function () { rej(t.error); };
          t.onabort = function () { rej(t.error || new Error('事务中止')); };
        });
      });
    }
    return {
      kind: 'idb',
      all: function () { return tx('readonly', function (s) { return s.getAll(); }); },
      put: function (r) { return tx('readwrite', function (s) { s.put(strip(r)); }); },
      bulkPut: function (rs) { return tx('readwrite', function (s) { rs.forEach(function (r) { s.put(strip(r)); }); }); },
      remove: function (id) { return tx('readwrite', function (s) { s.delete(id); }); },
      clear: function () { return tx('readwrite', function (s) { s.clear(); }); }
    };
  }
  function makeMemoryStore() {
    var m = new Map();
    return {
      kind: 'memory',
      all: function () { return Promise.resolve(Array.from(m.values())); },
      put: function (r) { m.set(r.id, r); return Promise.resolve(); },
      bulkPut: function (rs) { rs.forEach(function (r) { m.set(r.id, r); }); return Promise.resolve(); },
      remove: function (id) { m.delete(id); return Promise.resolve(); },
      clear: function () { m.clear(); return Promise.resolve(); }
    };
  }
  /** 先试 IndexedDB，不可用就退回内存 */
  function makeStore(name) {
    var idb = null;
    try { if (window.indexedDB) idb = makeIDBStore(name); } catch (e) { idb = null; }
    if (!idb) return Promise.resolve(makeMemoryStore());
    return idb.all().then(function () { return idb; }, function () { return makeMemoryStore(); });
  }

  /* ---------- 导出 ---------- */
  /** 选项列表（纯文本 / Markdown 共用） */
  function optionLines(opts, labels, trB, md) {
    var L = [];
    opts.forEach(function (b) {
      var lab = labels[String(b.id)], tb = (trB || {})[String(b.id)] || {};
      var nm = PT(b.name, tb.name).replace(/\n/g, ' / '), ds = b.description ? PT(b.description, tb.description) : '';
      var mark = lab ? '（' + lab + '）' : b.isLocked ? '（未解锁）' : '';
      if (md) {
        L.push('- ' + (lab ? '**▶ ' + nm + mark + '**' : nm + mark) + (ds ? ' — ' + ds.replace(/\n+/g, ' ') : ''));
        L.push.apply(L, reqText(b.requirements, '  - 条件：'));
        (b.challenges || []).forEach(function (c, i) { var tc = (tb.challenges || [])[i] || {}; L.push('  - ' + PT(c.name, tc.name).replace(/\n/g, ' / ') + '：' + PT(c.description, tc.description).replace(/\n+/g, ' ')); });
      } else {
        L.push((lab ? '  ▶ ' : '  · ') + nm + mark);
        if (ds) L.push('      ' + ds.replace(/\n/g, '\n      '));
        L.push.apply(L, reqText(b.requirements, '      条件：'));
        (b.challenges || []).forEach(function (c, i) { var tc = (tb.challenges || [])[i] || {}; L.push('      〔' + PT(c.name, tc.name).replace(/\n/g, ' / ') + '〕' + PT(c.description, tc.description).replace(/\n/g, ' ')); });
      }
    });
    return L;
  }
  function msgLines(r, prefix) {
    return (r.messages || []).map(function (m, i) { return prefix + PT(m.text, msgTr(r, i)).replace(/\n/g, ' / '); });
  }
  function journalLine(r) {
    if (r.journalEntry) return '游戏日志：' + htmlToText(r.journalEntry.title) + (r.journalEntry.flDate ? '（' + r.journalEntry.flDate + '）' : '');
    if (r.journaled) return '已存入游戏日志：' + r.journaled.message;
    return '';
  }
  function recToText(r) {
    var L = [];
    L.push('【' + fmtTime(r.t) + '】' + (r.char ? '  角色：' + r.char : '') + (r.area ? '  地点：' + r.area : ''));
    if (r.kind === 'raw') {
      L.push('接口：' + (r.raw && r.raw.url));
      L.push(r.raw && r.raw.res || '');
      return L.join('\n');
    }
    var ts = trOf(r, 'storylet') || {}, to = trOf(r, 'outcome') || {};
    if (r.storylet) {
      L.push('故事：' + PT(r.storylet.name || '', ts.name).replace(/\n/g, ' / '));
      if (r.storylet.description) L.push(PT(r.storylet.description, ts.description));
      L.push.apply(L, reqText(r.storylet.requirements, '解锁条件：'));
    }
    var bl = branchList(r), labels = {};
    bl.forEach(function (b) { if (b._chosen) labels[String(b.id)] = '已选择'; });
    if (bl.length) { L.push('', bl.length > 1 ? '当时的选项：' : '选择：'); L.push.apply(L, optionLines(bl, labels, trOf(r, 'branches'))); }
    if (journalLine(r)) L.push('', journalLine(r));
    if (r.kind === 'journal') {
      L.push('〔游戏日志〕' + journalBlock(r).join(' · '));
      if (r.journal && r.journal.playerMessage) L.push('我的留言：' + r.journal.playerMessage);
    }
    if (r.outcome) {
      L.push('', '结果：' + PT(r.outcome.name || '', to.name).replace(/\n/g, ' / '));
      if (r.outcome.description) L.push(PT(r.outcome.description, to.description));
    }
    if (r.messages && r.messages.length) { L.push('', '变化：'); L.push.apply(L, msgLines(r, '  · ')); }
    if (r.note) L.push('', '笔记：' + r.note);
    return L.join('\n');
  }
  function exportTXT(recs) {
    return '沦敦故事回顾  导出于 ' + fmtTime(Date.now()) + '  共 ' + recs.length + ' 条\n\n' +
      buildGroups(recs).map(function (g) { return g.length > 1 ? groupToText(g) : recToText(g[0]); }).join('\n\n' + '─'.repeat(40) + '\n\n') + '\n';
  }
  /** 同一故事的多次选择：故事和选项只写一遍；同一选项、同一结果的重复只写一次 */
  function groupToText(recs) {
    var g = groupOptions(recs), first = g.chron[0], last = g.chron[g.chron.length - 1], L = [];
    var st = last.storylet && last.storylet.description ? last.storylet : first.storylet, ts = g.trSt || {};
    L.push('【' + fmtTime(first.t) + ' – ' + fmtTime(last.t).slice(11) + '】' + (last.char ? '  角色：' + last.char : '') + (last.area ? '  地点：' + last.area : '') + '  同一故事 ' + recs.length + ' 次选择');
    storySegments(g.chron).forEach(function (seg, si) {
      var sg = groupOptions(seg.recs, seg.ns), sst = (seg.ref.storylet && seg.ref.storylet.description) ? seg.ref.storylet : st, sts = sg.trSt || ts;
      if (si > 0) L.push('', '〔故事页的文字变了（随进度变化）· 从第 ' + seg.ns[0] + ' 次选择起〕');
      L.push((si ? '' : '故事：') + PT(sst.name, sts.name).replace(/\n/g, ' / '));
      if (sst.description) L.push(PT(sst.description, sts.description));
      L.push.apply(L, reqText(sst.requirements, '解锁条件：'));
      L.push('', '当时的选项：');
      L.push.apply(L, optionLines(sg.opts, sg.labels, sg.trB));
      groupBlocks(sg.chron, seg.ns).forEach(function (blk) {
        var r = blk.recs[0], tb = sg.trB[r.branch ? String(r.branch.id) : ''] || {}, to = trOf(r, 'outcome') || {};
        L.push('', '—— 第 ' + blk.ns.join('、') + ' 次：选择了「' + (r.branch ? PT(r.branch.name, tb.name).replace(/\n/g, ' / ') : '（未选择）') + '」' + (blk.recs.length > 1 ? '（×' + blk.recs.length + '，结果相同）' : '  ' + fmtTime(r.t).slice(11)) + ' ——');
        if (r.outcome) { L.push('结果：' + PT(r.outcome.name, to.name).replace(/\n/g, ' / ')); if (r.outcome.description) L.push(PT(r.outcome.description, to.description)); }
        if (blk.msgsDiffer) blk.recs.forEach(function (x, i) { L.push('变化（第 ' + blk.ns[i] + ' 次）：'); L.push.apply(L, msgLines(x, '  · ')); });
        else if (r.messages && r.messages.length) { L.push('变化：'); L.push.apply(L, msgLines(r, '  · ')); }
        blk.recs.forEach(function (x, i) {
          var jl = journalLine(x); if (jl) L.push(jl);
          if (x.note) L.push('笔记' + (blk.recs.length > 1 ? '（第 ' + blk.ns[i] + ' 次）' : '') + '：' + x.note);
        });
      });
    });
    return L.join('\n');
  }
  function mdQuote(s) { return String(s || '').split('\n').map(function (l) { return '> ' + l; }).join('\n'); }
  function exportMD(recs) {
    var out = ['# 沦敦故事回顾', '', '导出于 ' + fmtTime(Date.now()) + '，共 ' + recs.length + ' 条。', ''];
    var day = '';
    buildGroups(recs).forEach(function (grp) {
      var r = grp[0];
      var d = dayLabel(r);
      if (d !== day) { day = d; out.push('## ' + d, ''); }
      if (grp.length > 1) {
        var g = groupOptions(grp), last = g.chron[g.chron.length - 1], st = last.storylet && last.storylet.description ? last.storylet : g.chron[0].storylet, ts = g.trSt || {};
        out.push('### ' + PT(st.name, ts.name).replace(/\n/g, ' / ') + '（' + grp.length + ' 次选择）', '');
        out.push('*' + fmtTime(g.chron[0].t) + ' – ' + fmtTime(last.t).slice(11) + (last.char ? ' · ' + last.char : '') + (last.area ? ' · ' + last.area : '') + '*', '');
        storySegments(g.chron).forEach(function (seg, si) {
          var sg = groupOptions(seg.recs, seg.ns), sst = (seg.ref.storylet && seg.ref.storylet.description) ? seg.ref.storylet : st, sts = sg.trSt || ts;
          if (si > 0) out.push('*〔故事页的文字变了（随进度变化）· 从第 ' + seg.ns[0] + ' 次选择起〕*', '');
          if (sst.description) out.push(mdQuote(PT(sst.description, sts.description)), '');
          out.push('**当时的选项：**', '');
          out.push.apply(out, optionLines(sg.opts, sg.labels, sg.trB, true));
          out.push('');
          groupBlocks(sg.chron, seg.ns).forEach(function (blk) {
            var x = blk.recs[0], tb = sg.trB[x.branch ? String(x.branch.id) : ''] || {}, to = trOf(x, 'outcome') || {};
            out.push('#### 第 ' + blk.ns.join('、') + ' 次：选择了「' + (x.branch ? PT(x.branch.name, tb.name).replace(/\n/g, ' / ') : '（未选择）') + '」' + (blk.recs.length > 1 ? '（×' + blk.recs.length + '，结果相同）' : '') + (blk.recs.some(function (y) { return y.starred; }) ? ' ★' : ''), '');
            blk.recs.forEach(function (y) { if (y.journalEntry) out.push('*游戏日志：' + htmlToText(y.journalEntry.title) + (y.journalEntry.flDate ? '（' + y.journalEntry.flDate + '）' : '') + '*', ''); });
            if (x.outcome) out.push('**' + PT(x.outcome.name || '结果', to.name).replace(/\n/g, ' / ') + '**', '', PT(x.outcome.description, to.description), '');
            if (blk.msgsDiffer) blk.recs.forEach(function (y, i) { out.push('*第 ' + blk.ns[i] + ' 次的变化：*'); out.push.apply(out, msgLines(y, '- ')); out.push(''); });
            else if (x.messages && x.messages.length) { out.push.apply(out, msgLines(x, '- ')); out.push(''); }
            blk.recs.forEach(function (y) { if (y.note) out.push('> 📝 ' + y.note.replace(/\n/g, '\n> '), ''); });
          });
        });
        return;
      }
      if (r.kind === 'raw') { out.push('### ' + fmtTime(r.t) + ' 接口记录', '', '`' + (r.raw && r.raw.url) + '`', '', '```json', r.raw && r.raw.res || '', '```', ''); return; }
      if (r.kind === 'journal') {
        out.push('### ' + ((r.outcome && r.outcome.name) || '游戏日志'), '', '*游戏日志' + (r.area ? ' · ' + r.area : '') + (journalBlock(r).length ? ' · ' + journalBlock(r).join(' · ') : '') + '*', '');
        if (r.journal && r.journal.playerMessage) out.push('> ' + r.journal.playerMessage, '');
        if (r.outcome && r.outcome.description) out.push(htmlToText(r.outcome.description), '');
        if (r.note) out.push('> 📝 ' + r.note.replace(/\n/g, '\n> '), '');
        return;
      }
      var ts1 = trOf(r, 'storylet') || {}, to1 = trOf(r, 'outcome') || {}, tb1 = (trOf(r, 'branches') || {})[r.branch ? String(r.branch.id) : ''] || {};
      out.push('### ' + PT(r.storylet ? r.storylet.name : storyName(r), ts1.name).replace(/\n/g, ' / ') + (r.branch && r.branch.name ? ' › ' + PT(r.branch.name, tb1.name).replace(/\n/g, ' / ') : ''), '');
      out.push('*' + fmtTime(r.t) + (r.char ? ' · ' + r.char : '') + (r.area ? ' · ' + r.area : '') + (r.starred ? ' · ★' : '') + '*', '');
      if (r.storylet && r.storylet.description) out.push(mdQuote(PT(r.storylet.description, ts1.description)), '');
      var bl2 = branchList(r), lab2 = {};
      bl2.forEach(function (b) { if (b._chosen) lab2[String(b.id)] = '已选择'; });
      if (bl2.length > 1) { out.push('**当时的选项：**', ''); out.push.apply(out, optionLines(bl2, lab2, trOf(r, 'branches'), true)); out.push(''); }
      else if (r.branch && r.branch.description) out.push('**选择：' + PT(r.branch.name || '', tb1.name).replace(/\n/g, ' / ') + '**', '', mdQuote(PT(r.branch.description, tb1.description)), '');
      if (r.journalEntry) out.push('*游戏日志：' + htmlToText(r.journalEntry.title) + (r.journalEntry.flDate ? '（' + r.journalEntry.flDate + '）' : '') + '*', '');
      if (r.outcome) out.push('**' + PT(r.outcome.name || '结果', to1.name).replace(/\n/g, ' / ') + '**', '', PT(r.outcome.description, to1.description), '');
      if (r.messages && r.messages.length) { out.push.apply(out, msgLines(r, '- ')); out.push(''); }
      if (r.note) out.push('> 📝 ' + r.note.replace(/\n/g, '\n> '), '');
    });
    return out.join('\n');
  }
  function exportHTML(recs, css) {
    var day = '', parts = [];
    buildGroups(recs).forEach(function (g) {
      var d = dayLabel(g[0]);
      if (d !== day) { day = d; parts.push('<h2 class="day"><span>' + d + '</span></h2>'); }
      parts.push(renderGroup(g, { static: true }));
    });
    return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>沦敦故事回顾</title>' + FONT_LINK + '<style>' + css + '\nbody{margin:0;background:#1d1d1d}.root{display:block}.list{max-width:1000px;margin:0 auto;overflow:visible}' +
      '.rec .meta button,.rec .tabs{display:none}.flview{min-height:100vh}</style></head><body><div class="root"><div class="list flview">' +
      '<div class="fl-doc-head"><h1 class="fl-doc-title">沦敦故事回顾</h1><p class="fl-doc-sub">导出于 ' + fmtTime(Date.now()) + '，共 ' + recs.length + ' 条</p></div><div class="fl-tab">' +
      parts.join('\n') + '</div></div></div><script>document.addEventListener("error",function(e){var t=e.target;if(!t||t.tagName!=="IMG")return;var f=t.getAttribute("data-fb");if(f&&t.src!==f){t.removeAttribute("data-fb");t.src=f;return;}t.parentNode.classList.add("noimg");t.remove();},true);<\/script></body></html>';
  }
  function exportJSON(recs) {
    return JSON.stringify({ format: 'fl-chronicle', version: 1, exportedAt: new Date().toISOString(), count: recs.length, records: recs.map(strip) }, null, 1);
  }
  function download(name, text, mime) {
    var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    (document.body || document.documentElement).appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  /** 解析导入文件（本工具的备份，或纯记录数组） */
  function parseImport(text) {
    var data = JSON.parse(text);
    var arr = Array.isArray(data) ? data : (data && Array.isArray(data.records) ? data.records : null);
    if (!arr) throw new Error('不是沦敦故事回顾的备份文件');
    return arr.filter(function (r) { return r && r.id && r.t; });
  }

  /* ---------- 单条记录渲染 ---------- */
  function renderRec(r, opt) {
    opt = opt || {};
    var h = [];
    h.push('<article class="rec' + (r.starred ? ' starred' : '') + '" data-id="' + esc(r.id) + '">');
    h.push('<div class="meta"><time>' + fmtTime(r.t) + '</time>' +
      (r.char ? '<span>· ' + esc(r.char) + '</span>' : '') +
      (r.area ? '<span>· ' + esc(r.area) + '</span>' : '') + journalTag(r) +
      (opt.static && r.starred ? '<span>★</span>' : '') + '<span class="sp"></span>' +
      '<button data-a="star" class="' + (r.starred ? 'on' : '') + '" title="星标">' + (r.starred ? '★' : '☆') + '</button>' +
      '<button data-a="note">笔记</button><button data-a="copy">复制</button>' +
      (r.raw ? '<button data-a="raw">原始数据</button>' : '') +
      '<button data-a="del" class="danger">删除</button></div>');

    if (r.kind === 'raw') {
      h.push('<div class="crumb">接口记录 <span class="br">' + esc(r.raw && r.raw.url) + '</span></div>');
      h.push('<pre class="raw">' + esc(r.raw && r.raw.res) + '</pre></article>');
      return h.join('');
    }

    h.push('<div class="crumb"><span class="st">' + esc(storyName(r)) + '</span>' +
      (r.branch ? '<span class="arrow">›</span><span class="br">' + esc(r.branch.name || '（选项 #' + r.branch.id + '）') + '</span>' : '') + '</div>');

    var ctx = [];
    if (r.storylet && r.storylet.description) ctx.push('<div class="sub"><b>' + esc(r.storylet.name) + '</b><div class="body">' + toSafeHtml(r.storylet.description) + '</div></div>');
    if (r.branch && r.branch.description) ctx.push('<div class="sub"><b>选择：' + esc(r.branch.name) + '</b><div class="body">' + toSafeHtml(r.branch.description) + '</div></div>');
    if (ctx.length) h.push('<details' + (opt.openCtx ? ' open' : '') + '><summary>故事开头与所选选项原文</summary>' + ctx.join('') + '</details>');

    if (r.outcome) h.push('<h3>' + esc(r.outcome.name || '结果') + (r.outcome.linked ? '<span class="tag">接续故事</span>' : '') + '</h3>');
    if (r.pageText && !opt.static) h.push('<div class="tabs"><button data-a="tab" data-v="orig" class="on">游戏原文</button><button data-a="tab" data-v="page">页面显示文本</button></div>');
    h.push('<div class="body orig">' + (r.outcome ? toSafeHtml(r.outcome.description) : '<i>（这次请求没有解析出结果正文，请查看“原始数据”。）</i>') + '</div>');
    if (r.pageText) {
      if (opt.static) h.push('<details><summary>页面显示文本</summary><div class="body pre">' + esc(r.pageText) + '</div></details>');
      else h.push('<div class="body pre page hidden">' + esc(r.pageText) + '</div>');
    }
    if (r.messages && r.messages.length) {
      h.push('<ul class="msgs">' + r.messages.map(function (m) { return '<li>' + toSafeHtml(m.text) + '</li>'; }).join('') + '</ul>');
    }
    if (r.note) h.push('<div class="notetext">' + esc(r.note) + '</div>');
    h.push('</article>');
    return h.join('');
  }


  /* ---------- 沦敦风格渲染 ---------- */
  var IMG_BASE = 'https://images.fallenlondon.com/icons/';
  function iconUrl(name, small) {
    if (!name) return '';
    if (/^(https?:)?\/\//.test(name)) return name;
    return IMG_BASE + encodeURIComponent(String(name).replace(/\.png$/i, '')) + (small ? 'small' : '') + '.png';
  }
  function icon(name, cls, small) {
    if (!name) return '<div class="' + cls + ' noimg"></div>';
    return '<div class="' + cls + '"><img loading="lazy" alt="" src="' + esc(iconUrl(name, small)) + '" data-fb="' + esc(iconUrl(name, !small)) + '"></div>';
  }
  /** 旧记录没有单独存图片名：从原始数据里补出来（只在显示时用，不改存档） */
  function enrich(r) {
    if (r._en || !r.raw || !r.raw.res) return r;
    r._en = true;
    try {
      var res = JSON.parse(r.raw.res), end = res.endStorylet, ev = end && (end.event || end);
      if (r.outcome && !r.outcome.image) {
        var src = (ev && ev.image) ? ev : (res.storylet || null);
        if (src && src.image) r.outcome.image = src.image;
      }
      if (r.outcome && r.outcome.linking == null && end) r.outcome.linking = !!(end.isLinkingEvent || end.isDirectLinkingEvent);
      if (r.outcome && !r.outcome.linked) {
        var roll = (Array.isArray(res.messages) ? res.messages : []).map(function (m) { return m && m.type || ''; }).join(' ');
        r.outcome.success = /DifficultyRollFailure/.test(roll) ? false : /DifficultyRollSuccess/.test(roll) ? true : null;
      }
      if (r.messages && r.messages.length && r.messages.every(function (m) { return !m.image; })) {
        var imgs = [];
        (function walk(x) {
          if (!x) return;
          if (Array.isArray(x)) { x.forEach(walk); return; }
          if (typeof x === 'object') {
            if (typeof x.message === 'string') imgs.push(x.image || (x.possession && x.possession.image) || (x.quality && x.quality.image) || '');
            else Object.keys(x).forEach(function (k) { if (x[k] && typeof x[k] === 'object') walk(x[k]); });
          }
        })(res.messages);
        if (imgs.length === r.messages.length) r.messages.forEach(function (m, i) { m.image = imgs[i]; });
      }
    } catch (e) {}
    return r;
  }
  function metaBar(r, opt) {
    var sub = opt && opt.sub;
    return '<div class="meta">' + (r.kind === 'journal' ? '<span class="jtag">游戏日志</span>' + (r.journal && r.journal.date ? '<time>' + fmtTime(r.t) + '</time>' : '') : '<time>' + fmtTime(r.t) + '</time>') +
      (r.char ? '<span>· ' + esc(r.char) + '</span>' : '') +
      (r.area ? '<span>· ' + esc(r.area) + '</span>' : '') + journalTag(r) + (sub ? '' : bookChips(storyKey(r))) +
      (opt.static && r.starred ? '<span>★</span>' : '') + '<span class="sp"></span>' +
      (sub || !storyKey(r) ? '' : '<button data-a="book" title="收入日志本">📖 日志本</button>') +
      '<button data-a="star" class="' + (r.starred ? 'on' : '') + '" title="星标">' + (r.starred ? '★' : '☆') + '</button>' +
      '<button data-a="note">笔记</button><button data-a="copy">复制</button>' +
      (r.raw ? '<button data-a="raw">原始数据</button>' : '') +
      '<button data-a="del" class="danger">删除</button></div>';
  }

  /* ---------- 日志本（把故事分门别类、按顺序串起来） ---------- */
  /** 一个“故事”的标识：同一个游戏故事（storylet）；只有游戏日志内容的条目各自算一个 */
  function storyKey(r) {
    if (!r) return null;
    if (r.storylet && r.storylet.id != null && (r.kind === 'choice' || r.kind === 'storylet')) return 's:' + r.storylet.id;
    if (r.kind === 'journal') return 'j:' + r.id;
    return null;
  }
  function storyInfo(recs) {
    var last = recs[recs.length - 1] || {}, img = '', name = '';
    for (var i = recs.length - 1; i >= 0 && !(name && img); i--) {
      var r = recs[i];
      if (!name) name = r.kind === 'journal' ? htmlToText((r.outcome || {}).name) : htmlToText((r.storylet || {}).name);
      if (!img) img = r.kind === 'journal' ? (r.outcome || {}).image : (r.storylet || {}).image;
    }
    return { name: name || '（未命名故事）', image: img || '', char: last.char || '' };
  }
  /** 当前所有日志本：故事 → 所在日志本 */
  var BOOK_INDEX = {};
  function setBookIndex(books) {
    BOOK_INDEX = {};
    books.forEach(function (b) { (b.chapters || []).forEach(function (c) { (BOOK_INDEX[c.key] = BOOK_INDEX[c.key] || []).push({ id: b.id, name: b.name }); }); });
  }
  function bookChips(key) {
    if (!key) return '';
    return '<span class="bchips" data-key="' + esc(key) + '">' + (BOOK_INDEX[key] || []).map(function (b) { return '<span class="bchip">📖 ' + esc(b.name) + '</span>'; }).join('') + '</span>';
  }
  /** 根据游戏里“一个选择直接接到下一个故事”的情况，找出故事之间的连接 */
  function linkGraph(recs) {
    var adj = {}, list = recs.filter(function (r) { return storyKey(r); }).sort(function (a, b) { return a.t - b.t; });
    function edge(a, b) { if (!a || !b || a === b) return; (adj[a] = adj[a] || {})[b] = 1; (adj[b] = adj[b] || {})[a] = 1; }
    list.forEach(function (r, i) {
      enrich(r);
      var k = storyKey(r), o = r.outcome;
      if (!o) return;
      if (o.linked && o.id != null) edge(k, 's:' + o.id);
      if (o.linking || o.linked) {
        for (var j = i + 1; j < list.length && list[j].t - r.t < 20 * 60 * 1000; j++) {
          if (list[j].char !== r.char) continue;
          edge(k, storyKey(list[j])); break;
        }
      }
    });
    return adj;
  }
  /** 连在一起的故事群（自动发现的故事线），按第一次出现的时间排序 */
  function storyLines(recs) {
    var adj = linkGraph(recs), seen = {}, first = {}, lines = [];
    recs.forEach(function (r) { var k = storyKey(r); if (k && (first[k] == null || r.t < first[k])) first[k] = r.t; });
    Object.keys(adj).forEach(function (k) {
      if (seen[k]) return;
      var comp = [], stack = [k]; seen[k] = 1;
      while (stack.length) { var x = stack.pop(); comp.push(x); Object.keys(adj[x] || {}).forEach(function (y) { if (!seen[y]) { seen[y] = 1; stack.push(y); } }); }
      if (comp.length > 1) lines.push(comp.sort(function (a, b) { return (first[a] || 0) - (first[b] || 0); }));
    });
    return lines;
  }
  /* ---------- 故事进程：按“一次来访”切开记录，同一故事的不同进度分开 ---------- */
  var VISIT_GAP = 45 * 60 * 1000;
  function stageText(r) { return htmlToText((r.storylet || {}).description || '').replace(/\s+/g, ' ').trim(); }
  function wordBag(s) { var m = {}; (s.toLowerCase().match(/[\w一-鿿'-]+/g) || []).forEach(function (w) { m[w] = (m[w] || 0) + 1; }); return m; }
  /** 两段故事页文字有多像（0~1）：只差几个词的（比如数值、名字）算同一进度 */
  function textSim(a, b) {
    if (a === b) return 1;
    var A = wordBag(a), B = wordBag(b), na = 0, nb = 0, c = 0;
    Object.keys(A).forEach(function (w) { na += A[w]; if (B[w]) c += Math.min(A[w], B[w]); });
    Object.keys(B).forEach(function (w) { nb += B[w]; });
    return na + nb ? 2 * c / (na + nb) : 1;
  }
  /** 每个故事的“进度”：故事页文字明显不同就算新进度，按第一次出现编号。返回 rec.id → {key, stage, of} */
  function stagesOf(recs) {
    var per = {}, out = {};
    recs.forEach(function (r) {
      var k = storyKey(r); if (!k || r.kind === 'journal') return;
      var p = per[k] = per[k] || { reps: [] }, s = stageText(r), idx = -1;
      for (var i = 0; i < p.reps.length; i++) if (p.reps[i] === s || textSim(p.reps[i], s) >= 0.8) { idx = i; break; }
      if (idx < 0) { idx = p.reps.length; p.reps.push(s); }
      out[r.id] = { key: k, stage: idx };
    });
    recs.forEach(function (r) { var o = out[r.id]; if (o) o.of = per[o.key].reps.length; });
    return out;
  }
  /** 把全部记录切成“片段”：同一角色、同一故事、同一进度、中间没有隔太久的连续选择算一段 */
  function stepsOf(recs) {
    var list = recs.filter(function (r) { return storyKey(r) && r.kind !== 'journal'; }).sort(function (a, b) { return a.t - b.t; });
    var st = stagesOf(list), steps = [], cur = null, lastByChar = {};
    list.forEach(function (r) {
      var s = st[r.id], prev = lastByChar[r.char || ''];
      if (prev && prev.key === s.key && prev.stage === s.stage && r.t - prev.t1 < VISIT_GAP) { prev.recs.push(r); prev.t1 = r.t; return; }
      cur = { key: s.key, stage: s.stage, of: s.of, char: r.char || '', recs: [r], t0: r.t, t1: r.t };
      steps.push(cur); lastByChar[r.char || ''] = cur;
    });
    return steps;
  }
  /** 把片段合成“来访”：同一角色连续停留在同一个故事里的几段（中间进度可以变）算一次来访。only：只看这些故事 */
  function visitsOf(steps, only) {
    var visits = [], seen = {}, lastByChar = {}, gapByChar = {};
    steps.forEach(function (s) {
      if (only && !only[s.key]) { if (lastByChar[s.char]) gapByChar[s.char] = (gapByChar[s.char] || 0) + 1; lastByChar[s.char] = lastByChar[s.char] && { v: lastByChar[s.char].v, broken: true }; return; }
      var prev = lastByChar[s.char];
      if (prev && !prev.broken && prev.v.key === s.key && s.t0 - prev.v.t1 < VISIT_GAP) { var pv = prev.v; pv.steps.push(s); pv.recs = pv.recs.concat(s.recs); pv.t1 = s.t1; return; }
      var v = { key: s.key, stage: s.stage, of: s.of, char: s.char, steps: [s], recs: s.recs.slice(), t0: s.t0, t1: s.t1, nth: (seen[s.key] = (seen[s.key] || 0) + 1),
                prev: prev ? prev.v : null, skipped: gapByChar[s.char] || 0 };
      visits.push(v); lastByChar[s.char] = { v: v }; gapByChar[s.char] = 0;
    });
    return visits;
  }
  function bookKeys(book) { var keys = {}; (book.chapters || []).forEach(function (c) { keys[c.key] = 1; }); return keys; }
  function journalOnly(keys, recs) {
    var out = [];
    recs.forEach(function (r) { var k = storyKey(r); if (k && keys[k] && k.indexOf('j:') === 0) out.push({ key: k, stage: 0, of: 1, char: r.char || '', steps: [], recs: [r], t0: r.t, t1: r.t, nth: 1, prev: null, skipped: 0 }); });
    return out;
  }
  /** 一本日志的“游戏进程”：按时间排列的来访 */
  function bookVisits(book, recs) {
    var keys = bookKeys(book);
    return visitsOf(stepsOf(recs), keys).concat(journalOnly(keys, recs)).sort(function (a, b) { return a.t0 - b.t0; });
  }
  /** 线索板用的图：节点 = 某个故事在你进入时所处的进度（同一进度的多次来访合成一张卡）；连线 = 你实际从一处走到另一处，标上离开前选的选项 */
  function bookGraph(book, recs) {
    var keys = bookKeys(book), visits = visitsOf(stepsOf(recs), keys), nodes = {}, order = [], edges = {};
    visits.forEach(function (v) {
      var id = v.key + '#' + v.stage, n = nodes[id];
      if (!n) { n = nodes[id] = { id: id, key: v.key, stage: v.stage, of: v.of, visits: [], n: 0, t0: v.t0 }; order.push(n); }
      n.visits.push(v); n.n += v.recs.length; v.node = n;
      var p = v.prev;
      if (p && p.node && p.node !== n) {
        var ek = p.node.id + '>' + id, e = edges[ek], last = p.recs[p.recs.length - 1];
        if (!e) e = edges[ek] = { a: p.node.id, b: id, n: 0, labels: [], later: true };
        e.n++;
        var lb = htmlToText((last.branch || {}).name || '');
        if (lb && e.labels.indexOf(lb) < 0) e.labels.push(lb);
        if (v.t0 - p.t1 < 6 * 3600 * 1000 && !v.skipped) e.later = false;
      }
    });
    journalOnly(keys, recs).forEach(function (v) {
      var n = { id: v.key + '#0', key: v.key, stage: 0, of: 1, visits: [v], n: 1, t0: v.t0 };
      nodes[n.id] = n; order.push(n);
    });
    order.forEach(function (n) {
      var rs = []; n.visits.forEach(function (v) { rs = rs.concat(v.recs); });
      var info = storyInfo(rs); n.name = info.name; n.image = info.image;
      var st = (n.visits[0].recs[0] || {}).storylet || {}; n.teaser = htmlToText(st.teaser || st.description || '').replace(/\s+/g, ' ').slice(0, 150);
      n.stages = 0; n.visits.forEach(function (v) { n.stages = Math.max(n.stages, v.steps.length); });
    });
    order.sort(function (a, b) { return a.t0 - b.t0; });
    return { nodes: nodes, order: order, edges: Object.keys(edges).map(function (k) { return edges[k]; }) };
  }
  /** 自动排版：按游戏里的先后分层（同一层 = 从同一处分出去的分支），再像读书一样一行行“蛇形”排开 */
  function layoutGraph(g, opt) {
    opt = opt || {};
    var W = opt.w || 200, H = opt.h || 150, GX = opt.gx || 74, GY = opt.gy || 86, COLS = Math.max(2, opt.cols || 5);
    var rank = {}, idx = {};
    g.order.forEach(function (n, i) { idx[n.id] = i; });
    var preds = {}; g.edges.forEach(function (e) { if (idx[e.a] < idx[e.b]) (preds[e.b] = preds[e.b] || []).push(e.a); });
    var prevRank = -1;
    g.order.forEach(function (n) {
      var ps = preds[n.id] || [];
      rank[n.id] = ps.length ? Math.max.apply(null, ps.map(function (p) { return rank[p] + 1; })) : prevRank + 1;
      prevRank = Math.max(prevRank, rank[n.id]);
    });
    var seq = g.order.slice().sort(function (a, b) { return rank[a.id] - rank[b.id] || a.t0 - b.t0; }), pos = {};
    seq.forEach(function (n, i) {
      var row = Math.floor(i / COLS), col = i % COLS; if (row % 2 === 1) col = COLS - 1 - col;
      var h = 0; for (var k = 0; k < n.id.length; k++) h = (h * 33 + n.id.charCodeAt(k)) | 0;
      var jx = opt.jitter ? ((h & 31) - 16) : 0, jy = opt.jitter ? (((h >> 5) & 31) - 16) : 0;
      pos[n.id] = [col * (W + GX) + jx, row * (H + GY) + jy + (opt.jitter ? 10 : 0)];
    });
    return pos;
  }
  function newBookId() { return 'book-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  /** 导出一本日志：网页 / Markdown / 纯文本 */
  function exportBook(book, byKey, fmt, css) {
    var chs = (book.chapters || []).map(function (c, i) {
      var recs = (byKey[c.key] || []).slice().sort(function (a, b) { return a.t - b.t; });
      return { n: i + 1, name: recs.length ? storyInfo(recs).name : c.name, recs: recs };
    });
    if (fmt === 'html') {
      var body = chs.map(function (c) {
        return '<h2 class="day chap-h"><span>第 ' + c.n + ' 章 · ' + esc(c.name) + '</span></h2>' +
          (c.recs.length ? renderGroup(c.recs, { static: true }) : '<p class="fl-jmeta">（这一章暂时没有记录）</p>');
      }).join('\n');
      return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>' + esc(book.name) + ' · 沦敦故事回顾</title>' + FONT_LINK + '<style>' + css +
        '\nbody{margin:0;background:#1d1d1d}.root{display:block}.list{overflow:visible}.rec .meta button,.fl-gmeta button,.tabs{display:none}.flview{min-height:100vh}</style></head><body><div class="root"><div class="list flview">' +
        '<div class="fl-doc-head"><h1 class="fl-doc-title">📖 ' + esc(book.name) + '</h1><p class="fl-doc-sub">' + (book.desc ? esc(book.desc) + ' · ' : '') + chs.length + ' 章 · 导出于 ' + fmtTime(Date.now()) + '</p></div>' +
        '<div class="fl-tab">' + body + '</div></div></div><script>document.addEventListener("error",function(e){var t=e.target;if(!t||t.tagName!=="IMG")return;var f=t.getAttribute("data-fb");if(f&&t.src!==f){t.removeAttribute("data-fb");t.src=f;return;}t.parentNode.classList.add("noimg");t.remove();},true);<\/script></body></html>';
    }
    if (fmt === 'md') {
      var out = ['# 📖 ' + book.name, ''];
      if (book.desc) out.push(book.desc, '');
      out.push('*' + chs.length + ' 章 · 导出于 ' + fmtTime(Date.now()) + '*', '');
      chs.forEach(function (c) {
        out.push('## 第 ' + c.n + ' 章 · ' + c.name, '');
        if (!c.recs.length) { out.push('（这一章暂时没有记录）', ''); return; }
        var md = exportMD(c.recs), at = md.indexOf('\n## ');
        out.push(md.slice(at + 1).replace(/^(#{2,5}) /gm, '#$1 '), '');
      });
      return out.join('\n');
    }
    return '📖 ' + book.name + '\n' + (book.desc ? book.desc + '\n' : '') + '导出于 ' + fmtTime(Date.now()) + '\n\n' + chs.map(function (c) {
      var t = c.recs.length ? exportTXT(c.recs) : '（这一章暂时没有记录）\n';
      return '════ 第 ' + c.n + ' 章 · ' + c.name + ' ════\n\n' + t.slice(t.indexOf('\n') + 1).replace(/^\n+/, '');
    }).join('\n\n');
  }
  /** 记录里的全部选项（老记录只有所选的那一个） */
  function branchList(r) {
    var chosenId = r.branch ? String(r.branch.id) : null;
    var list = (r.storylet && Array.isArray(r.storylet.branches) && r.storylet.branches.length) ? r.storylet.branches.slice() : [];
    if (!list.length && r.branch) list = [r.branch];
    var found = false;
    list = list.map(function (b) { var c = chosenId !== null && String(b.id) === chosenId; if (c) found = true; return Object.assign({}, b, { _chosen: c }); });
    if (r.branch && !found) list.push(Object.assign({}, r.branch, { _chosen: true }));
    return list;
  }
  /* 解锁条件：游戏里选项/故事右下角的小图标（悬停显示说明） */
  function reqLocked(q) { return /lock/i.test(q.status || '') && !/unlock/i.test(q.status || ''); }
  function reqIcons(reqs) {
    if (!reqs || !reqs.length) return '';
    return '<span class="fl-reqicons">' + reqs.map(function (q) {
      return '<span class="fl-reqicon' + (reqLocked(q) ? ' locked' : '') + '" title="' + esc(htmlToText(q.tooltip || q.name)) + '">' +
        (q.image ? '<img alt="" src="' + esc(iconUrl(q.image, true)) + '">' : '<span class="fl-reqdot"></span>') + '</span>';
    }).join('') + '</span>';
  }
  function reqList(reqs) {
    if (!reqs || !reqs.length) return '';
    return '<ul class="fl-reqlist">' + reqs.map(function (q) {
      return '<li class="' + (reqLocked(q) ? 'locked' : '') + '">' + (reqLocked(q) ? '✗ ' : '✓ ') + toSafeHtml(q.tooltip || q.name) + '</li>';
    }).join('') + '</ul>';
  }
  function reqText(reqs, indent) {
    return (reqs || []).map(function (q) { return indent + (reqLocked(q) ? '✗ ' : '✓ ') + htmlToText(q.tooltip || q.name); });
  }
  function renderBranch(b, chosen, label, tb) {
    tb = tb || {};
    var ch = (b.challenges || []).map(function (c, i) {
      var tc = (tb.challenges || [])[i] || {};
      return '<div class="fl-challenge">' + icon(c.image, 'fl-cicon', true) + '<div><div class="fl-h4">' + TT(c.name || '挑战', tc.name) + '</div>' +
        (c.description ? '<div class="fl-cdesc">' + TB(c.description, tc.description) + '</div>' : '') + '</div></div>';
    }).join('');
    var req = reqList(b.requirements);
    return '<section class="fl-branch' + (chosen ? ' chosen' : ' other') + (b.isLocked ? ' locked' : '') + '"><div class="fl-left">' + icon(b.image, 'fl-card') + '</div><div class="fl-body">' +
      '<h3 class="fl-h3">' + TT(b.name || '（选项 #' + b.id + '）', tb.name) + '</h3>' +
      (b.description ? '<div class="fl-desc">' + TB(b.description, tb.description) + '</div>' : '') + ch + req +
      '<div class="fl-buttons">' + reqIcons(b.requirements) + (chosen ? '<span class="fl-btn">' + esc(label || '已选择') + '</span>' : '<span class="fl-btn fl-btn--off">' + (b.isLocked ? '未解锁' : '未选择') + '</span>') + '</div></div></section>';
  }
  function journalTag(r) {
    if (r.journalEntry) return '<span class="jtag" title="已和游戏日志条目合并">日志 · ' + esc(plainShort(r.journalEntry.title || '')) + '</span>';
    if (r.journaled) return '<span class="jtag" title="你在游戏里把它存入了日志">已存入日志</span>';
    return '';
  }
  function plainShort(h) { return htmlToText(h).replace(/\s+/g, ' ').slice(0, 40); }
  function flRoot(cls, img, title, inner, titleHtml) {
    return '<section class="fl-root ' + cls + '"><div class="fl-left">' + icon(img, 'fl-rootimg') + '</div>' +
      '<div class="fl-body"><h2 class="fl-h2">' + (titleHtml != null ? titleHtml : esc(title || '')) + '</h2>' + inner + '</div></section>';
  }
  // 故事开头 —— 游戏里的 .media--root
  function storyletPart(st, opt, tr) {
    if (!st || !(st.name || st.description)) return '';
    tr = tr || {};
    var long = htmlToText(st.description).length > 120;
    return flRoot('fl-storylet', st.image, st.name,
      '<div class="fl-desc' + (long && !opt.static ? ' clamp' : '') + '">' + TB(st.description, tr.description) + '</div>' +
      (long && !opt.static ? '<button data-a="expand" class="fl-link">展开全文</button>' : '') +
      (st.requirements && st.requirements.length ? '<div class="fl-streq">' + reqList(st.requirements) + reqIcons(st.requirements) + '</div>' : ''), TT(st.name, tr.name));
  }
  // 故事下的选项 —— 游戏里的 .branch；按原顺序排列，选过的高亮（带“第几次选择”），其余变淡
  function optionsPart(opts, labels, opt, trB) {
    trB = trB || {};
    if (!opts.length) return '';
    var others = opts.filter(function (b) { return !labels[String(b.id)]; }).length, h = [];
    h.push('<div class="fl-branches' + (opt.static ? ' show-all' : '') + '">');
    opts.forEach(function (b) { var l = labels[String(b.id)]; h.push(renderBranch(b, !!l, l, trB[String(b.id)])); });
    if (others && !opt.static) h.push('<button data-a="others" class="fl-link fl-others-toggle">显示当时其他 ' + others + ' 个选项</button>');
    h.push('</div>');
    return h.join('');
  }
  // 一次选择的结果：结果正文 + 变化 + 日志 + 笔记
  function msgsPart(r) {
    if (!r.messages || !r.messages.length) return '';
    return '<section class="fl-qu">' + r.messages.map(function (m, i) {
      return '<div class="fl-q"><div class="fl-qleft">' + icon(m.image, 'fl-qicon', true) + '</div><div class="fl-qtext">' + TB(m.text, msgTr(r, i)) + '</div></div>';
    }).join('') + '</section>';
  }
  // mini：同一选项、同一结果的重复：不再重复结果正文，只列这一次的变化（若与第一次不同）
  function resultPart(r, opt, mini, showMsgs) {
    var h = [], o = r.outcome, to = trOf(r, 'outcome') || {};
    // 旧版“页面显示文本”常抓错位置，只在没有逐项译文时才保留它的切换按钮
    var oldPt = r.pageText && !r.tr;
    var inner = (oldPt && !opt.static ? '<div class="tabs"><button data-a="tab" data-v="orig" class="on">游戏原文</button><button data-a="tab" data-v="page" title="旧版抓取的页面文字，可能对不上">旧版页面文本</button></div>' : '') +
      '<div class="body orig fl-desc">' + (o ? TB(o.description, to.description) : '<i>（这次没有解析出结果正文，请查看“原始数据”。）</i>') + '</div>' +
      (oldPt && !opt.static ? '<div class="body pre page fl-desc hidden">' + esc(r.pageText) + '</div>' : '');
    if (r.kind !== 'storylet' && !mini) h.push(flRoot('fl-outcome', o && o.image, o ? o.name : '结果', inner, o ? TT(o.name, to.name) : null));
    // 变化 —— 游戏里的 .branch.media--quality-updates
    if (!mini || showMsgs) h.push(msgsPart(r));
    var je = r.journalEntry || (r.journaled && { title: r.journaled.message });
    if (je) {
      var sub2 = ((je.flDate || '') + (je.area ? ' (' + je.area + ')' : '')).trim();
      h.push('<section class="fl-qu fl-jbox"><div class="fl-jlabel">游戏日志中的这一条</div><div class="fl-h3">' + toSafeHtml(je.title || '') + '</div>' +
        (sub2 ? '<div class="fl-jmeta">' + esc(sub2) + '</div>' : '') +
        (je.playerMessage && plainShort(je.playerMessage) !== plainShort(je.title || '') ? '<div class="fl-jmsg">' + toSafeHtml(je.playerMessage) + '</div>' : '') + '</section>');
    }
    if (r.note) h.push('<div class="notetext">' + esc(r.note) + '</div>');
    return h.join('');
  }
  function renderFL(r, opt) {
    opt = opt || {};
    if (r.kind === 'raw') return renderRec(r, opt);
    enrich(r);
    var h = ['<article class="rec fl' + (r.starred ? ' starred' : '') + '" data-id="' + esc(r.id) + '">', metaBar(r, opt)];
    // 游戏日志条目 —— 按游戏日志页的样子：标题 / 游戏内日期（地点）/ 正文
    if (r.kind === 'journal') {
      var j = r.journal || {}, jo = r.outcome || {}, pm = j.playerMessage;
      var sub = ((j.flDate || '') + (r.area ? ' (' + r.area + ')' : '')).trim();
      h.push(flRoot('fl-outcome fl-journal', jo.image, '',
        (sub ? '<h3 class="fl-h3 fl-jdate">' + esc(sub) + '</h3>' : '') +
        '<div class="body orig fl-desc">' + toSafeHtml(jo.description || pm || '') + '</div>' +
        (pm && jo.description && jo.description !== pm ? '<div class="fl-jmsg">' + toSafeHtml(pm) + '</div>' : '') +
        (j.tags && j.tags.length ? '<div class="fl-jmeta">标签：' + esc(j.tags.join('、')) + '</div>' : ''), toSafeHtml(jo.name || '')));
      if (r.note) h.push('<div class="notetext">' + esc(r.note) + '</div>');
      h.push('</article>');
      return h.join('');
    }
    h.push(storyletPart(r.storylet, opt, trOf(r, 'storylet')));
    var labels = {}; if (r.branch) labels[String(r.branch.id)] = '已选择';
    h.push(optionsPart(branchList(r), labels, opt, trOf(r, 'branches')));
    h.push(resultPart(r, opt));
    h.push('</article>');
    return h.join('');
  }

  /* ---------- 同一个故事里的多次选择合并成一张故事卡 ---------- */
  function groupKey(r) {
    if ((r.kind !== 'choice' && r.kind !== 'storylet') || !r.storylet || r.storylet.id == null) return null;
    return [r.char || '', r.storylet.id, dayLabel(r)].join('|');
  }
  /** 把（当前排序下）相邻、同一故事的记录合并成一组 */
  function buildGroups(list) {
    var groups = [], cur = null, curKey = null;
    list.forEach(function (r) {
      var k = groupKey(r);
      if (k && k === curKey) cur.push(r);
      else { cur = [r]; groups.push(cur); curKey = k; }
    });
    return groups;
  }
  /** 这一组里出现过的全部选项（以最新一次为准，按游戏里的顺序），并标出第几次选了哪个 */
  function groupOptions(recs, nums) {
    var chron = recs.slice().sort(function (a, b) { return a.t - b.t; });
    var opts = [], seen = {}, labels = {}, picks = {};
    chron.slice().reverse().forEach(function (r) {
      branchList(r).forEach(function (b) { var k = String(b.id); if (!seen[k]) { seen[k] = 1; opts.push(Object.assign({}, b)); } });
    });
    // 以最新那次的选项顺序为主
    chron.forEach(function (r, i) { if (r.branch) { var k = String(r.branch.id); (picks[k] = picks[k] || []).push(nums ? nums[i] : i + 1); } });
    Object.keys(picks).forEach(function (k) { labels[k] = '第 ' + picks[k].join('、') + ' 次选择'; });
    var trSt = null, trB = {};
    chron.forEach(function (r) {
      if (r.tr && r.tr.storylet) trSt = r.tr.storylet;
      if (r.tr && r.tr.branches) Object.keys(r.tr.branches).forEach(function (k) { trB[k] = r.tr.branches[k]; });
    });
    return { chron: chron, opts: opts, labels: labels, trSt: trSt, trB: trB };
  }
  function renderGroup(recs, opt) {
    opt = opt || {};
    if (recs.length === 1) return renderFL(recs[0], opt);
    recs.forEach(enrich);
    var g = groupOptions(recs), first = g.chron[0], last = g.chron[g.chron.length - 1];
    var st = last.storylet && last.storylet.description ? last.storylet : first.storylet;
    var gk = storyKey(last), h = ['<div class="fl-group"' + (gk && !opt.static ? ' data-key="' + esc(gk) + '"' : '') + '>'];
    var sameDay = fmtTime(first.t).slice(0, 10) === fmtTime(last.t).slice(0, 10);
    h.push('<div class="meta fl-gmeta"><time>' + fmtTime(first.t) + ' – ' + (sameDay ? fmtTime(last.t).slice(11) : fmtTime(last.t)) + '</time>' +
      (last.char ? '<span>· ' + esc(last.char) + '</span>' : '') + (last.area ? '<span>· ' + esc(last.area) + '</span>' : '') +
      '<span class="gcount">同一故事 · ' + recs.length + ' 次选择</span>' + bookChips(gk) + '<span class="sp"></span>' +
      (gk && !opt.static ? '<button data-a="book" data-key="' + esc(gk) + '" title="收入日志本">📖 日志本</button>' : '') + '</div>');
    var subOpt = Object.assign({}, opt, { sub: true }), segs = storySegments(g.chron);
    segs.forEach(function (seg, si) {
      var sg = groupOptions(seg.recs, seg.ns);
      if (si > 0) h.push('<div class="fl-segnote">故事页的文字变了（随进度变化）· 从第 ' + seg.ns[0] + ' 次选择起</div>');
      h.push(storyletPart(segs.length > 1 ? (seg.ref.storylet || st) : st, opt, sg.trSt || g.trSt));
      h.push(optionsPart(sg.opts, sg.labels, opt, sg.trB));
      // 同一个选项、同一个结果的多次重复：合并成一块，只列出每次不同的变化
      groupBlocks(sg.chron, seg.ns).forEach(function (blk) {
        var r0 = blk.recs[0], tb = sg.trB[r0.branch ? String(r0.branch.id) : ''] || {};
        var bn = r0.branch ? TT(r0.branch.name || '选项 #' + r0.branch.id, tb.name) : (r0.kind === 'storylet' ? '（存入日志时尚未选择）' : '（未知选项）');
        var n = blk.recs.length;
        h.push('<div class="fl-block">');
        h.push('<div class="fl-pick"><span class="fl-pick-n">第 ' + blk.ns.join('、') + ' 次</span>选择了「' + bn + '」' + (n > 1 ? '<span class="fl-pick-x">×' + n + '（结果相同）</span>' : '') + '</div>');
        h.push('<article class="rec fl sub' + (r0.starred ? ' starred' : '') + '" data-id="' + esc(r0.id) + '">' + metaBar(r0, subOpt) + resultPart(r0, opt) + '</article>');
        if (n > 1) {
          if (!blk.msgsDiffer) h.push('<div class="fl-rep-note">这 ' + n + ' 次的结果和变化完全相同。</div>');
          blk.recs.slice(1).forEach(function (r, j) {
            h.push('<article class="rec fl sub mini' + (r.starred ? ' starred' : '') + '" data-id="' + esc(r.id) + '">' +
              '<div class="fl-rep-h">第 ' + blk.ns[j + 1] + ' 次' + (blk.msgsDiffer ? '：变化' : '') + '</div>' + metaBar(r, subOpt) + resultPart(r, opt, true, blk.msgsDiffer) + '</article>');
          });
        }
        h.push('</div>');
      });
    });
    h.push('</div>');
    return h.join('');
  }
  /** 故事页文字会随进度变化：故事开头变了、或已有选项的文字变了，就分成新的一段（新解锁的选项不算） */
  function storySegments(chron) {
    var segs = [], cur = null;
    chron.forEach(function (r, i) {
      var st = r.storylet || {}, changed = !cur;
      if (cur) {
        var ref = cur.ref.storylet || {};
        if ((st.description || '') && (ref.description || '') && st.description !== ref.description) changed = true;
        else {
          var old = {}; (ref.branches || []).forEach(function (b) { old[String(b.id)] = b; });
          (st.branches || []).forEach(function (b) { var o = old[String(b.id)]; if (o && (o.name !== b.name || o.description !== b.description)) changed = true; });
        }
      }
      if (changed) { cur = { recs: [], ns: [], ref: r }; segs.push(cur); }
      cur.recs.push(r); cur.ns.push(i + 1);
      if ((st.branches || []).length >= ((cur.ref.storylet || {}).branches || []).length) cur.ref = r; // 以这一段里选项最全的一次为准
    });
    return segs;
  }
  /** 把一组记录按“同一选项 + 同一结果”分块，保持第一次出现的顺序 */
  function groupBlocks(chron, nums) {
    var blocks = [], by = {};
    chron.forEach(function (r, i) {
      var k = r.kind === 'storylet' ? 'st:' + r.id : [r.branch && r.branch.id, r.outcome && r.outcome.id, r.outcome && r.outcome.name, r.outcome && r.outcome.description].join('|');
      if (!by[k]) { by[k] = { recs: [], ns: [] }; blocks.push(by[k]); }
      by[k].recs.push(r); by[k].ns.push(nums ? nums[i] : i + 1);
    });
    blocks.forEach(function (b) {
      var m0 = JSON.stringify((b.recs[0].messages || []).map(function (m) { return m.text; }));
      b.msgsDiffer = b.recs.some(function (r) { return JSON.stringify((r.messages || []).map(function (m) { return m.text; })) !== m0; });
    });
    return blocks;
  }
  /** 图片加载失败：先换大/小图再试一次，还不行就隐藏 */
  function imgFallback(e) {
    var t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    var fb = t.getAttribute('data-fb');
    if (fb && t.src !== fb) { t.removeAttribute('data-fb'); t.src = fb; return; }
    if (t.parentNode) t.parentNode.classList.add('noimg');
    t.remove();
  }

  function highlight(el, q) {
    if (!q) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) {
      if (n.parentNode && /^(BUTTON|TEXTAREA|TIME)$/.test(n.parentNode.nodeName)) continue;
      if (n.nodeValue.toLowerCase().indexOf(q) >= 0) nodes.push(n);
    }
    nodes.forEach(function (t) {
      var s = t.nodeValue, low = s.toLowerCase(), i = 0, j, frag = document.createDocumentFragment();
      while ((j = low.indexOf(q, i)) >= 0) {
        frag.appendChild(document.createTextNode(s.slice(i, j)));
        var m = document.createElement('mark'); m.textContent = s.slice(j, j + q.length); frag.appendChild(m);
        i = j + q.length;
      }
      frag.appendChild(document.createTextNode(s.slice(i)));
      t.parentNode.replaceChild(frag, t);
    });
  }

  /* ---------- 主界面 ---------- */
  function mountUI(cfg) {
    // cfg: { store, mode: 'userscript'|'viewer', css, settings, saveSettings }
    var mode = cfg.mode, store = cfg.store, css = cfg.css;
    var host = document.createElement('div');
    host.id = 'flc-host';
    var shadow = host.attachShadow({ mode: 'open' });
    try {
      var sheet = new CSSStyleSheet(); sheet.replaceSync(css); shadow.adoptedStyleSheets = [sheet];
    } catch (e) {
      var st = document.createElement('style'); st.textContent = css; shadow.appendChild(st);
    }
    var root = document.createElement('div');
    root.className = 'root' + (mode === 'viewer' ? ' viewer' : '');
    shadow.appendChild(root);
    root.addEventListener('error', imgFallback, true);

    var userscript = mode === 'userscript';
    root.innerHTML =
      (userscript ? '<div class="fabbar"><span class="fabgrip" title="按住拖动，可把按钮移到任意位置">⋮⋮</span><button type="button" class="fabrec" aria-pressed="true"></button>' +
        '<div class="fab" title="沦敦故事回顾（Alt+J）">📜<span class="lbl"> 回顾</span><span class="badge"></span></div></div>' : '') +
      '<div class="overlay' + (userscript ? ' hidden' : '') + '"><div class="panel">' +
      '<header>' +
      '<div class="title">沦敦故事回顾<span class="count"></span></div>' +
      '<div class="grow"><input type="search" class="q" placeholder="搜索全部文本：故事、选项、结果、笔记…"></div>' +
      '<select class="f-char"></select><select class="f-story"></select>' +
      '<label class="chk"><input type="checkbox" class="f-star">仅星标</label>' +
      '<label class="chk" title="只看存入过游戏日志、或从游戏日志导入的记录"><input type="checkbox" class="f-journal">仅日志</label>' +
      '<select class="lang" title="翻译：原文 / 译文 / 原文与译文对照（需要先开着网页翻译玩过）"><option value="orig">原文</option><option value="tr">译文</option><option value="dual">对照</option></select>' +
      '<select class="view" title="显示样式"><option value="fl">沦敦风格</option><option value="compact">紧凑</option></select>' +
      '<select class="sort"><option value="desc">新 → 旧</option><option value="asc">旧 → 新</option></select>' +
      '<button data-h="books" class="bookbtn" title="按日志本整理、阅读故事">📖 日志本</button>' +
      '<button data-h="sel" class="selbtn" title="一次选很多个故事，收进日志本">☑ 多选</button>' +
      '<div class="drop"><button data-h="export">导出 ▾</button><div class="menu hidden export-menu">' +
      '<div class="hint">导出当前筛选出的 <b class="n"></b> 条</div>' +
      '<button data-x="html">网页 HTML（适合阅读、打印）</button>' +
      '<button data-x="md">Markdown</button><button data-x="txt">纯文本 TXT</button>' +
      '<div class="sep"></div>' +
      '<button data-x="json-all">完整备份 JSON（全部记录，含原始数据）</button>' +
      '<button data-x="json">当前筛选 JSON</button></div></div>' +
      (userscript ? '<button data-h="rec" class="recbtn" title="开关记录（暂停时不会记录任何选择）"></button>' : '') +
      (userscript && cfg.importJournal ? '<button data-h="journal" title="把游戏里“保存到日志”的条目全部读进来">游戏日志</button>' : '') +
      '<button data-h="import">' + (userscript ? '导入' : '打开备份') + '</button>' +
      '<button data-h="settings">' + (userscript ? '设置' : '说明') + '</button>' +
      (userscript ? '<button data-h="close" title="关闭（Esc）">✕</button>' : '') +
      '<input type="file" class="file hidden" accept=".json,application/json" multiple>' +
      '</header>' +
      '<div class="status hidden"></div>' +
      '<div class="settings hidden"></div>' +
      '<main class="list"></main>' +
      '<div class="books hidden"><aside class="bside"></aside><main class="bmain list flview"></main></div>' +
      '</div></div>';

    var $ = function (s) { return root.querySelector(s); };
    var list = $('.list'), q = $('.q'), fChar = $('.f-char'), fStory = $('.f-story'), fStar = $('.f-star'), fJournal = $('.f-journal'), sortSel = $('.sort');
    var langSel = $('.lang');
    try { langSel.value = localStorage.getItem('flc-lang') || 'orig'; } catch (e) { langSel.value = 'orig'; }
    setLang(langSel.value);
    langSel.addEventListener('change', function () {
      setLang(langSel.value); try { localStorage.setItem('flc-lang', langSel.value); } catch (e) {}
      apply(); if (booksMode) renderBooks();
    });
    var viewSel = $('.view');
    try { viewSel.value = localStorage.getItem('flc-view') || 'fl'; } catch (e) { viewSel.value = 'fl'; }
    function isFL() { return viewSel.value === 'fl'; }
    viewSel.addEventListener('change', function () { try { localStorage.setItem('flc-view', viewSel.value); } catch (e) {} apply(); });
    var overlay = $('.overlay'), fab = $('.fab'), settingsBox = $('.settings'), menu = $('.export-menu'), fileInput = $('.file');

    var all = [], filtered = [], shown = 0, PAGE = 40, loaded = false, sessionNew = 0;

    function toast(msg) {
      var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; root.appendChild(t);
      setTimeout(function () { t.remove(); }, 2600);
    }

    function load() {
      return store.all().then(function (rs) {
        rs = rs || [];
        books = rs.filter(function (r) { return r.kind === 'book'; }).sort(function (a, b) { return (a.t || 0) - (b.t || 0); });
        all = rs.filter(function (r) { return r.kind !== 'book'; });
        setBookIndex(books);
        loaded = true; refreshFilters(); apply();
        if (booksMode) renderBooks();
      }).catch(function (e) { toast('读取记录失败：' + e.message); });
    }

    function refreshFilters() {
      var chars = {}, stories = {};
      all.forEach(function (r) { if (r.char) chars[r.char] = (chars[r.char] || 0) + 1; var s = storyName(r); stories[s] = (stories[s] || 0) + 1; });
      var cv = fChar.value, sv = fStory.value;
      fChar.innerHTML = '<option value="">全部角色</option>' + Object.keys(chars).sort().map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '（' + chars[c] + '）</option>'; }).join('');
      fStory.innerHTML = '<option value="">全部故事（' + all.length + '）</option>' + Object.keys(stories).sort(function (a, b) { return a.localeCompare(b, 'zh'); }).map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + '（' + stories[s] + '）</option>'; }).join('');
      fChar.value = chars[cv] ? cv : ''; fStory.value = stories[sv] ? sv : '';
      fChar.classList.toggle('hidden', Object.keys(chars).length < 2);
    }

    function apply() {
      var needle = q.value.trim().toLowerCase(), c = fChar.value, s = fStory.value, star = fStar.checked;
      filtered = all.filter(function (r) {
        if (c && r.char !== c) return false;
        if (s && storyName(r) !== s) return false;
        if (star && !r.starred) return false;
        if (fJournal.checked && !(r.journaled || r.journalEntry || r.kind === 'journal')) return false;
        if (needle && searchText(r).indexOf(needle) < 0) return false;
        return true;
      });
      var asc = sortSel.value === 'asc';
      filtered.sort(function (a, b) { return asc ? a.t - b.t : b.t - a.t; });
      $('.count').textContent = filtered.length === all.length ? all.length + ' 条' : filtered.length + ' / ' + all.length + ' 条';
      list.innerHTML = ''; shown = 0; lastDay = '';
      list.classList.toggle('flview', isFL());
      box = list;
      if (!all.length) {
        list.innerHTML = userscript
          ? '<div class="empty"><div class="big">还没有记录</div>在游戏里做出一个选择，结果就会自动完整保存到这里。<br>也可以点“导入”恢复以前的备份。</div>'
          : '<div class="empty"><div class="dropzone"><div class="big">打开备份文件</div>把在游戏里导出的“完整备份 JSON”拖到这里，<br>或点右上角“打开备份”。可同时打开多个文件，会自动去重合并。</div></div>';
        bindDrop();
        return;
      }
      if (!filtered.length) { list.innerHTML = '<div class="empty">没有符合条件的记录</div>'; return; }
      if (isFL()) { box = document.createElement('div'); box.className = 'fl-tab'; list.appendChild(box); }
      groups = isFL() ? buildGroups(filtered) : filtered.map(function (r) { return [r]; });
      gShown = 0;
      more();
    }

    var lastDay = '', box = null, groups = [], gShown = 0;
    function more() {
      box = box || list;
      var old = box.querySelector('.more'); if (old) old.remove();
      var gEnd = gShown, cnt = 0, html = [];
      while (gEnd < groups.length && cnt < PAGE) { cnt += groups[gEnd].length; gEnd++; }
      for (var gi = gShown; gi < gEnd; gi++) {
        var grp = groups[gi], d = dayLabel(grp[0]);
        if (d !== lastDay) { lastDay = d; html.push('<h2 class="day"><span>' + d + '</span></h2>'); }
        html.push(isFL() ? renderGroup(grp) : renderRec(grp[0]));
      }
      gShown = gEnd;
      var end = shown + cnt;
      var tmp = document.createElement('div'); tmp.innerHTML = html.join('');
      var needle = q.value.trim().toLowerCase();
      if (needle) highlight(tmp, needle);
      while (tmp.firstChild) box.appendChild(tmp.firstChild);
      shown = end;
      requestAnimationFrame(function () {
        list.querySelectorAll('.fl-desc.clamp').forEach(function (d) {
          if (d.scrollHeight <= d.clientHeight + 2) {
            d.classList.remove('clamp');
            var b = d.nextElementSibling; if (b && b.getAttribute('data-a') === 'expand') b.remove();
          }
        });
      });
      if (sel.on || sel.order.length) markSel(list);
      if (gShown < groups.length) {
        var b = document.createElement('button'); b.className = 'more'; b.textContent = '继续加载（还有 ' + (filtered.length - shown) + ' 条）';
        b.onclick = more; box.appendChild(b);
      }
    }
    list.addEventListener('scroll', function () {
      if (gShown < groups.length && list.scrollTop + list.clientHeight > list.scrollHeight - 600) more();
    });
    if (!userscript) window.addEventListener('scroll', function () {
      if (gShown < groups.length && window.innerHeight + window.scrollY > document.body.scrollHeight - 600) more();
    });

    var timer = null;
    q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(apply, 180); });
    [fChar, fStory, fStar, fJournal, sortSel].forEach(function (el) { el.addEventListener('change', apply); });

    function byId(id) { for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return null; }

    function onRecClick(ev) {
      var btn = ev.target.closest('button[data-a]'); if (!btn) return;
      var a = btn.getAttribute('data-a');
      if (a === 'book') {
        var art0 = btn.closest('.rec'), key0 = btn.getAttribute('data-key') || storyKey(art0 && byId(art0.getAttribute('data-id')));
        if (!key0) { toast('这条记录不属于某个故事，无法收入日志本'); return; }
        openBookMenu(btn, key0); return;
      }
      if (a === 'others' || a === 'expand') {
        if (a === 'expand') { var dsc0 = btn.previousElementSibling; var c0 = dsc0.classList.toggle('clamp'); btn.textContent = c0 ? '展开全文' : '收起'; return; }
        var wrap0 = btn.closest('.fl-branches'), on0 = wrap0.classList.toggle('show-all');
        btn.textContent = on0 ? '收起其他选项' : '显示当时其他 ' + wrap0.querySelectorAll('.fl-branch.other').length + ' 个选项';
        return;
      }
      var art = btn.closest('.rec'), r = art && byId(art.getAttribute('data-id')); if (!r) return;
      if (a === 'others') {
        var wrap = btn.closest('.fl-branches'), on = wrap.classList.toggle('show-all');
        var n = wrap.querySelectorAll('.fl-branch.other').length;
        btn.textContent = on ? '收起其他选项' : '显示当时其他 ' + n + ' 个选项';
        return;
      }
      if (a === 'expand') {
        var dsc = btn.previousElementSibling; var c = dsc.classList.toggle('clamp'); btn.textContent = c ? '展开全文' : '收起'; return;
      }
      if (a === 'star') {
        r.starred = !r.starred; store.put(r);
        art.classList.toggle('starred', r.starred); btn.classList.toggle('on', r.starred); btn.textContent = r.starred ? '★' : '☆';
      } else if (a === 'tab') {
        var v = btn.getAttribute('data-v');
        art.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('on', b === btn); });
        art.querySelector('.body.orig').classList.toggle('hidden', v !== 'orig');
        var pg = art.querySelector('.body.page'); if (pg) pg.classList.toggle('hidden', v !== 'page');
      } else if (a === 'copy') {
        var txt = recToText(r);
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast('已复制这一条的全部文本'); }, function () {
          var ta = document.createElement('textarea'); ta.value = txt; root.appendChild(ta); ta.select();
          try { document.execCommand('copy'); toast('已复制'); } catch (e) { toast('复制失败'); } ta.remove();
        });
      } else if (a === 'raw') {
        var pre = art.querySelector('pre.raw');
        if (pre) { pre.remove(); return; }
        pre = document.createElement('pre'); pre.className = 'raw';
        var raw = r.raw || {}, body = raw.res;
        try { body = JSON.stringify(JSON.parse(raw.res), null, 2); } catch (e) {}
        pre.textContent = '请求：' + (raw.method || '') + ' ' + (raw.url || '') + '\n' + (raw.req || '') + '\n\n响应：\n' + body;
        art.appendChild(pre);
      } else if (a === 'note') {
        var ta2 = art.querySelector('textarea.note');
        if (ta2) { ta2.blur(); return; }
        ta2 = document.createElement('textarea'); ta2.className = 'note'; ta2.placeholder = '写点笔记…（失焦后自动保存）'; ta2.value = r.note || '';
        var nt = art.querySelector('.notetext'); if (nt) nt.remove();
        art.appendChild(ta2); ta2.focus();
        ta2.addEventListener('blur', function () {
          r.note = ta2.value.trim(); r._s = null; store.put(r); ta2.remove();
          if (r.note) { var d = document.createElement('div'); d.className = 'notetext'; d.textContent = r.note; art.appendChild(d); }
        });
      } else if (a === 'del') {
        if (!confirm('确定删除这一条记录？此操作无法撤销（除非你有备份）。')) return;
        store.remove(r.id).then(function () {
          all = all.filter(function (x) { return x !== r; }); filtered = filtered.filter(function (x) { return x !== r; });
          shown = Math.max(0, shown - 1);
          var grpEl = art.closest('.fl-group'); art.remove();
          if (grpEl && !grpEl.querySelector('.rec')) grpEl.remove();
          refreshFilters();
          $('.count').textContent = filtered.length + ' / ' + all.length + ' 条';
        });
      }
    }
    list.addEventListener('click', onRecClick);

    /* ---------- 日志本 ---------- */
    var books = [], booksMode = false, curBook = null, bmenu = null;
    var bookWrap = $('.books'), bside = $('.bside'), bmain = $('.bmain'), bookBtn = $('[data-h="books"]'), header = $('header');
    bmain.addEventListener('click', onRecClick);
    function recsByKey() { var m = {}; all.forEach(function (r) { var k = storyKey(r); if (k) (m[k] = m[k] || []).push(r); }); return m; }
    function saveBook(b) { b.updated = Date.now(); setBookIndex(books); return store.put(b); }
    function refreshChips(key) {
      root.querySelectorAll('.bchips').forEach(function (el) {
        var k = el.getAttribute('data-key'); if (key && k !== key) return;
        var t = document.createElement('span'); t.innerHTML = bookChips(k); el.replaceWith(t.firstChild);
      });
    }
    function addChapter(b, key, m, at) {
      if (b.chapters.some(function (c) { return c.key === key; })) return false;
      var info = storyInfo((m || recsByKey())[key] || []), c = { key: key, name: info.name, image: info.image };
      if (at == null || at >= b.chapters.length) b.chapters.push(c); else b.chapters.splice(at, 0, c);
      return true;
    }
    function createBook(name, keys) {
      var m = recsByKey(), b = { id: newBookId(), kind: 'book', t: Date.now(), updated: Date.now(), name: name, desc: '', chapters: [] };
      (keys || []).forEach(function (k) { addChapter(b, k, m); });
      books.push(b);
      return saveBook(b).then(function () { return b; });
    }
    function afterBookChange(key) { refreshChips(key); if (booksMode) renderBooks(); }

    /* 卡片上的“📖 日志本”菜单：勾选要收入哪几本，或新建一本 */
    function closeBookMenu() { if (bmenu) { bmenu.remove(); bmenu = null; } }
    function openBookMenu(btn, key) {
      closeBookMenu();
      bmenu = document.createElement('div'); bmenu.className = 'bmenu';
      bmenu.innerHTML = '<div class="bmenu-h">收入日志本</div>' +
        (books.length ? books.map(function (b) {
          return '<label><input type="checkbox" data-bid="' + esc(b.id) + '"' + (b.chapters.some(function (c) { return c.key === key; }) ? ' checked' : '') + '> 📖 ' + esc(b.name) + '</label>';
        }).join('') : '<div class="bmenu-empty">还没有日志本</div>') +
        '<button data-bm="new">＋ 新建日志本…</button>';
      root.appendChild(bmenu);
      var rc = btn.getBoundingClientRect(), w = bmenu.offsetWidth, hgt = bmenu.offsetHeight;
      bmenu.style.left = Math.max(8, Math.min(rc.right - w, window.innerWidth - w - 8)) + 'px';
      bmenu.style.top = (rc.bottom + 4 + hgt > window.innerHeight - 8 ? Math.max(8, rc.top - hgt - 4) : rc.bottom + 4) + 'px';
      bmenu.addEventListener('change', function (e) {
        var b = books.find(function (x) { return x.id === e.target.getAttribute('data-bid'); }); if (!b) return;
        var on = e.target.checked;
        if (on) addChapter(b, key); else b.chapters = b.chapters.filter(function (c) { return c.key !== key; });
        saveBook(b).then(function () { afterBookChange(key); toast(on ? '已收入《' + b.name + '》' : '已从《' + b.name + '》移出'); });
      });
      bmenu.addEventListener('click', function (e) {
        if (!e.target.closest('[data-bm="new"]')) return;
        var name = prompt('新日志本的名字：', storyInfo(recsByKey()[key] || []).name);
        if (!name || !name.trim()) return;
        createBook(name.trim(), [key]).then(function (b) { closeBookMenu(); afterBookChange(key); toast('已新建日志本《' + b.name + '》并收入这个故事'); });
      });
    }
    shadow.addEventListener('mousedown', function (e) {
      if (bmenu && !bmenu.contains(e.target) && !(e.target.closest && e.target.closest('[data-a="book"]'))) closeBookMenu();
    });

    function setBooksMode(on) {
      booksMode = on; closeBookMenu();
      if (!on) { root.querySelector('.panel').classList.remove('wide'); }
      list.classList.toggle('hidden', on); bookWrap.classList.toggle('hidden', !on);
      bookBtn.classList.toggle('on', on); header.classList.toggle('booksmode', on);
      if (on) (loaded ? Promise.resolve() : load()).then(renderBooks);
    }
    bookBtn.addEventListener('click', function () { setBooksMode(!booksMode); });

    function suggestedLines() {
      return storyLines(all).filter(function (line) {
        return !books.some(function (b) { return line.every(function (k) { return b.chapters.some(function (c) { return c.key === k; }); }); });
      });
    }
    function sideItem(id, cover, name, num) {
      return '<button class="bitem' + (curBook === id ? ' on' : '') + '" data-bk="' + esc(id) + '">' + cover + '<span class="bname">' + esc(name) + '</span><span class="bnum">' + num + '</span></button>';
    }
    function renderBooks() {
      setBookIndex(books);
      bmain.classList.remove('boardmode'); root.querySelector('.panel').classList.remove('wide');
      var m = recsByKey(), lines = suggestedLines(), unfiled = Object.keys(m).filter(function (k) { return !BOOK_INDEX[k]; });
      var valid = curBook === 'sugg' || curBook === 'unfiled' || books.some(function (b) { return b.id === curBook; });
      if (!curBook || !valid) curBook = books.length ? books[0].id : (lines.length ? 'sugg' : 'unfiled');
      bside.innerHTML = '<div class="bside-h">我的日志本</div>' +
        books.map(function (b) {
          var img = (b.chapters[0] || {}).image;
          return sideItem(b.id, img ? '<img class="bcover" src="' + esc(iconUrl(img, true)) + '" alt="">' : '<span class="bcover">📖</span>', b.name, b.chapters.length);
        }).join('') +
        '<button class="bnew" data-bk="new">＋ 新建日志本</button>' +
        '<div class="bside-h">整理</div>' +
        sideItem('sugg', '<span class="bcover">🔗</span>', '自动发现的故事线', lines.length) +
        sideItem('unfiled', '<span class="bcover">🗂</span>', '未归类的故事', unfiled.length);
      if (curBook === 'sugg') renderSuggestions(m, lines);
      else if (curBook === 'unfiled') renderUnfiled(m, unfiled);
      else renderBook(books.find(function (b) { return b.id === curBook; }), m);
      bmain.scrollTop = 0;
      fixClamps(bmain);
    }
    /* ---------- 日志本 · 线索板 ---------- */
    var BW = 200, BH = 156, boardView = {};
    function boardData(b) {
      var d = b.board = b.board || {};
      d.pos = d.pos || {}; d.links = d.links || []; d.notes = d.notes || [];
      if (!d.theme) d.theme = 'cork';
      if (d.labels == null) d.labels = true;
      return d;
    }
    function hashRot(id) { var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return ((h % 7) - 3) * 0.6; }
    function renderBoard(b, host) {
      var d = boardData(b), g = bookGraph(b, all), auto = layoutGraph(g, { w: BW, h: BH, jitter: d.theme === 'cork', gx: 62, cols: Math.max(3, Math.min(7, Math.floor(((host.clientWidth || 900) - 30) / (BW + 62)))) });
      var pos = {}; g.order.forEach(function (n) { pos[n.id] = d.pos[n.id] ? d.pos[n.id].slice() : auto[n.id]; });
      var view = boardView[b.id] = boardView[b.id] || { x: 40, y: 30, z: 1, fit: true }, linkFrom = null, selected = null;
      host.innerHTML =
        '<div class="board theme-' + esc(d.theme) + (d.labels ? ' labels' : '') + '">' +
        '<div class="bd-tools">' +
          '<span class="bd-seg"><button data-bd="theme" data-v="cork" class="' + (d.theme === 'cork' ? 'on' : '') + '">🧵 线索板</button><button data-bd="theme" data-v="flow" class="' + (d.theme === 'flow' ? 'on' : '') + '">▦ 流程图</button></span>' +
          '<label class="bd-chk"><input type="checkbox" data-bd="labels"' + (d.labels ? ' checked' : '') + '> 线上写选项</label>' +
          '<span class="sp"></span>' +
          '<button data-bd="link" title="依次点两张卡片，在它们之间拉一根线（再点一次同样两张卡片可以剪断）">✂ 拉线</button>' +
          '<button data-bd="note" title="在板上加一张便签">＋ 便签</button>' +
          '<button data-bd="relayout" title="清除手动摆放的位置，重新自动排版">自动排版</button>' +
          '<button data-bd="fit" title="让整块板放进窗口">适应窗口</button>' +
          '<button data-bd="zout" title="缩小">－</button><button data-bd="zin" title="放大">＋</button>' +
        '</div>' +
        '<div class="bd-view"><div class="bd-stage"><svg class="bd-svg" xmlns="http://www.w3.org/2000/svg"><defs>' +
          '<marker id="bd-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="bd-arrhead"/></marker></defs><g class="bd-edges"></g></svg>' +
          '<div class="bd-lbls"></div><div class="bd-cards"></div><div class="bd-lbls top"></div></div>' +
          '<div class="bd-hint hidden"></div></div>' +
        '<aside class="bd-drawer hidden"><div class="bd-dh"><span class="bd-dt"></span><button data-bd="close" title="关闭">✕</button></div><div class="bd-db fl-tab"></div></aside>' +
        '</div>';
      var board = host.querySelector('.board'), vw = board.querySelector('.bd-view'), stage = board.querySelector('.bd-stage'), svgG = board.querySelector('.bd-edges'), svg = board.querySelector('.bd-svg'),
          cardsEl = board.querySelector('.bd-cards'), lblEl = board.querySelector('.bd-lbls'), lblTop = board.querySelector('.bd-lbls.top'), drawer = board.querySelector('.bd-drawer'), hint = board.querySelector('.bd-hint');
      if (!g.order.length && !d.notes.length) { vw.innerHTML = '<div class="empty">这本日志还没有故事。先在记录列表或“未归类的故事”里多选几个故事收进来。</div>'; return; }

      function cardHtml(n) {
        var p = pos[n.id], sub = [];
        if (n.of > 1) sub.push('进度 ' + (n.stage + 1) + ' / ' + n.of);
        if (n.visits.length > 1) sub.push('来过 ' + n.visits.length + ' 次');
        sub.push(n.n + ' 条');
        return '<div class="bd-card' + (n.of > 1 ? ' staged' : '') + '" data-n="' + esc(n.id) + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px;--rot:' + hashRot(n.id) + 'deg">' +
          '<span class="bd-pin"></span>' + icon(n.image, 'bd-img', true) +
          '<div class="bd-t">' + esc(n.name) + '</div><div class="bd-sub">' + esc(sub.join(' · ')) + '</div>' +
          (n.teaser ? '<div class="bd-teaser">' + esc(n.teaser) + '</div>' : '') + '</div>';
      }
      function noteHtml(nt) {
        return '<div class="bd-card bd-note" data-note="' + esc(nt.id) + '" style="left:' + nt.x + 'px;top:' + nt.y + 'px;--rot:' + hashRot(nt.id) + 'deg"><span class="bd-pin"></span>' +
          '<button class="bd-x" data-bd="delnote" title="撕掉这张便签">✕</button><textarea placeholder="写下你的推理……">' + esc(nt.text || '') + '</textarea></div>';
      }
      cardsEl.innerHTML = g.order.map(cardHtml).join('') + d.notes.map(noteHtml).join('');
      function nodePos(id) { if (pos[id]) return pos[id]; var nt = d.notes.find(function (x) { return x.id === id; }); return nt ? [nt.x, nt.y] : null; }
      function anchor(id, end) {
        var p = nodePos(id); if (!p) return null;
        if (d.theme === 'cork') return [p[0] + BW / 2, p[1] + 3];
        return end === 'in' ? [p[0] + BW / 2, p[1]] : [p[0] + BW / 2, p[1] + BH];
      }
      function pathFor(a, b, custom) {
        var A = anchor(a, 'out'), B = anchor(b, 'in'); if (!A || !B) return null;
        if (d.theme === 'cork') {
          var mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dist = Math.hypot(B[0] - A[0], B[1] - A[1]);
          return 'M' + A[0] + ',' + A[1] + ' Q' + mx + ',' + (my + 18 + dist * 0.12) + ' ' + B[0] + ',' + B[1];
        }
        if (B[1] > A[1] + 20) { var k = Math.max(40, (B[1] - A[1]) / 2); return 'M' + A[0] + ',' + A[1] + ' C' + A[0] + ',' + (A[1] + k) + ' ' + B[0] + ',' + (B[1] - k) + ' ' + B[0] + ',' + B[1]; }
        // 往回走（再次来到之前的故事）：从卡片侧边绕出去
        var pa = nodePos(a), pb = nodePos(b), ax = pa[0] + BW, ay = pa[1] + BH / 2, bx = pb[0] + BW, by = pb[1] + BH / 2, out = Math.max(ax, bx) + 60 + Math.abs(ay - by) * 0.08;
        return 'M' + ax + ',' + ay + ' C' + out + ',' + ay + ' ' + out + ',' + by + ' ' + (bx + 2) + ',' + by;
      }
      function drawEdges() {
        var h = [], lbl = [], lblHot = [];
        g.edges.forEach(function (e, i) {
          var dd = pathFor(e.a, e.b); if (!dd) return;
          h.push('<path class="bd-e' + (e.later ? ' later' : '') + (selected && (e.a === selected || e.b === selected) ? ' hot' : '') + '" data-e="' + i + '" d="' + dd + '" marker-end="' + (d.theme === 'flow' ? 'url(#bd-arr)' : '') + '"/>');
        });
        d.links.forEach(function (l, i) {
          var dd = pathFor(l.a, l.b, true); if (!dd) return;
          h.push('<path class="bd-e custom" data-l="' + i + '" d="' + dd + '" marker-end="' + (d.theme === 'flow' ? 'url(#bd-arr)' : '') + '"/>');
        });
        svgG.innerHTML = h.join('');
        if (d.labels) {
          svgG.querySelectorAll('path[data-e]').forEach(function (p) {
            var e = g.edges[+p.getAttribute('data-e')]; if (!e.labels.length) return;
            var L = p.getTotalLength(), m = p.getPointAtLength(L / 2), full = e.labels.join(' / ');
            var hot = selected && (e.a === selected || e.b === selected);
            (hot ? lblHot : lbl).push('<span class="bd-lbl' + (hot ? ' hot' : '') + '" style="left:' + m.x + 'px;top:' + m.y + 'px" title="' + esc(full + (e.n > 1 ? '（' + e.n + ' 次）' : '')) + '">' + esc(full.length > 26 ? full.slice(0, 25) + '…' : full) + (e.n > 1 ? ' ×' + e.n : '') + '</span>');
          });
        }
        lblEl.innerHTML = lbl.join(''); lblTop.innerHTML = lblHot.join('');
        // 画布大小
        var maxX = 0, maxY = 0;
        g.order.forEach(function (n) { maxX = Math.max(maxX, pos[n.id][0] + BW); maxY = Math.max(maxY, pos[n.id][1] + BH); });
        d.notes.forEach(function (nt) { maxX = Math.max(maxX, nt.x + BW); maxY = Math.max(maxY, nt.y + BH); });
        svg.setAttribute('width', maxX + 300); svg.setAttribute('height', maxY + 200);
        stage.style.width = (maxX + 300) + 'px'; stage.style.height = (maxY + 200) + 'px';
      }
      function applyView() { stage.style.transform = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.z + ')'; board.style.setProperty('--z', view.z); }
      function fit() {
        var maxX = 0, maxY = 0, minX = 1e9, minY = 1e9;
        g.order.forEach(function (n) { var p = pos[n.id]; minX = Math.min(minX, p[0]); minY = Math.min(minY, p[1]); maxX = Math.max(maxX, p[0] + BW); maxY = Math.max(maxY, p[1] + BH); });
        d.notes.forEach(function (nt) { minX = Math.min(minX, nt.x); minY = Math.min(minY, nt.y); maxX = Math.max(maxX, nt.x + BW); maxY = Math.max(maxY, nt.y + BH); });
        if (minX > maxX) { minX = minY = 0; maxX = maxY = 400; }
        var W = vw.clientWidth || 800, H = vw.clientHeight || 600;
        // 太大时只按宽度适应（再往下滚动看），保证字还认得出
        view.z = Math.max(0.35, Math.min(1, (W - 60) / (maxX - minX + 80), Math.max((H - 60) / (maxY - minY + 80), 0.6)));
        view.x = (W - (maxX - minX) * view.z) / 2 - minX * view.z; if (view.x < 20 - minX * view.z) view.x = 20 - minX * view.z;
        view.y = 24 - minY * view.z; view.fit = false; applyView();
      }
      drawEdges();
      requestAnimationFrame(function () { if (view.fit) fit(); else applyView(); });

      function save() { saveBook(b); }
      function setHint(t) { hint.textContent = t || ''; hint.classList.toggle('hidden', !t); }
      function select(id) {
        selected = id;
        cardsEl.querySelectorAll('.bd-card').forEach(function (c) { c.classList.toggle('sel', c.getAttribute('data-n') === id); });
        drawEdges();
      }
      function openNode(id) {
        var n = g.nodes[id]; if (!n) return;
        select(id);
        var h = [];
        n.visits.forEach(function (v, i) {
          var from = v.prev && v.prev.node ? v.prev.node : null, lastPrev = v.prev ? v.prev.recs[v.prev.recs.length - 1] : null;
          h.push('<div class="bd-visit"><div class="bd-vh"><b>第 ' + (i + 1) + ' 次来到这里</b><time>' + fmtTime(v.t0) + '</time>' +
            (from ? '<span>从「' + esc(from.name) + '」' + (lastPrev && lastPrev.branch ? '选择「' + esc(htmlToText(lastPrev.branch.name || '')) + '」后' : '') + '来到这里</span>' : '') +
            (v.steps.length > 1 ? '<span>这次来访中故事进展了 ' + v.steps.length + ' 段</span>' : '') + '</div>' +
            renderGroup(v.recs.slice().sort(function (x, y) { return x.t - y.t; })) + '</div>');
        });
        drawer.querySelector('.bd-dt').textContent = n.name + (n.of > 1 ? '（进度 ' + (n.stage + 1) + ' / ' + n.of + '）' : '');
        drawer.querySelector('.bd-db').innerHTML = h.join('');
        drawer.classList.remove('hidden'); drawer.querySelector('.bd-db').scrollTop = 0;
        fixClamps(drawer);
      }

      // 拖动卡片 / 平移 / 点击
      var drag = null;
      vw.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (e.target.closest('textarea') || e.target.closest('button')) return;
        var card = e.target.closest('.bd-card');
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, card: card, moved: false };
        if (card) { var nid = card.getAttribute('data-n'), noid = card.getAttribute('data-note'), p0 = nid ? pos[nid] : (function () { var nt = d.notes.find(function (x) { return x.id === noid; }); return [nt.x, nt.y]; })(); drag.nid = nid; drag.noid = noid; drag.p0 = p0.slice(); }
        else { drag.v0 = [view.x, view.y]; }
        try { vw.setPointerCapture(e.pointerId); } catch (e2) {}
      });
      vw.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
        drag.moved = true; e.preventDefault();
        if (drag.card) {
          var nx = Math.round(drag.p0[0] + dx / view.z), ny = Math.round(drag.p0[1] + dy / view.z);
          drag.card.style.left = nx + 'px'; drag.card.style.top = ny + 'px'; drag.card.classList.add('dragging');
          if (drag.nid) pos[drag.nid] = [nx, ny]; else { var nt = d.notes.find(function (x) { return x.id === drag.noid; }); nt.x = nx; nt.y = ny; }
          drawEdges();
        } else { view.x = drag.v0[0] + dx; view.y = drag.v0[1] + dy; applyView(); vw.classList.add('panning'); }
      });
      function endDrag(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dr = drag; drag = null; vw.classList.remove('panning');
        if (dr.card) dr.card.classList.remove('dragging');
        if (dr.moved) { if (dr.nid) d.pos[dr.nid] = pos[dr.nid].slice(); save(); return; }
        if (!dr.card) { if (!linkFrom) { drawer.classList.add('hidden'); select(null); } return; }
        var id = dr.nid || dr.noid;
        if (linkFrom !== null) {
          if (!linkFrom) { linkFrom = id; dr.card.classList.add('linkfrom'); setHint('再点另一张卡片，把线拉过去（Esc 取消）'); return; }
          if (linkFrom !== id) {
            var at = d.links.findIndex(function (l) { return (l.a === linkFrom && l.b === id) || (l.a === id && l.b === linkFrom); });
            if (at >= 0) { d.links.splice(at, 1); toast('已剪断这根线'); } else { d.links.push({ a: linkFrom, b: id }); toast('已拉上一根线'); }
            save(); drawEdges();
          }
          stopLink(); return;
        }
        if (dr.nid) openNode(dr.nid);
      }
      vw.addEventListener('pointerup', endDrag); vw.addEventListener('pointercancel', endDrag);
      vw.addEventListener('wheel', function (e) {
        e.preventDefault();
        if (!e.ctrlKey && !e.metaKey) { view.x -= e.shiftKey ? e.deltaY : e.deltaX; view.y -= e.shiftKey ? 0 : e.deltaY; applyView(); return; }
        var rc = vw.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top;
        var z = Math.max(0.25, Math.min(2, view.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
        view.x = mx - (mx - view.x) * z / view.z; view.y = my - (my - view.y) * z / view.z; view.z = z; applyView();
      }, { passive: false });
      function stopLink() { linkFrom = null; board.classList.remove('linking'); board.querySelector('[data-bd="link"]').classList.remove('on'); cardsEl.querySelectorAll('.linkfrom').forEach(function (c) { c.classList.remove('linkfrom'); }); setHint(''); }
      board.addEventListener('keydown', function (e) { if (e.key === 'Escape' && linkFrom !== null) stopLink(); });
      cardsEl.addEventListener('change', function (e) {
        var c = e.target.closest('.bd-note'); if (!c) return;
        var nt = d.notes.find(function (x) { return x.id === c.getAttribute('data-note'); }); if (nt) { nt.text = e.target.value; save(); }
      });
      board.addEventListener('click', function (e) {
        var bt = e.target.closest('[data-bd]'); if (!bt || bt.tagName === 'INPUT') return;
        var act = bt.getAttribute('data-bd');
        if (act === 'close') { drawer.classList.add('hidden'); select(null); }
        else if (act === 'theme') { d.theme = bt.getAttribute('data-v'); save(); view.fit = true; renderBoard(b, host); }
        else if (act === 'relayout') { if (Object.keys(d.pos).length && !confirm('清除你手动摆放的位置，重新自动排版？（便签和拉的线会保留）')) return; d.pos = {}; save(); view.fit = true; renderBoard(b, host); }
        else if (act === 'fit') fit();
        else if (act === 'zin' || act === 'zout') { var W = vw.clientWidth / 2, H = vw.clientHeight / 2, z = Math.max(0.25, Math.min(2, view.z * (act === 'zin' ? 1.2 : 1 / 1.2))); view.x = W - (W - view.x) * z / view.z; view.y = H - (H - view.y) * z / view.z; view.z = z; applyView(); }
        else if (act === 'link') { if (linkFrom !== null) { stopLink(); return; } linkFrom = ''; bt.classList.add('on'); board.classList.add('linking'); setHint('拉线：先点一张卡片（Esc 取消）'); board.tabIndex = -1; board.focus(); }
        else if (act === 'note') {
          var W2 = vw.clientWidth, H2 = vw.clientHeight, nt = { id: 'note-' + Date.now().toString(36), x: Math.round((W2 / 2 - view.x) / view.z - BW / 2), y: Math.round((H2 / 3 - view.y) / view.z), text: '' };
          d.notes.push(nt); save();
          var tmp = document.createElement('div'); tmp.innerHTML = noteHtml(nt); cardsEl.appendChild(tmp.firstChild); drawEdges();
          var ta = cardsEl.querySelector('[data-note="' + nt.id + '"] textarea'); if (ta) ta.focus();
        }
        else if (act === 'delnote') {
          var c = bt.closest('.bd-note'), id = c.getAttribute('data-note'), ntx = d.notes.find(function (x) { return x.id === id; });
          if (ntx && ntx.text && !confirm('撕掉这张便签？')) return;
          d.notes = d.notes.filter(function (x) { return x.id !== id; }); d.links = d.links.filter(function (l) { return l.a !== id && l.b !== id; });
          c.remove(); save(); drawEdges();
        }
      });
      board.addEventListener('change', function (e) {
        if (e.target.getAttribute('data-bd') === 'labels') { d.labels = e.target.checked; board.classList.toggle('labels', d.labels); save(); drawEdges(); }
      });
    }
    var BOOKVIEW = 'board';
    try { BOOKVIEW = localStorage.getItem('flc-bookview') || 'board'; } catch (e) {}
    /** 夹在本书两次来访之间、2 小时内玩过的其他故事（很可能属于同一条剧情） */
    function betweenSuggest(b) {
      var keys = bookKeys(b), steps = stepsOf(all), out = {}, lastIn = {}, pend = {};
      steps.forEach(function (s) {
        if (keys[s.key]) {
          var li = lastIn[s.char];
          if (li && s.t0 - li.t1 < 2 * 3600 * 1000) (pend[s.char] || []).forEach(function (k) { out[k] = out[k] || { n: 0, after: li.key }; out[k].n++; });
          lastIn[s.char] = s; pend[s.char] = [];
        } else if (lastIn[s.char]) (pend[s.char] = pend[s.char] || []).push(s.key);
      });
      return out;
    }
    /** 按第一次玩到的时间，把新章节插到合适的位置（不打乱你已经排好的顺序） */
    function insertByTime(b, key, m) {
      if (b.chapters.some(function (c) { return c.key === key; })) return false;
      var first = function (k) { return ((m[k] || []).reduce(function (x, r) { return Math.min(x, r.t); }, Infinity)); }, t = first(key), at = b.chapters.length;
      for (var i = b.chapters.length - 1; i >= 0; i--) { if (first(b.chapters[i].key) <= t) { at = i + 1; break; } if (i === 0) at = 0; }
      return addChapter(b, key, m, at);
    }
    function renderBook(b, m) {
      var adj = linkGraph(all), inBook = {}, total = 0, bv = BOOKVIEW;
      b.chapters.forEach(function (c) { inBook[c.key] = 1; total += (m[c.key] || []).length; });
      // 建议：游戏里直接相连的故事 + 夹在本书两段之间玩的故事
      var sugg = {}, why = {};
      b.chapters.forEach(function (c, i) { Object.keys(adj[c.key] || {}).forEach(function (k) { if (!inBook[k] && m[k] && !sugg[k]) { sugg[k] = 1; why[k] = '在游戏里和「' + c.name + '」直接相连'; } }); });
      var bt = betweenSuggest(b);
      Object.keys(bt).forEach(function (k) { if (!inBook[k] && m[k] && !sugg[k]) { sugg[k] = 1; why[k] = '玩本书故事的中途玩的（' + bt[k].n + ' 次）'; } });
      var sk = Object.keys(sugg).sort(function (x, y) { return lastT(m[x]) - lastT(m[y]); });
      var sh = '';
      if (sk.length && b.chapters.length) {
        sh = ('<section class="bsugg' + (bv === 'board' ? ' compact' : '') + '"><div class="fl-jlabel">自动建议</div><h3 class="fl-h3">可能属于这本日志的故事（' + sk.length + '）</h3>' +
          '<div class="btools"><span class="fl-jmeta">会按第一次玩到的时间插到合适的位置。</span><span class="sp"></span><button data-b="addall">全部加入</button>' + (bv === 'board' ? '<button data-b="togsugg">展开 / 收起</button>' : '') + '</div>' +
          '<div class="bsugg-list' + (bv === 'board' ? ' hidden' : '') + '">' +
          sk.map(function (k) {
            var info = storyInfo(m[k]);
            return '<div class="brow">' + icon(info.image, 'fl-qicon', true) + '<div class="brow-t"><b>' + esc(info.name) + '</b><span>' + esc(why[k]) + ' · ' + m[k].length + ' 条记录</span></div>' +
              '<button data-b="addsugg" data-key="' + esc(k) + '">加入</button></div>';
          }).join('') + '</div></section>');
        bmain._sugg = sk;
      }
      var h = ['<div class="fl-tab' + (bv === 'board' ? ' boardtab' : '') + '">'];
      h.push('<div class="bhead"><input class="btitle" value="' + esc(b.name) + '" aria-label="日志本名称" title="点击修改名称">' +
        '<textarea class="bdesc" rows="' + (bv === 'board' ? 1 : 2) + '" placeholder="写点介绍：这本日志记的是哪条故事线……">' + esc(b.desc || '') + '</textarea>' +
        '<div class="btools"><span class="bd-seg bviews">' +
          '<button data-b="bview" data-v="board" class="' + (bv === 'board' ? 'on' : '') + '" title="把故事钉在板上，用线串起来">🧵 线索板</button>' +
          '<button data-b="bview" data-v="flow" class="' + (bv === 'flow' ? 'on' : '') + '" title="按你实际玩的先后顺序阅读，同一个故事来回几次会分开显示">📜 按进程</button>' +
          '<button data-b="bview" data-v="chap" class="' + (bv === 'chap' ? 'on' : '') + '" title="每个故事一章，可调整顺序">📑 按章节</button></span>' +
        '<span class="bstat">' + b.chapters.length + ' 章 · ' + total + ' 条记录</span><span class="sp"></span>' +
        '<button data-b="exp" data-f="html">导出网页</button><button data-b="exp" data-f="md">Markdown</button><button data-b="exp" data-f="txt">TXT</button>' +
        '<button data-b="delbook" class="danger">删除日志本</button></div></div>');
      if (!b.chapters.length) h.push('<div class="empty">这本日志还是空的。<br>在记录列表里点“☑ 多选”，可以一次选很多个故事收进来；也可以看看左边“未归类的故事”。</div>');
      else if (bv === 'board') h.push(sh + '<div class="boardhost"></div>');
      else if (bv === 'flow') {
        var visits = bookVisits(b, all), cnt = {};
        visits.forEach(function (v) { cnt[v.key] = (cnt[v.key] || 0) + 1; });
        visits.forEach(function (v, i) {
          var name = storyInfo(v.recs).name, tags = [];
          if (cnt[v.key] > 1) tags.push('第 ' + v.nth + ' 次来到（共 ' + cnt[v.key] + ' 次）');
          if (v.of > 1) tags.push('进度 ' + (v.stage + 1) + ' / ' + v.of);
          h.push('<section class="chap visit" data-key="' + esc(v.key) + '"><h2 class="day chap-h"><span class="chap-n">' + (i + 1) + '</span><span class="chap-name">' + esc(name) + '</span>' +
            (tags.length ? '<span class="vtag">' + esc(tags.join(' · ')) + '</span>' : '') + '</h2>' +
            (v.skipped ? '<p class="fl-jmeta vskip">（中间还玩了 ' + v.skipped + ' 段不在这本日志里的故事）</p>' : '') +
            renderGroup(v.recs.slice().sort(function (x, y) { return x.t - y.t; })) + '</section>');
        });
      } else {
        h.push('<div class="btools chapbar"><span class="fl-jmeta">章节顺序会用在导出里。</span><span class="sp"></span><button data-b="sortchap" title="按第一次玩到的时间重新排列章节">按时间排序章节</button></div>');
        b.chapters.forEach(function (c, i) {
          var recs = (m[c.key] || []).slice().sort(function (x, y) { return x.t - y.t; }), name = recs.length ? storyInfo(recs).name : c.name;
          h.push('<section class="chap" data-key="' + esc(c.key) + '"><h2 class="day chap-h"><span class="chap-n">第 ' + (i + 1) + ' 章</span><span class="chap-name">' + esc(name) + '</span>' +
            '<span class="chap-tools"><button data-b="up" title="上移"' + (i === 0 ? ' disabled' : '') + '>↑</button><button data-b="down" title="下移"' + (i === b.chapters.length - 1 ? ' disabled' : '') + '>↓</button>' +
            '<button data-b="remove" title="从这本日志移出（记录本身不会被删除）">移出</button></span></h2>' +
            (recs.length ? renderGroup(recs) : '<p class="fl-jmeta">（这一章暂时没有记录。）</p>') + '</section>');
        });
      }
      if (bv !== 'board') h.push(sh);
      h.push('</div>');
      bmain.innerHTML = h.join('');
      bmain.classList.toggle('boardmode', bv === 'board' && b.chapters.length > 0);
      root.querySelector('.panel').classList.toggle('wide', bv === 'board' && booksMode);
      var hostEl = bmain.querySelector('.boardhost');
      if (hostEl) renderBoard(b, hostEl);
    }
    function renderSuggestions(m, lines) {
      var h = ['<div class="fl-tab"><div class="bhead"><div class="btitle static">🔗 自动发现的故事线</div>' +
        '<p class="fl-jmeta">游戏里一个选择直接进入下一个故事时，插件会把它们连起来。下面这些是还没整理进日志本的故事线，可以一键建成日志本，之后再自己调整。</p></div>'];
      if (!lines.length) h.push('<div class="empty">暂时没有发现新的故事线。<br>多玩一些连续的剧情后再来看看。</div>');
      lines.forEach(function (line, i) {
        h.push('<section class="bline"><div class="bline-steps">' + line.map(function (k, j) {
          var info = storyInfo(m[k] || []);
          return (j ? '<span class="arrow">→</span>' : '') + '<span class="bstep">' + icon(info.image, 'fl-qicon', true) + '<span>' + esc(info.name) + '<small>' + (m[k] || []).length + ' 条</small></span></span>';
        }).join('') + '</div><div class="btools"><span class="sp"></span><button data-b="mkline" data-i="' + i + '">建成日志本</button></div></section>');
      });
      h.push('</div>');
      bmain.innerHTML = h.join('');
      bmain._lines = lines;
    }
    function renderUnfiled(m, keys) {
      keys.sort(function (a, b) { return lastT(m[b]) - lastT(m[a]); });
      var h = ['<div class="fl-tab"><div class="bhead"><div class="btitle static">🗂 未归类的故事</div>' +
        '<p class="fl-jmeta">还没有收入任何日志本的故事（最近玩过的在前）。勾选想要的故事（按住 Shift 可以连选一整段），再在下方选择收入哪本日志。</p>' +
        (keys.length ? '<div class="btools"><button data-b="pickall">全选</button><button data-b="pickday">只选最近一天</button><span class="sp"></span></div>' : '') + '</div>'];
      if (!keys.length) h.push('<div class="empty">所有故事都已经归类了。</div>');
      var lastDayU = '';
      keys.forEach(function (k) {
        var info = storyInfo(m[k]), dl = dayLabel({ t: lastT(m[k]) });
        if (dl !== lastDayU) { lastDayU = dl; h.push('<h2 class="day"><span>' + dl + '</span></h2>'); }
        h.push('<div class="brow pickable" data-key="' + esc(k) + '"><label class="pickbox"><input type="checkbox"' + (sel.keys[k] ? ' checked' : '') + '></label>' + icon(info.image, 'fl-qicon', true) + '<div class="brow-t"><b>' + esc(info.name) + '</b><span>' + m[k].length + ' 条记录 · 最近 ' + fmtTime(lastT(m[k])).slice(0, 16) + (info.char ? ' · ' + esc(info.char) : '') + ((m[k][0] || {}).area ? ' · ' + esc(m[k][0].area) : '') + '</span></div>' +
          '<button data-b="view" data-key="' + esc(k) + '">查看</button><button data-a="book" data-key="' + esc(k) + '">📖 日志本</button></div>');
      });
      h.push('</div>');
      bmain.innerHTML = h.join('');
      markSel(bmain);
    }
    function lastT(rs) { return (rs || []).reduce(function (x, r) { return Math.max(x, r.t); }, 0); }
    function fixClamps(el) {
      requestAnimationFrame(function () {
        el.querySelectorAll('.fl-desc.clamp').forEach(function (d) {
          if (d.scrollHeight <= d.clientHeight + 2) { d.classList.remove('clamp'); var b = d.nextElementSibling; if (b && b.getAttribute('data-a') === 'expand') b.remove(); }
        });
      });
    }

    bside.addEventListener('click', function (e) {
      var it = e.target.closest('[data-bk]'); if (!it) return;
      var id = it.getAttribute('data-bk');
      if (id === 'new') {
        var name = prompt('新日志本的名字：', '新的日志本'); if (!name || !name.trim()) return;
        createBook(name.trim(), []).then(function (b) { curBook = b.id; renderBooks(); });
        return;
      }
      curBook = id; renderBooks();
    });
    bmain.addEventListener('change', function (e) {
      var b = books.find(function (x) { return x.id === curBook; }); if (!b) return;
      if (e.target.classList.contains('btitle')) {
        var v = e.target.value.trim(); if (!v) { e.target.value = b.name; return; }
        b.name = v; saveBook(b).then(function () { refreshChips(); renderBooks(); toast('已改名为《' + v + '》'); });
      } else if (e.target.classList.contains('bdesc')) {
        b.desc = e.target.value.trim(); saveBook(b);
      }
    });
    bmain.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-b]'); if (!btn) return;
      var act = btn.getAttribute('data-b'), b = books.find(function (x) { return x.id === curBook; }), m = recsByKey();
      if (act === 'mkline') {
        var line = (bmain._lines || [])[+btn.getAttribute('data-i')]; if (!line) return;
        var name = prompt('新日志本的名字：', storyInfo(m[line[0]] || []).name); if (!name || !name.trim()) return;
        createBook(name.trim(), line).then(function (nb) { curBook = nb.id; refreshChips(); renderBooks(); toast('已建成日志本《' + nb.name + '》，共 ' + nb.chapters.length + ' 章'); });
        return;
      }
      if (act === 'bview') { BOOKVIEW = btn.getAttribute('data-v'); try { localStorage.setItem('flc-bookview', BOOKVIEW); } catch (e2) {} renderBooks(); return; }
      if (act === 'pickall' || act === 'pickday') {
        var rows = Array.prototype.slice.call(bmain.querySelectorAll('.brow.pickable'));
        if (act === 'pickday') { var d0 = null; rows = rows.filter(function (r) { var dh = r.previousElementSibling; while (dh && !dh.classList.contains('day')) dh = dh.previousElementSibling; var t = dh ? dh.textContent : ''; if (d0 == null) d0 = t; return t === d0; }); }
        rows.forEach(function (r) { selSet(r.getAttribute('data-key'), true); }); markSel(bmain); return;
      }
      if (act === 'togsugg') { var sl = bmain.querySelector('.bsugg-list'); if (sl) sl.classList.toggle('hidden'); return; }
      if (act === 'view') {
        var rs = m[btn.getAttribute('data-key')] || []; if (!rs.length) return;
        setBooksMode(false); fStory.value = storyName(rs[0]); sortSel.value = 'asc'; apply();
        return;
      }
      if (!b) return;
      var chap = btn.closest('.chap'), key = chap && chap.getAttribute('data-key');
      var idx = b.chapters.findIndex(function (c) { return c.key === key; });
      if (act === 'up' && idx > 0) { b.chapters.splice(idx - 1, 0, b.chapters.splice(idx, 1)[0]); }
      else if (act === 'down' && idx >= 0 && idx < b.chapters.length - 1) { b.chapters.splice(idx + 1, 0, b.chapters.splice(idx, 1)[0]); }
      else if (act === 'remove') { b.chapters.splice(idx, 1); }
      else if (act === 'addsugg') { key = btn.getAttribute('data-key'); insertByTime(b, key, m); }
      else if (act === 'addall') { var nAdd = 0; (bmain._sugg || []).forEach(function (k) { if (insertByTime(b, k, m)) nAdd++; }); toast('已加入 ' + nAdd + ' 个故事'); key = null; }
      else if (act === 'sortchap') {
        var ft = function (k) { return (m[k] || []).reduce(function (x, r) { return Math.min(x, r.t); }, Infinity); };
        b.chapters.sort(function (x, y) { return ft(x.key) - ft(y.key); }); toast('已按时间排列');
      }
      else if (act === 'delbook') {
        if (!confirm('删除日志本《' + b.name + '》？\n只删除这本日志的目录，里面的故事记录都会保留。')) return;
        books = books.filter(function (x) { return x !== b; });
        store.remove(b.id).then(function () { setBookIndex(books); curBook = null; refreshChips(); renderBooks(); toast('已删除日志本'); });
        return;
      }
      else if (act === 'exp') {
        var f = btn.getAttribute('data-f'), mime = { html: 'text/html', md: 'text/markdown', txt: 'text/plain' }[f];
        download(b.name.replace(/[\\/:*?"<>|]/g, '_') + '-' + stamp() + '.' + f, exportBook(b, m, f, css), mime);
        return;
      } else return;
      var y = bmain.scrollTop;
      saveBook(b).then(function () { refreshChips(key); renderBooks(); bmain.scrollTop = y; });
    });

    /* ---------- 多选：一次把很多故事收进日志本 ---------- */
    var sel = { on: false, keys: {}, order: [], last: null };
    var selbar = document.createElement('div'); selbar.className = 'selbar hidden';
    root.querySelector('.panel').appendChild(selbar);
    function selCount() { return sel.order.length; }
    function selSet(k, on) {
      if (!k) return;
      var has = !!sel.keys[k];
      if (on && !has) { sel.keys[k] = 1; sel.order.push(k); }
      else if (!on && has) { delete sel.keys[k]; sel.order = sel.order.filter(function (x) { return x !== k; }); }
    }
    function itemKey(el) {
      if (el.hasAttribute('data-key')) return el.getAttribute('data-key');
      var r = byId(el.getAttribute('data-id')); return storyKey(r);
    }
    function selItems(scope) { return Array.prototype.slice.call(scope.querySelectorAll('.fl-group[data-key], .fl-tab > article.rec[data-id], .list > article.rec[data-id], .brow.pickable[data-key]')); }
    function markSel(scope) {
      selItems(scope || root).forEach(function (el) { var k = itemKey(el); el.classList.toggle('picked', !!(k && sel.keys[k])); el.classList.toggle('nopick', !k); var cb = el.querySelector(':scope > .pickbox input'); if (cb) cb.checked = !!(k && sel.keys[k]); });
      renderSelbar();
    }
    function renderSelbar() {
      var n = selCount(), show = sel.on || n > 0;
      selbar.classList.toggle('hidden', !show);
      root.classList.toggle('selmode', sel.on);
      var sb = root.querySelector('[data-h="sel"]'); if (sb) sb.classList.toggle('on', sel.on);
      if (!show) return;
      selbar.innerHTML = '<span class="seln">已选 <b>' + n + '</b> 个故事</span>' +
        (sel.on ? '<span class="selhint">点卡片选中，按住 Shift 点另一张可以选中中间的全部</span>' : '') + '<span class="sp"></span>' +
        (booksMode ? '' : '<button data-s2="all" title="选中当前搜索、筛选出的全部故事">全选筛选结果</button>') +
        (n ? '<button data-s2="clear">清除</button>' : '') +
        '<button data-s2="add" class="primary"' + (n ? '' : ' disabled') + '>收入日志本 ▾</button>' +
        '<button data-s2="new"' + (n ? '' : ' disabled') + '>新建日志本…</button>' +
        (sel.on ? '<button data-s2="done">完成</button>' : '');
    }
    function setSelMode(on) { sel.on = on; if (!on) { sel.keys = {}; sel.order = []; sel.last = null; } markSel(); }
    function keysByTime(keys) {
      var m = recsByKey(), ft = function (k) { return (m[k] || []).reduce(function (x, r) { return Math.min(x, r.t); }, Infinity); };
      return keys.slice().sort(function (a, b) { return ft(a) - ft(b); });
    }
    function afterBulk(msg) {
      toast(msg); sel.keys = {}; sel.order = []; sel.last = null;
      refreshChips(); if (booksMode) renderBooks(); markSel();
    }
    selbar.addEventListener('click', function (e) {
      var bt = e.target.closest('[data-s2]'); if (!bt) return;
      var a = bt.getAttribute('data-s2');
      if (a === 'done') { setSelMode(false); return; }
      if (a === 'clear') { sel.keys = {}; sel.order = []; markSel(); return; }
      if (a === 'all') { filtered.forEach(function (r) { selSet(storyKey(r), true); }); markSel(); toast('已选中 ' + selCount() + ' 个故事'); return; }
      if (a === 'new') {
        var ks = keysByTime(sel.order), nm = prompt('新日志本的名字（将收入 ' + ks.length + ' 个故事）：', storyInfo(recsByKey()[ks[0]] || []).name);
        if (!nm || !nm.trim()) return;
        createBook(nm.trim(), ks).then(function (b) { curBook = b.id; afterBulk('已新建日志本《' + b.name + '》，收入 ' + b.chapters.length + ' 个故事'); });
        return;
      }
      if (a === 'add') {
        closeBookMenu();
        bmenu = document.createElement('div'); bmenu.className = 'bmenu';
        bmenu.innerHTML = '<div class="bmenu-h">把 ' + selCount() + ' 个故事收入…</div>' +
          (books.length ? books.map(function (b) { return '<button data-bm2="' + esc(b.id) + '">📖 ' + esc(b.name) + '<small>' + b.chapters.length + ' 章</small></button>'; }).join('') : '<div class="bmenu-empty">还没有日志本，先点“新建日志本”。</div>');
        root.appendChild(bmenu);
        var rc = bt.getBoundingClientRect(), w = bmenu.offsetWidth, hgt = bmenu.offsetHeight;
        bmenu.style.left = Math.max(8, Math.min(rc.left, window.innerWidth - w - 8)) + 'px';
        bmenu.style.top = Math.max(8, rc.top - hgt - 6) + 'px';
        bmenu.addEventListener('click', function (ev) {
          var x = ev.target.closest('[data-bm2]'); if (!x) return;
          var b = books.find(function (y) { return y.id === x.getAttribute('data-bm2'); }); if (!b) return;
          var m = recsByKey(), added = 0;
          keysByTime(sel.order).forEach(function (k) { if (insertByTime(b, k, m)) added++; });
          closeBookMenu();
          saveBook(b).then(function () { afterBulk('已把 ' + added + ' 个故事收入《' + b.name + '》' + (added < selCount() ? '（其余本来就在里面）' : '')); });
        });
      }
    });
    root.querySelector('[data-h="sel"]').addEventListener('click', function () { setSelMode(!sel.on); });
    // 多选模式下：点卡片就是选中 / 取消；Shift 连选
    function onPickClick(e) {
      var inUnfiled = e.target.closest('.brow.pickable');
      if (inUnfiled) { if (e.target.closest('button, a')) return; }
      else if (!sel.on || !list.contains(e.target)) return;
      var el = inUnfiled || e.target.closest('.fl-group[data-key], .fl-tab > article.rec[data-id], .list > article.rec[data-id]');
      if (!el) return;
      if (e.target.closest('button, a, textarea, select')) return;
      e.preventDefault(); e.stopPropagation();
      var items = selItems(el.parentNode.closest('.list, .bmain') || root), k = itemKey(el); if (!k) return;
      var on = !sel.keys[k], i = items.indexOf(el);
      if (e.shiftKey && sel.last != null && items[sel.last]) {
        var a = Math.min(sel.last, i), b = Math.max(sel.last, i);
        for (var j = a; j <= b; j++) selSet(itemKey(items[j]), true);
      } else selSet(k, on);
      sel.last = i;
      markSel();
    }
    list.addEventListener('click', onPickClick, true);
    bmain.addEventListener('click', onPickClick, true);

    /* 导出菜单 */
    root.querySelector('[data-h="export"]').addEventListener('click', function (e) {
      e.stopPropagation(); menu.querySelector('.n').textContent = filtered.length; menu.classList.toggle('hidden');
    });
    shadow.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.drop')) menu.classList.add('hidden'); });
    menu.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-x]'); if (!b) return;
      menu.classList.add('hidden');
      var x = b.getAttribute('data-x'), name = '沦敦故事回顾-' + stamp();
      var recs = filtered.slice().sort(function (a, b2) { return a.t - b2.t; });
      if (x === 'json-all') download(name + '-完整备份.json', exportJSON(all.concat(books).sort(function (a, b2) { return a.t - b2.t; })), 'application/json');
      else if (x === 'json') download(name + '.json', exportJSON(recs), 'application/json');
      else if (x === 'html') download(name + '.html', exportHTML(recs, css), 'text/html');
      else if (x === 'md') download(name + '.md', exportMD(recs), 'text/markdown');
      else if (x === 'txt') download(name + '.txt', exportTXT(recs), 'text/plain');
      if (userscript && x === 'json-all') { try { localStorage.setItem('flc-last-backup', String(Date.now())); } catch (e2) {} }
    });

    /* 导入 */
    root.querySelector('[data-h="import"]').addEventListener('click', function () { fileInput.click(); });
    var jBtn = root.querySelector('[data-h="journal"]');
    if (jBtn) jBtn.addEventListener('click', function () {
      if (!confirm('从游戏读取你所有“保存到日志”的条目，并加入回顾记录？\n（只读取，不会改动游戏里的任何内容；重复导入会自动去重。）')) return;
      jBtn.disabled = true;
      Promise.resolve(cfg.importJournal()).catch(function () {}).then(function () { jBtn.disabled = false; });
    });
    var statusBox = root.querySelector('.status');
    function setStatus(m) { statusBox.textContent = m || ''; statusBox.classList.toggle('hidden', !m); }
    fileInput.addEventListener('change', function () { importFiles(fileInput.files); fileInput.value = ''; });
    function importFiles(files) {
      var arr = Array.prototype.slice.call(files || []);
      if (!arr.length) return;
      Promise.all(arr.map(function (f) { return f.text().then(parseImport); })).then(function (lists) {
        var map = new Map(all.concat(books).map(function (r) { return [r.id, r]; })), added = 0, merged = [];
        lists.forEach(function (l) {
          l.forEach(function (r) {
            var ex = map.get(r.id);
            if (!ex) { map.set(r.id, r); merged.push(r); added++; }
            else if (r.kind === 'book') { if ((r.updated || 0) > (ex.updated || 0)) { map.set(r.id, r); merged.push(r); } }
            else {
              var changed = false;
              if (r.starred && !ex.starred) { ex.starred = true; changed = true; }
              if (r.note && r.note !== ex.note) { ex.note = ex.note ? ex.note + '\n' + r.note : r.note; ex._s = null; changed = true; }
              if (r.pageText && !ex.pageText) { ex.pageText = r.pageText; ex._s = null; changed = true; }
              if (changed) merged.push(ex);
            }
          });
        });
        return store.bulkPut(merged).then(function () { toast('导入完成：新增 ' + added + ' 条' + (merged.length > added ? '，合并 ' + (merged.length - added) + ' 条' : '')); return load(); });
      }).catch(function (e) { toast('导入失败：' + e.message); });
    }
    var dropBound = false;
    function bindDrop() {
      var z = list.querySelector('.dropzone');
      if (z) {
        z.addEventListener('dragover', function (e) { e.preventDefault(); z.classList.add('over'); });
        z.addEventListener('dragleave', function () { z.classList.remove('over'); });
      }
      if (dropBound || userscript) return; dropBound = true;
      document.addEventListener('dragover', function (e) { e.preventDefault(); });
      document.addEventListener('drop', function (e) { e.preventDefault(); importFiles(e.dataTransfer.files); });
    }

    /* 设置 / 说明 */
    root.querySelector('[data-h="settings"]').addEventListener('click', function () {
      if (!settingsBox.classList.contains('hidden')) { settingsBox.classList.add('hidden'); return; }
      renderSettings(); settingsBox.classList.remove('hidden');
    });
    function renderSettings() {
      if (!userscript) {
        settingsBox.innerHTML = '<div class="note">这是离线查看器：它只读取你导入的备份文件，不连网。打开的记录会暂存在本浏览器里，下次打开这个文件仍在。' +
          '星标和笔记的修改，请用“导出 → 完整备份 JSON”另存，再在游戏里“导入”即可同步回去。</div>' +
          '<div class="row"><button class="danger" data-s="clear">清空查看器里的记录</button></div>';
      } else {
        var s = cfg.settings, last = 0;
        try { last = +localStorage.getItem('flc-last-backup') || 0; } catch (e) {}
        settingsBox.innerHTML =
          '<label><input type="checkbox" data-k="recording"' + (s.recording !== false ? ' checked' : '') + '> <b>记录游戏中的选择</b>（关闭后暂停记录，随时可以再打开）</label>' +
          '<label><input type="checkbox" data-k="compactFab"' + (s.compactFab ? ' checked' : '') + '> 右下角按钮只显示图标（更小，适合手机）。按钮可以按住拖到任何位置 <button type="button" data-s="fabreset">按钮放回右下角</button></label>' +
          '<label><input type="checkbox" data-k="pageText"' + (s.pageText ? ' checked' : '') + '> 同时保存翻译后的文字（开着 Chrome 翻译、沉浸式翻译等玩游戏时，逐项保存译文；用顶部的“原文 / 译文 / 对照”切换显示）</label>' +
          '<label><input type="checkbox" data-k="raw"' + (s.raw ? ' checked' : '') + '> 保存服务器原始响应（推荐：保证任何文字都不会丢失）</label>' +
          '<label><input type="checkbox" data-k="debugAll"' + (s.debugAll ? ' checked' : '') + '> 调试：把所有接口响应都单独记一条（会产生大量记录，排查问题时再开）</label>' +
          '<div class="note">存储方式：' + (store.kind === 'idb' ? '浏览器 IndexedDB（本机，容量充足）' : '<b style="color:#f2b0a4">内存（浏览器禁止了本地存储，关闭页面就会丢失，请及时导出！）</b>') +
          '。共 ' + all.length + ' 条。上次完整备份：' + (last ? fmtTime(last) : '从未') + '。<br>' +
          '记录保存在这个浏览器里。清除浏览器的网站数据、换电脑、换浏览器都会让记录不可见，请定期“导出 → 完整备份 JSON”。</div>' +
          '<div class="row"><button class="primary" data-s="backup">立即完整备份</button><button class="danger" data-s="clear">清空所有记录</button></div>';
      }
    }
    settingsBox.addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-k'); if (!k) return;
      cfg.settings[k] = e.target.checked; cfg.saveSettings && cfg.saveSettings();
      if (k === 'recording') syncRecording();
      if (k === 'compactFab') syncFabLook();
    });
    settingsBox.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-s]'); if (!b) return;
      var s = b.getAttribute('data-s');
      if (s === 'fabreset') { e.preventDefault(); resetFabPos(); toast('按钮已放回右下角'); return; }
      if (s === 'backup') menu.querySelector('[data-x="json-all"]').click();
      if (s === 'clear') {
        if (!confirm('确定清空全部 ' + all.length + ' 条记录吗？建议先导出完整备份。')) return;
        store.clear().then(function () { all = []; refreshFilters(); apply(); renderSettings(); toast('已清空'); });
      }
    });

    /* 记录开关 */
    var recBtn = root.querySelector('[data-h="rec"]');
    function syncRecording() {
      if (!userscript) return;
      var on = cfg.settings.recording !== false;
      recBtn.textContent = on ? '● 记录中' : '❚❚ 已暂停';
      recBtn.classList.toggle('paused', !on);
      fabRec.innerHTML = on ? '<span class="dot"></span><span class="lbl">记录中</span>' : '<span class="bars">❚❚</span><span class="lbl">已暂停</span>';
      fabRec.classList.toggle('paused', !on);
      fabRec.setAttribute('aria-pressed', on ? 'true' : 'false');
      fabRec.title = on ? '正在记录 —— 点击暂停（Alt+K）' : '记录已暂停 —— 点击恢复（Alt+K）';
      var cb = settingsBox.querySelector('[data-k="recording"]'); if (cb) cb.checked = on;
    }
    var fabRec = root.querySelector('.fabrec');
    function toggleRecording() {
      cfg.settings.recording = cfg.settings.recording === false; cfg.saveSettings && cfg.saveSettings();
      syncRecording(); toast(cfg.settings.recording ? '已恢复记录' : '已暂停记录：在你重新打开之前，选择不会被记下');
    }
    if (recBtn) recBtn.addEventListener('click', toggleRecording);
    if (fabRec) fabRec.addEventListener('click', toggleRecording);
    syncRecording();

    /* 右下角按钮：可拖动到任意位置（手机上不挡游戏），位置记在本机 */
    var fabBar = root.querySelector('.fabbar');
    function syncFabLook() { if (fabBar) fabBar.classList.toggle('compact', !!cfg.settings.compactFab); }
    function placeFab(pos) {
      if (!fabBar) return;
      if (!pos) { fabBar.style.right = fabBar.style.bottom = ''; return; }
      var w = fabBar.offsetWidth, h = fabBar.offsetHeight;
      var vw = document.documentElement.clientWidth || window.innerWidth, vh = window.innerHeight;
      var r = Math.max(0, Math.min(pos.r, vw - w)), b = Math.max(0, Math.min(pos.b, vh - h));
      fabBar.style.right = r + 'px'; fabBar.style.bottom = b + 'px';
    }
    function savedFabPos() { try { var p = JSON.parse(localStorage.getItem('flc-fab-pos') || 'null'); return p && isFinite(p.r) && isFinite(p.b) ? p : null; } catch (e) { return null; } }
    function resetFabPos() { try { localStorage.removeItem('flc-fab-pos'); } catch (e) {} placeFab(null); }
    if (fabBar) {
      syncFabLook();
      placeFab(savedFabPos());
      window.addEventListener('resize', function () { placeFab(savedFabPos()); });
      var drag = null, justDragged = false;
      fabBar.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        var rc = fabBar.getBoundingClientRect();
        var vw = document.documentElement.clientWidth || window.innerWidth;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, r0: vw - rc.right, b0: window.innerHeight - rc.bottom,
                 moved: false, grip: !!e.target.closest('.fabgrip') };
      });
      window.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved) {
          if (Math.abs(dx) + Math.abs(dy) < (drag.grip ? 2 : 8)) return;
          drag.moved = true; fabBar.classList.add('dragging');
        }
        if (e.cancelable) e.preventDefault();
        placeFab({ r: drag.r0 - dx, b: drag.b0 - dy });
      });
      function endDrag(e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (drag.moved) {
          fabBar.classList.remove('dragging'); justDragged = true; setTimeout(function () { justDragged = false; }, 50);
          var vw = document.documentElement.clientWidth || window.innerWidth, rc = fabBar.getBoundingClientRect();
          try { localStorage.setItem('flc-fab-pos', JSON.stringify({ r: Math.round(vw - rc.right), b: Math.round(window.innerHeight - rc.bottom) })); } catch (e2) {}
        }
        drag = null;
      }
      window.addEventListener('pointerup', endDrag, true);
      window.addEventListener('pointercancel', endDrag, true);
      // 拖动结束时不要顺带触发“暂停记录 / 打开回顾”
      fabBar.addEventListener('click', function (e) { if (justDragged) { e.stopPropagation(); e.preventDefault(); } }, true);
    }

    /* 打开 / 关闭（游戏内） */
    function open() { overlay.classList.remove('hidden'); if (fab) { fab.querySelector('.badge').textContent = ''; sessionNew = 0; } load().then(function () { q.focus(); }); }
    function close() { overlay.classList.add('hidden'); settingsBox.classList.add('hidden'); }
    if (userscript) {
      fab.addEventListener('click', open);
      root.querySelector('[data-h="close"]').addEventListener('click', close);
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
      document.addEventListener('keydown', function (e) {
        if (e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); toggleRecording(); return; }
        if (e.altKey && (e.key === 'j' || e.key === 'J')) { e.preventDefault(); overlay.classList.contains('hidden') ? open() : close(); }
        else if (e.key === 'Escape' && !overlay.classList.contains('hidden')) close();
      }, true);
      // 阻止面板里的按键传给游戏（避免误触游戏快捷键）
      ['keydown', 'keyup', 'keypress'].forEach(function (t) { root.addEventListener(t, function (e) { if (e.key !== 'Escape') e.stopPropagation(); }); });
    }

    (document.body || document.documentElement).appendChild(host);
    if (!userscript) load();

    return {
      host: host,
      notifyNew: function (rec) {
        sessionNew++;
        if (fab) {
          fab.querySelector('.badge').textContent = overlay.classList.contains('hidden') ? '+' + sessionNew : '';
          fab.classList.remove('flash'); void fab.offsetWidth; fab.classList.add('flash');
        }
        if (!overlay.classList.contains('hidden') && loaded) {
          var i = all.findIndex(function (x) { return x.id === rec.id; });
          if (i >= 0) all[i] = rec; else all.push(rec);
          refreshFilters(); apply();
        }
      },
      updated: function (rec) {
        var i = all.findIndex(function (x) { return x.id === rec.id; });
        if (i >= 0) { all[i] = rec; rec._s = null; }
      },
      warn: function (msg) { if (fab) { fab.classList.add('warn'); fab.title = msg; } toast(msg); },
      open: open, close: close,
      toast: toast, setStatus: setStatus, syncRecording: syncRecording,
      reload: function () { if (!overlay.classList.contains('hidden') || !userscript) load(); },
      backup: function () { load().then(function () { menu.querySelector('[data-x="json-all"]').click(); }); }
    };
  }

  return {
    esc: esc, toSafeHtml: toSafeHtml, htmlToText: htmlToText, fmtTime: fmtTime,
    makeStore: makeStore, makeMemoryStore: makeMemoryStore, makeIDBStore: makeIDBStore,
    exportJSON: exportJSON, exportMD: exportMD, exportTXT: exportTXT, exportHTML: exportHTML,
    recToText: recToText, parseImport: parseImport, mountUI: mountUI, _alignTr: alignTr,
    _graph: { stepsOf: stepsOf, visitsOf: visitsOf, bookVisits: bookVisits, bookGraph: bookGraph, layoutGraph: layoutGraph }
  };
})();

/* 沦敦故事回顾 —— 抓取部分：拦截游戏与服务器之间的数据，完整保存 */
(function () {
  'use strict';
  if (window.__FLC_LOADED__) return;
  window.__FLC_LOADED__ = true;

  var API_RE = /fallenlondon\.com\/api\//i;
  var SETTINGS_KEY = 'flc-settings';
  var DEFAULTS = { recording: true, pageText: true, raw: true, debugAll: false };
  var settings = (function () {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULTS); }
  })();
  function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {} }

  var ui = null, storeP = FLC.makeStore('fl-chronicle'), pendingNotify = [];

  /* ---------- 上下文：记住当前正在看的故事和它的所有选项 ---------- */
  var ctx = { current: null, byId: new Map(), character: '', area: '' };
  function rememberStorylet(s) {
    if (!s || typeof s !== 'object' || s.id == null) return;
    ctx.byId.set(String(s.id), s);
    ctx.current = s;
    try { sessionStorage.setItem('flc-current', JSON.stringify(s)); } catch (e) {}
  }
  try { var cur = sessionStorage.getItem('flc-current'); if (cur) rememberStorylet(JSON.parse(cur)); } catch (e) {}

  function scanContext(res) {
    if (!res || typeof res !== 'object') return;
    if (res.character && typeof res.character.name === 'string') ctx.character = res.character.name;
    if (res.currentArea && res.currentArea.name) ctx.area = res.currentArea.name;
    else if (res.area && res.area.name) ctx.area = res.area.name;
    else if (res.setting && res.setting.name) ctx.area = res.setting.name;
    if (res.storylet && typeof res.storylet === 'object') rememberStorylet(res.storylet);
    if (res.phase === 'Available' || (Array.isArray(res.storylets) && !res.storylet)) ctx.current = null;
  }

  /* 把 messages（不论是数组还是嵌套对象）里所有的 message 文本按顺序收集出来 */
  function extractMessages(m) {
    var out = [];
    (function walk(x) {
      if (!x) return;
      if (Array.isArray(x)) { x.forEach(walk); return; }
      if (typeof x === 'object') {
        if (typeof x.message === 'string') out.push({ type: x.type || '', text: x.message, image: x.image || (x.possession && x.possession.image) || (x.quality && x.quality.image) || '' });
        else Object.keys(x).forEach(function (k) { if (x[k] && typeof x[k] === 'object') walk(x[k]); });
      }
    })(m);
    return out;
  }
  function pickText(o, keys) { for (var i = 0; i < keys.length; i++) if (o && typeof o[keys[i]] === 'string') return o[keys[i]]; return ''; }
  function newId() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }

  /* ---------- 记录 ---------- */
  function save(rec) {
    storeP.then(function (store) {
      return store.put(rec).then(function () {
        if (store.kind !== 'idb' && ui) ui.warn('浏览器不允许本地存储，记录只在内存中，请尽快导出备份！');
        if (ui) ui.notifyNew(rec); else pendingNotify.push(rec);
      });
    }).catch(function (e) {
      console.error('[沦敦故事回顾] 保存失败', e, rec);
      try { // 兜底：塞进 localStorage，下次加载时补存
        var q = JSON.parse(localStorage.getItem('flc-rescue') || '[]'); q.push(rec);
        localStorage.setItem('flc-rescue', JSON.stringify(q));
      } catch (e2) {}
      if (ui) ui.warn('保存失败：' + (e && e.message));
    });
  }
  // 补存上次失败的记录
  storeP.then(function (store) {
    try {
      var q = JSON.parse(localStorage.getItem('flc-rescue') || '[]');
      if (q.length) store.bulkPut(q).then(function () { localStorage.removeItem('flc-rescue'); });
    } catch (e) {}
  });

  /* 把一个选项（branch）完整地抄下来：标题、描述、挑战说明、解锁条件 */
  function copyBranch(b) {
    if (!b) return null;
    return {
      id: b.id, name: pickText(b, ['name']), description: pickText(b, ['description']), image: pickText(b, ['image']),
      buttonText: pickText(b, ['buttonText']), actionCost: b.actionCost, isLocked: !!b.isLocked,
      challenges: (Array.isArray(b.challenges) ? b.challenges : []).map(function (c) {
        return { name: pickText(c, ['name']), description: pickText(c, ['description']), image: pickText(c, ['image']),
          category: pickText(c, ['category']), type: pickText(c, ['type']), targetNumber: c.targetNumber };
      }),
      requirements: (Array.isArray(b.qualityRequirements) ? b.qualityRequirements : []).map(function (q) {
        return { name: pickText(q, ['qualityName']), tooltip: pickText(q, ['tooltip']), image: pickText(q, ['image']), status: pickText(q, ['status']) };
      })
    };
  }
  function copyStorylet(st) {
    if (!st) return null;
    return { id: st.id, name: pickText(st, ['name']), description: pickText(st, ['description']), teaser: pickText(st, ['teaser']),
      image: pickText(st, ['image']),
      requirements: (Array.isArray(st.qualityRequirements) ? st.qualityRequirements : []).map(function (q) {
        return { name: pickText(q, ['qualityName']), tooltip: pickText(q, ['tooltip']), image: pickText(q, ['image']), status: pickText(q, ['status']) };
      }),
      branches: (Array.isArray(st.childBranches) ? st.childBranches : []).map(copyBranch) };
  }

  function recordChoice(url, method, reqText, req, res, resText, st) {
    if (res.setting && res.setting.name) ctx.area = res.setting.name;
    var branchId = req && typeof req === 'object' ? (req.branchId != null ? req.branchId : (req.branchid != null ? req.branchid : req.BranchId)) : null;
    var branch = null;
    if (branchId != null) {
      var b = null;
      if (st && Array.isArray(st.childBranches)) b = st.childBranches.find(function (x) { return String(x.id) === String(branchId); });
      if (!b) ctx.byId.forEach(function (s) { if (!b && Array.isArray(s.childBranches)) b = s.childBranches.find(function (x) { return String(x.id) === String(branchId); }); });
      branch = b ? copyBranch(b) : { id: branchId, name: '', description: '', image: '' };
    }
    var outcome = null, end = res.endStorylet, ev = end && (end.event || end);
    if (ev && (ev.description || ev.name)) {
      outcome = { id: ev.id, name: pickText(ev, ['name']), description: pickText(ev, ['description']), image: pickText(ev, ['image']), linked: false,
        linking: !!(end && (end.isLinkingEvent || end.isDirectLinkingEvent)) };
      // 注意：顶层 isSuccess 只表示请求成功；挑战成败要看消息类型
      var roll = (Array.isArray(res.messages) ? res.messages : []).map(function (m) { return m && m.type || ''; }).join(' ');
      if (/DifficultyRollFailure/.test(roll)) outcome.success = false;
      else if (/DifficultyRollSuccess/.test(roll)) outcome.success = true;
    } else if (res.storylet && (res.storylet.description || res.storylet.name)) {
      outcome = { id: res.storylet.id, name: pickText(res.storylet, ['name']), description: pickText(res.storylet, ['description']), image: pickText(res.storylet, ['image']), linked: true };
    }
    var rec = {
      id: newId(), t: Date.now(), v: 1, kind: 'choice',
      char: ctx.character, area: ctx.area,
      storylet: copyStorylet(st),
      branch: branch, outcome: outcome,
      messages: extractMessages(res.messages),
      pageText: '', starred: false, note: '',
      raw: settings.raw ? { url: url, method: method, req: reqText || '', res: resText } : null
    };
    if (st && stTr && stTr.sid === String(st.id)) rec.tr = { storylet: stTr.storylet, branches: stTr.branches };
    trRec = rec; trUntil = Date.now() + 5 * 60 * 1000;
    save(rec);
    return rec;
  }

  function recordRaw(url, method, reqText, resText) {
    save({ id: newId(), t: Date.now(), v: 1, kind: 'raw', char: ctx.character, area: ctx.area,
      raw: { url: url, method: method, req: reqText || '', res: resText }, starred: false, note: '' });
  }

  var ACTION_RE = /\/storylet\/(choosebranch|renamequality|sendinternalsocialact)\b/i;
  /* 一次性清理：删掉以前因后台刷新而产生的重复记录（保留星标、笔记、日志标记等，合并进真正那条） */
  function cleanupDuplicates() {
    try { if (localStorage.getItem('flc-dedupe-v1')) return; } catch (e) { return; }
    storeP.then(function (store) {
      return store.all().then(function (rs) {
        var choices = rs.filter(function (r) { return r.kind === 'choice'; });
        var real = choices.filter(function (r) { return !r.raw || ACTION_RE.test(r.raw.url || ''); });
        var dups = choices.filter(function (r) {
          if (r.raw && r.raw.url) return !ACTION_RE.test(r.raw.url);
          // 没有原始数据的老记录：没有所选选项、且附近有同一结果的正常记录，才算重复
          return !r.branch && real.some(function (x) { return x !== r && x.branch && x.outcome && r.outcome && String(x.outcome.id) === String(r.outcome.id) && Math.abs(x.t - r.t) < 30 * 60 * 1000; });
        });
        if (!dups.length) return 0;
        var changed = [], gone = [];
        dups.forEach(function (d) {
          var best = null;
          real.forEach(function (x) {
            if (x === d || !x.outcome || !d.outcome || String(x.outcome.id) !== String(d.outcome.id)) return;
            if (!best || Math.abs(x.t - d.t) < Math.abs(best.t - d.t)) best = x;
          });
          if (!best) return; // 找不到对应的正常记录就不删，免得丢内容
          gone.push(d);
          var c = false;
          if (d.starred && !best.starred) { best.starred = true; c = true; }
          if (d.note && d.note !== best.note) { best.note = best.note ? best.note + '\n' + d.note : d.note; c = true; }
          if (d.journaled && !best.journaled) { best.journaled = d.journaled; c = true; }
          if (d.journalEntry && !best.journalEntry) { best.journalEntry = d.journalEntry; c = true; }
          if (d.pageText && !best.pageText) { best.pageText = d.pageText; c = true; }
          if (c && changed.indexOf(best) < 0) changed.push(best);
        });
        return store.bulkPut(changed).then(function () {
          return Promise.all(gone.map(function (d) { return store.remove(d.id); }));
        }).then(function () { return gone.length; });
      });
    }).then(function (n) {
      try { localStorage.setItem('flc-dedupe-v1', String(Date.now())); } catch (e) {}
      if (n) { console.info('[沦敦故事回顾] 已清理重复记录 ' + n + ' 条'); var tell = function () { if (ui) { ui.toast('已自动清理之前的重复记录 ' + n + ' 条'); ui.reload(); } else setTimeout(tell, 1000); }; tell(); }
    }).catch(function (e) { console.warn('[沦敦故事回顾] 清理重复失败', e); });
  }
  cleanupDuplicates();

  /* 你在游戏里按“保存到日志”时：把对应的记录标记为“已存入日志” */
  function onJournalShare(req, resText) {
    if (!settings.recording) return;
    if (!req || typeof req !== 'object') return;
    var key = String(req.contentKey == null ? '' : req.contentKey), info = {
      t: Date.now(), message: String(req.message || ''), contentClass: String(req.contentClass || ''), contentKey: key };
    storeP.then(function (store) {
      return store.all().then(function (rs) {
        rs.sort(function (a, b) { return b.t - a.t; });
        var hit = rs.find(function (r) { return r.kind === 'choice' && r.outcome && String(r.outcome.id) === key; }) ||
          rs.find(function (r) { return (r.kind === 'choice' || r.kind === 'storylet') && r.storylet && String(r.storylet.id) === key; });
        if (!hit && ctx.current && String(ctx.current.id) === key) {
          // 在故事页（还没做选择）就存了日志：把这一页的故事和全部选项单独存一条
          hit = { id: newId(), t: Date.now(), v: 1, kind: 'storylet', char: ctx.character, area: ctx.area,
            storylet: copyStorylet(ctx.current), branch: null, outcome: null, messages: [], pageText: '', starred: false, note: '', raw: null };
        }
        if (!hit) return;
        hit.journaled = info; hit._s = null;
        return store.put(hit).then(function () { if (ui) { ui.notifyNew(hit); ui.toast('已把这条记录标记为“已存入游戏日志”'); } });
      });
    }).catch(function (e) { console.warn('[沦敦故事回顾]', e); });
  }

  function handle(url, method, reqBody, resText, cap) {
    if (!API_RE.test(url) || !resText) { if (cap) cap.fail(); return; }
    var res;
    try { res = JSON.parse(resText); } catch (e) { if (cap) cap.fail(); return; }
    if (!res || typeof res !== 'object') { if (cap) cap.fail(); return; }
    var reqText = typeof reqBody === 'string' ? reqBody : '', req = null;
    try { req = reqText ? JSON.parse(reqText) : null; } catch (e) { req = null; }
    var before = ctx.current;
    if (res.phase && /\/storylet/i.test(url)) phase = res.phase;
    // 暂停记录时：不记任何东西，但继续跟踪当前所在的故事，恢复后下一次选择仍能带上完整的故事和选项
    if (!settings.recording) { if (cap) cap.fail(); scanContext(res); return; }
    try {
      if (/\/profile\/share/i.test(url)) onJournalShare(req, resText);
      // 只有真正的行动才产生新记录。游戏会在结果页后台重新拉取 /api/storylet，
      // 那份响应里也带着同一个结果——以前会被当成第二次选择记下来（重复记录的原因）。
      else if (ACTION_RE.test(url) && (res.endStorylet || res.storylet || res.messages)) {
        var rec = recordChoice(url, method, reqText, req, res, resText, before);
        if (cap) cap.attach(rec);
      } else if (settings.debugAll) recordRaw(url, method, reqText, resText);
    } catch (e) {
      console.error('[沦敦故事回顾] 解析失败，改存原始数据', e);
      recordRaw(url, method, reqText, resText);
      if (cap) cap.fail();
    }
    scanContext(res);
  }

  /* ---------- 翻译后的文字：按游戏页面的结构逐项读取 ----------
     以前是“抓结果出现后新增文字最多的一块”，实测常常抓到侧边栏或下一页。
     现在直接读游戏页面里对应的元素：故事标题/开头、每个选项（按选项编号）、结果标题/正文、每条变化，
     与原文一一对应地存进记录的 tr 字段；Chrome 翻译是慢慢替换文字的，所以会持续更新，直到你离开这一页。 */
  var phase = '', stTr = null, trRec = null, trUntil = 0, trSaveTimer = null, trTimer = null;
  function startCapture() { return null; } // 旧的整页抓取已停用
  function txt(el) { return el ? String(el.innerText || el.textContent || '').replace(/ /g, ' ').replace(/[ \t]+\n/g, '\n').trim() : ''; }
  function looksTranslated(s) {
    return /translated-(ltr|rtl)/.test(document.documentElement.className) || /[぀-ヿ㐀-鿿가-힯]/.test(s || '');
  }
  function readRoot() {
    var root = document.querySelector('.media--root'); if (!root) return null;
    return { name: txt(root.querySelector('.storylet-root__heading') || root.querySelector('.media__heading')),
      description: txt(root.querySelector('.storylet-root__description-container')) };
  }
  function readBranches() {
    var out = {}, n = 0;
    document.querySelectorAll('[data-branch-id]').forEach(function (b) {
      var desc = null;
      b.querySelectorAll('.branch__body p, p').forEach(function (p) { if (!desc && !p.closest('.challenge')) desc = p; });
      out[b.getAttribute('data-branch-id')] = { name: txt(b.querySelector('.branch__title')), description: txt(desc),
        challenges: Array.prototype.map.call(b.querySelectorAll('.challenge'), function (c) {
          return { name: txt(c.querySelector('.challenge__heading')), description: txt(c.querySelector('.challenge__description')) };
        }) };
      n++;
    });
    return n ? out : null;
  }
  /** 结果页的每条变化：译文 + 旁边小图标的名字（翻译不会改图片，用它来和服务器原文配对） */
  function readMessages() {
    return Array.prototype.map.call(document.querySelectorAll('.media--quality-updates .quality-update'), function (q) {
      var body = q.querySelector('.quality-update__body') || q, img = q.querySelector('.quality-update__left img');
      var m = img && /\/icons\/([^\/?#]+?)(small)?\.png/i.exec(img.getAttribute('src') || '');
      return { text: txt(body.firstElementChild || body), img: m ? m[1].toLowerCase() : '' };
    });
  }
  /** 按图标把页面上的译文对到服务器原文的每一条；对不上的留空 */
  function alignByImage(apiMsgs, dom) {
    var out = (apiMsgs || []).map(function () { return ''; }), used = [];
    (apiMsgs || []).forEach(function (m, i) {
      var want = String(m.image || '').toLowerCase().replace(/small$/, '');
      if (!want) return;
      for (var j = 0; j < dom.length; j++) if (!used[j] && dom[j].img === want) { out[i] = dom[j].text; used[j] = 1; return; }
    });
    // 图标对不上的：剩下的再按共同的数字、英文词配对（数量一致时才按顺序补齐）
    var ri = [], rt = [];
    out.forEach(function (v, i) { if (!v) ri.push(i); });
    dom.forEach(function (d, j) { if (!used[j]) rt.push(d.text); });
    if (ri.length && rt.length) {
      var al = FLC._alignTr(ri.map(function (i) { return apiMsgs[i].text; }), rt);
      ri.forEach(function (i, k) { out[i] = al[k] || ''; });
    }
    return out;
  }
  function setTr(rec, key, val) {
    rec.tr = rec.tr || {};
    if (JSON.stringify(rec.tr[key]) === JSON.stringify(val)) return;
    rec.tr[key] = val; rec._s = null;
    clearTimeout(trSaveTimer);
    trSaveTimer = setTimeout(function () { storeP.then(function (s) { return s.put(rec); }).then(function () { if (ui) ui.updated(rec); }); }, 800);
  }
  function syncTranslation() {
    trTimer = null;
    if (!settings.recording || settings.pageText === false) return;
    var root = readRoot(); if (!root || !root.name) return;
    if (phase === 'In' && ctx.current) {
      var br = readBranches(); if (!br) return;
      if (!looksTranslated(root.name + root.description + JSON.stringify(br))) return;
      stTr = { sid: String(ctx.current.id), storylet: root, branches: br };
      // 直接接续的故事：上一次选择的“结果”就是这个故事
      if (trRec && trRec.outcome && trRec.outcome.linked && String(trRec.outcome.id) === String(ctx.current.id) && Date.now() < trUntil)
        setTr(trRec, 'outcome', { name: root.name, description: root.description, messages: [] });
    } else if (phase === 'End' && trRec && Date.now() < trUntil) {
      if (document.querySelector('[data-branch-id]')) return; // 还是旧的故事页，结果页还没出来
      var dom = readMessages();
      if (!looksTranslated(root.name + root.description + dom.map(function (d) { return d.text; }).join(''))) return;
      setTr(trRec, 'outcome', { name: root.name, description: root.description, messages: alignByImage(trRec.messages, dom), aligned: true });
    }
  }
  function watchTranslation() {
    if (!window.MutationObserver || !document.body) return;
    new MutationObserver(function (muts) {
      if (ui && muts.every(function (m) { return ui.host.contains(m.target); })) return;
      if (!trTimer) trTimer = setTimeout(syncTranslation, 600);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) watchTranslation(); else document.addEventListener('DOMContentLoaded', watchTranslation);

  /* ---------- 拦截 XHR 与 fetch（只读，不修改游戏的任何请求） ---------- */
  var CHOOSE_RE = /choosebranch/i;
  function abs(u) { try { return new URL(u, location.href).href; } catch (e) { return String(u || ''); } }

  var XP = XMLHttpRequest.prototype, xOpen = XP.open, xSend = XP.send;
  XP.open = function (method, url) {
    this.__flc = { m: String(method || 'GET').toUpperCase(), u: abs(url) };
    return xOpen.apply(this, arguments);
  };
  XP.send = function (body) {
    var info = this.__flc, xhr = this;
    if (info && API_RE.test(info.u)) {
      info.b = typeof body === 'string' ? body : '';
      var cap = CHOOSE_RE.test(info.u) ? startCapture() : null;
      xhr.addEventListener('loadend', function () {
        try {
          if (xhr.status < 200 || xhr.status >= 300) { if (cap) cap.fail(); return; }
          var txt;
          if (xhr.responseType === '' || xhr.responseType === 'text') txt = xhr.responseText;
          else if (xhr.responseType === 'json') txt = JSON.stringify(xhr.response);
          else { if (cap) cap.fail(); return; }
          handle(info.u, info.m, info.b, txt, cap);
        } catch (e) { console.warn('[沦敦故事回顾]', e); }
      });
    }
    return xSend.apply(this, arguments);
  };

  if (typeof window.fetch === 'function') {
    var oFetch = window.fetch;
    window.fetch = function (input, init) {
      var url = '', cap = null;
      try {
        url = abs(typeof input === 'string' ? input : (input && input.url) || String(input));
        if (API_RE.test(url) && CHOOSE_RE.test(url)) cap = startCapture();
      } catch (e) {}
      var p = oFetch.apply(this, arguments);
      try {
        if (API_RE.test(url)) {
          var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
          var bodyP = init && typeof init.body === 'string' ? Promise.resolve(init.body)
            : (input && typeof input.clone === 'function' && !(init && init.body) && method !== 'GET') ? input.clone().text().catch(function () { return ''; })
            : Promise.resolve('');
          p.then(function (r) {
            if (!r || !r.ok) { if (cap) cap.fail(); return; }
            return Promise.all([bodyP, r.clone().text()]).then(function (v) { handle(url, method, v[0], v[1], cap); });
          }).catch(function () { if (cap) cap.fail(); });
        }
      } catch (e) { console.warn('[沦敦故事回顾]', e); }
      return p;
    };
  }

  /* ---------- 导入游戏自带日志（Journal） ----------
     只读：用游戏自己的登录凭证调用 GET /api/journal，逐页读取，转换成本工具的记录。 */
  var API_BASE = 'https://api.fallenlondon.com/api';
  function authToken() {
    var t = '';
    try { t = sessionStorage.getItem('access_token') || localStorage.getItem('access_token') || ''; } catch (e) {}
    return String(t).replace(/"/g, '');
  }
  function apiGet(path) {
    var token = authToken();
    if (!token) return Promise.reject(new Error('没有找到登录状态，请先登录沦敦'));
    return fetch(API_BASE + path, {
      method: 'GET', credentials: 'include',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json, *.*', 'X-Requested-With': 'XMLHttpRequest' }
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) throw new Error('登录已过期，请刷新页面重新登录');
      if (!r.ok) throw new Error('服务器返回 ' + r.status);
      return r.text().then(function (t) { return { text: t, json: JSON.parse(t) }; });
    });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function firstStr(o, keys) { for (var i = 0; i < keys.length; i++) { var v = o && o[keys[i]]; if (typeof v === 'string' && v) return v; } return ''; }
  function shareToRecord(s, charName, order) {
    var dateStr = firstStr(s, ['creationDate', 'createdAt', 'dateCreated', 'date', 'createdDate', 'timestamp', 'created']);
    var t = Date.parse(dateStr);
    return {
      id: 'journal-' + s.id, t: isNaN(t) ? order : t, v: 1, kind: 'journal',
      char: charName || '', area: firstStr(s, ['areaName']),
      storylet: null, branch: null,
      outcome: {
        id: s.id, name: firstStr(s, ['eventName', 'title', 'name']),
        // 游戏日志页面把 playerMessage 当正文显示；若接口另有更完整的描述字段就优先用它
        description: firstStr(s, ['eventDescription', 'description', 'content', 'text', 'body']) || firstStr(s, ['playerMessage']),
        image: firstStr(s, ['image', 'eventImage', 'imageName'])
      },
      journal: {
        playerMessage: firstStr(s, ['playerMessage', 'message']),
        flDate: firstStr(s, ['fallenLondonDateTime']),
        date: dateStr,
        tags: Array.isArray(s.tags) ? s.tags.map(function (x) { return x && (x.name || x.label) || String(x); }) : []
      },
      messages: [], pageText: '', starred: false, note: '',
      raw: { url: API_BASE + '/journal', method: 'GET', req: '', res: JSON.stringify(s) }
    };
  }
  var journalRunning = false;
  function importJournal() {
    if (journalRunning) return Promise.resolve(null);
    journalRunning = true;
    var status = function (m) { if (ui) ui.setStatus(m); };
    var charName = ctx.character, all = [], page = 1, pages = 0, base = Date.now() - 1e9;
    status('正在读取游戏日志…');
    var nameP = charName ? Promise.resolve(charName) : apiGet('/character/myself').then(function (r) {
      var c = r.json && (r.json.character || r.json); return (c && c.name) || '';
    });
    return nameP.then(function (name) {
      charName = name; if (name) ctx.character = name;
      function next() {
        var q = '/journal?page=' + page + (charName ? '&characterName=' + encodeURIComponent(charName) : '');
        return apiGet(q).then(function (r) {
          var d = r.json || {}, shares = Array.isArray(d.shares) ? d.shares : [];
          pages = d.pageCount || pages;
          shares.forEach(function (s) { all.push(shareToRecord(s, charName, base - all.length * 1000)); });
          status('正在读取游戏日志：第 ' + page + (pages ? ' / ' + pages : '') + ' 页，已读到 ' + all.length + ' 条…');
          if (d.hasNext && shares.length && page < 2000) { page++; return sleep(350).then(next); }
        });
      }
      return next();
    }).then(function () {
      return storeP.then(function (store) {
        return store.all().then(function (existing) {
          var have = new Map(existing.map(function (r) { return [r.id, r]; })), fresh = [], updated = 0, linked = 0, drop = [];
          var plain = function (h) { return FLC.htmlToText(h || '').replace(/\s+/g, ' ').trim().toLowerCase(); };
          var full = existing.filter(function (r) { return r.kind === 'choice' || r.kind === 'storylet'; }).sort(function (a, b) { return b.t - a.t; });
          var used = {};
          all = all.filter(function (r) {
            // 先找“已存入日志”且标题一致的完整记录，找不到再按结果标题找最近一条
            var name = plain(r.outcome.name), sid = String(r.outcome.id);
            var match = function (x) {
              if (used[x.id]) return false;
              if (x.journalEntry && String(x.journalEntry.id) !== sid) return false;
              return (x.outcome && plain(x.outcome.name) === name) || (x.kind === 'storylet' && x.storylet && plain(x.storylet.name) === name);
            };
            var hit = full.find(function (x) { return (x.journaled || (x.journalEntry && String(x.journalEntry.id) === sid)) && match(x); }) || full.find(match);
            if (!name || !hit) return true;
            used[hit.id] = 1; linked++;
            hit.journalEntry = { id: r.outcome.id, title: r.outcome.name, playerMessage: r.journal.playerMessage, flDate: r.journal.flDate, area: r.area, tags: r.journal.tags };
            hit._s = null; fresh.push(hit);
            if (have.has(r.id)) drop.push(r.id);
            return false;
          });
          all.forEach(function (r) {
            var ex = have.get(r.id);
            if (!ex) { fresh.push(r); return; }
            // 已导入过：保留你的星标和笔记，只刷新日志内容
            r.starred = ex.starred; r.note = ex.note; fresh.push(r); updated++;
          });
          return store.bulkPut(fresh).then(function () {
            return Promise.all(drop.map(function (id) { return store.remove(id); }));
          }).then(function () {
            var msg = '游戏日志导入完成：' + (linked ? linked + ' 条已和完整记录合并；' : '') + '另有 ' + all.length + ' 条只有日志内容（新增 ' + (all.length - updated) + '，更新 ' + updated + '）';
            status(''); if (ui) { ui.toast(msg); ui.reload(); }
            return { total: all.length + linked, linked: linked, added: all.length - updated, updated: updated };
          });
        });
      });
    }).catch(function (e) {
      status(''); if (ui) ui.toast('导入游戏日志失败：' + e.message);
      throw e;
    }).finally(function () { journalRunning = false; });
  }

  /* ---------- 给浏览器插件弹窗用的小接口 ---------- */
  window.__FLC_API = {
    version: 2,
    open: function () { if (ui) ui.open(); return !!ui; },
    isRecording: function () { return !!settings.recording; },
    setRecording: function (on) { settings.recording = !!on; saveSettings(); if (ui) ui.syncRecording(); return settings.recording; },
    importJournal: function () { if (ui) ui.open(); return importJournal(); },
    backup: function () { if (ui) ui.backup(); return !!ui; },
    stats: function () { return storeP.then(function (s) { return s.all(); }).then(function (rs) { var nb = rs.filter(function (r) { return r.kind === 'book'; }).length; rs = rs.filter(function (r) { return r.kind !== 'book'; }); return { count: rs.length, books: nb, journal: rs.filter(function (r) { return r.kind === 'journal'; }).length, storage: 'ok', character: ctx.character, recording: !!settings.recording }; }); },
    all: function () { return storeP.then(function (s) { return s.all(); }); }
  };

  /* ---------- 挂载界面 ---------- */
  function mount() {
    storeP.then(function (store) {
      ui = FLC.mountUI({ store: store, mode: 'userscript', css: FLC_CSS, settings: settings, saveSettings: saveSettings, importJournal: importJournal });
      pendingNotify.splice(0).forEach(function (r) { ui.notifyNew(r); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();

})();
