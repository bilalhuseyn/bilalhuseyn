// Shared client-side application state + Socket.IO connection.
// All other editor/UI modules read from AppState and listen to its events.

window.AppState = (function () {
  const listeners = Object.create(null);
  return {
    socket: null,
    workspaceId: null,
    token: null,
    user: null,
    state: null,
    view: '2d',
    selectedTool: 'select',
    selectedTool3d: null,
    selectedObjectId: null,
    _ready: false,

    listen(event, fn) {
      (listeners[event] = listeners[event] || []).push(fn);
      // If 'ready' was already emitted, fire immediately on subscription.
      if (event === 'ready' && this._ready) {
        try { fn(); } catch (e) { console.error(e); }
      }
    },
    emit(event, payload) {
      (listeners[event] || []).forEach((fn) => {
        try { fn(payload); } catch (e) { console.error(e); }
      });
    }
  };
})();

(function init() {
  const params = new URLSearchParams(location.search);
  AppState.workspaceId = params.get('id');
  AppState.token = params.get('token');

  if (!AppState.workspaceId || !AppState.token) {
    alert('Workspace ID veya davet kodu eksik.');
    location.href = '/';
    return;
  }

  const storedName = localStorage.getItem('eventmap.user');
  const userName =
    storedName || 'Misafir-' + Math.floor(Math.random() * 10000);
  localStorage.setItem('eventmap.user', userName);

  const nameInput = document.getElementById('user-name');
  if (nameInput) {
    nameInput.value = userName;
    nameInput.addEventListener('change', (e) => {
      const v = e.target.value.trim();
      if (!v) return;
      localStorage.setItem('eventmap.user', v);
      location.reload();
    });
  }

  const colorPool = [
    '#f59e0b', '#22d3ee', '#a78bfa',
    '#f472b6', '#34d399', '#fb7185',
    '#60a5fa', '#facc15'
  ];
  const userColor =
    localStorage.getItem('eventmap.color') ||
    colorPool[Math.floor(Math.random() * colorPool.length)];
  localStorage.setItem('eventmap.color', userColor);

  const socket = io();
  AppState.socket = socket;

  socket.emit(
    'join',
    {
      workspaceId: AppState.workspaceId,
      token: AppState.token,
      name: userName,
      color: userColor
    },
    (res) => {
      if (!res || !res.ok) {
        alert('Workspace açılamadı: ' + (res && res.error ? res.error : 'bilinmeyen hata'));
        location.href = '/';
        return;
      }
      AppState.state = res.state;
      AppState.user = res.you;
      const wsNameEl = document.getElementById('ws-name');
      if (wsNameEl) wsNameEl.textContent = res.state.name;
      AppState._ready = true;
      AppState.emit('ready');
    }
  );

  socket.on('presence', (users) => {
    const el = document.getElementById('presence');
    if (!el) return;
    el.innerHTML = users
      .map(
        (u) =>
          `<span class="chip" style="background:${u.color}">${escapeHtml(u.name)}</span>`
      )
      .join('');
  });

  const forwardEvents = [
    'object:add',
    'object:update',
    'object:delete',
    'comment:add',
    'comment:update',
    'comment:delete',
    'comment:reply',
    'settings:update'
  ];
  forwardEvents.forEach((evt) => {
    socket.on(evt, (payload) => AppState.emit(evt, payload));
  });

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (m) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])
    );
  }
})();

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('invite-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const url =
      location.origin +
      '/workspace.html?id=' +
      encodeURIComponent(AppState.workspaceId) +
      '&token=' +
      encodeURIComponent(AppState.token);
    navigator.clipboard.writeText(url).then(
      () => {
        const old = btn.textContent;
        btn.textContent = 'Kopyalandı!';
        setTimeout(() => (btn.textContent = old), 1500);
      },
      () => {
        prompt('Davet linki:', url);
      }
    );
  });
});
