/* Client archive list enhancements: completed filter, low-lessons-first sort, keyboard help. */
(() => {
  const HIDE_KEY = 'rehab_hide_completed';
  const $ = (selector) => document.querySelector(selector);
  let hideCompleted = localStorage.getItem(HIDE_KEY) === '1';

  const helpModal = document.createElement('div');
  helpModal.id = 'shortcutModal';
  helpModal.className = 'modal';
  helpModal.setAttribute('role', 'dialog');
  helpModal.setAttribute('aria-modal', 'true');
  helpModal.setAttribute('aria-labelledby', 'shortcutTitle');
  helpModal.innerHTML = `
    <div class="dialog shortcut-dialog">
      <div class="dialog-head"><h2 id="shortcutTitle">快捷键</h2><button class="close" type="button" aria-label="关闭">×</button></div>
      <div class="shortcut-list">
        <div><kbd>/</kbd><span>聚焦客户搜索框</span><button type="button" data-action="search">执行</button></div>
        <div><kbd>H</kbd><span>显示 / 隐藏已完成客户</span><button type="button" data-action="completed">执行</button></div>
        <div><kbd>N</kbd><span>新增客户档案</span><button type="button" data-action="new">执行</button></div>
        <div><kbd>?</kbd><span>打开此快捷键面板</span><button type="button" data-action="help">执行</button></div>
        <div><kbd>Esc</kbd><span>关闭面板或客户窗口</span><span></span></div>
      </div>
      <p class="shortcut-note">输入框内打字时，字母快捷键不会触发。</p>
    </div>`;
  document.body.append(helpModal);

  const style = document.createElement('style');
  style.textContent = `
    .toolbar{flex-wrap:wrap}
    .toolbar .search{min-width:min(260px,100%)}
    .shortcut-dialog{max-width:520px}
    .shortcut-list{display:grid;gap:8px}
    .shortcut-list>div{display:grid;grid-template-columns:60px 1fr 58px;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);font-size:13px}
    .shortcut-list kbd{justify-self:start;min-width:34px;text-align:center;background:#f2f6f6;border:1px solid var(--line);border-radius:5px;padding:5px 8px;font:600 12px ui-monospace,monospace;color:var(--teal)}
    .shortcut-list [data-action]{background:var(--teal2);color:var(--teal);border-radius:5px;padding:6px 8px;font-size:12px}
    .shortcut-note{color:var(--muted);font-size:12px;margin:16px 0 0}
    .completed-tag{display:inline-block;margin-left:7px;padding:3px 7px;border-radius:4px;background:#edf1f2;color:#65747c;font-size:11px}
    @media(max-width:800px){.toolbar .search{flex:1 0 100%}.toolbar .ghost,.toolbar select{flex:1 1 auto}.shortcut-list>div{grid-template-columns:48px 1fr 48px;gap:7px}}
  `;
  document.head.append(style);

  function clientId(row) {
    const action = row.querySelector('.act')?.getAttribute('onclick') || '';
    return action.match(/edit\('([^']+)'\)/)?.[1] ?? '';
  }

  function isCompleted(client) {
    const total = Number(client?.totalLessons) || 0;
    const used = Number(client?.usedLessons) || 0;
    return total > 0 && used >= total;
  }

  function updateButton() {
    const button = $('#hideCompletedBtn');
    if (!button) return;
    const count = Array.isArray(data) ? data.filter(isCompleted).length : 0;
    button.textContent = hideCompleted ? `显示已完成（${count}）` : `隐藏已完成（${count}）`;
    button.setAttribute('aria-pressed', String(hideCompleted));
  }

  function enhanceList() {
    const body = $('#tbody');
    if (!body || !Array.isArray(data)) return;
    const clients = new Map(data.map((client) => [String(client.id), client]));
    const rows = [...body.querySelectorAll('tr')].map((row) => {
      const client = clients.get(String(clientId(row)));
      const remaining = Math.max(0, (Number(client?.totalLessons) || 0) - (Number(client?.usedLessons) || 0));
      return { row, client, remaining, completed: isCompleted(client) };
    });

    rows.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (!a.completed && a.remaining !== b.remaining) return a.remaining - b.remaining;
      return String(a.client?.name || '').localeCompare(String(b.client?.name || ''), 'zh-CN');
    });

    for (const item of rows) {
      const courseCell = item.row.children[3];
      item.row.classList.toggle('completed-client', item.completed);
      item.row.hidden = hideCompleted && item.completed;
      if (courseCell && item.completed && !courseCell.querySelector('.completed-tag')) {
        courseCell.insertAdjacentHTML('beforeend', '<span class="completed-tag">已完成</span>');
      } else if (courseCell && !item.completed) {
        courseCell.querySelector('.completed-tag')?.remove();
      }
      body.append(item.row);
    }

    const visible = rows.some((item) => !item.row.hidden);
    const empty = $('#empty');
    if (empty && rows.length && !visible && hideCompleted) {
      empty.textContent = '当前筛选结果均已完成，点击“显示已完成”可查看。';
      empty.style.display = 'block';
    } else if (empty && rows.length) {
      empty.textContent = '暂无客户记录，点击右上角新增第一位客户';
      empty.style.display = visible ? 'none' : 'block';
    }
    updateButton();
  }

  const originalRender = window.render;
  if (typeof originalRender === 'function') {
    window.render = function (...args) {
      const result = originalRender.apply(this, args);
      enhanceList();
      return result;
    };
    ['search', 'gender', 'status'].forEach((id) => {
      const control = $('#' + id);
      if (control) control.oninput = window.render;
    });
    const clear = $('#clear');
    if (clear) clear.onclick = () => {
      $('#search').value = '';
      $('#gender').value = '';
      $('#status').value = '';
      window.render();
    };
  }

  function toggleCompleted() {
    hideCompleted = !hideCompleted;
    localStorage.setItem(HIDE_KEY, hideCompleted ? '1' : '0');
    enhanceList();
  }

  function openHelp() {
    helpModal.classList.add('open');
    helpModal.querySelector('.close')?.focus();
  }

  function closeWindows() {
    helpModal.classList.remove('open');
    $('#modal')?.classList.remove('open');
  }

  $('#hideCompletedBtn')?.addEventListener('click', toggleCompleted);
  $('#shortcutHelpBtn')?.addEventListener('click', openHelp);
  helpModal.querySelector('.close')?.addEventListener('click', () => helpModal.classList.remove('open'));
  helpModal.addEventListener('click', (event) => {
    if (event.target === helpModal) helpModal.classList.remove('open');
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'search') $('#search')?.focus();
    if (action === 'completed') toggleCompleted();
    if (action === 'new') $('#addBtn')?.click();
    if (action === 'help') openHelp();
    if (action && action !== 'help') helpModal.classList.remove('open');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeWindows();
      return;
    }
    const target = event.target;
    const typing = target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    if (typing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '/') {
      event.preventDefault();
      $('#search')?.focus();
    } else if (event.key === '?') {
      event.preventDefault();
      openHelp();
    } else if (event.key.toLowerCase() === 'h') {
      event.preventDefault();
      toggleCompleted();
    } else if (event.key.toLowerCase() === 'n') {
      event.preventDefault();
      $('#addBtn')?.click();
    }
  });

  updateButton();
  enhanceList();
})();
