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
