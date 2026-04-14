// Comments sidebar UI + realtime state sync.

window.CommentsUI = (function () {
  const list = document.getElementById('comments-list');
  const emptyHint = document.getElementById('comments-empty');

  AppState.listen('ready', render);

  AppState.listen('comment:add', (c) => {
    if (!AppState.state) return;
    if (!AppState.state.comments.some((x) => x.id === c.id)) {
      AppState.state.comments.push(c);
    }
    render();
  });

  AppState.listen('comment:reply', ({ commentId, reply }) => {
    const c = AppState.state.comments.find((x) => x.id === commentId);
    if (c) {
      c.replies = c.replies || [];
      c.replies.push(reply);
      render();
    }
  });

  AppState.listen('comment:update', (c) => {
    if (!c) return;
    const idx = AppState.state.comments.findIndex((x) => x.id === c.id);
    if (idx !== -1) AppState.state.comments[idx] = c;
    render();
  });

  AppState.listen('comment:delete', ({ commentId }) => {
    AppState.state.comments = AppState.state.comments.filter(
      (x) => x.id !== commentId
    );
    render();
  });

  function render() {
    if (!AppState.state) return;
    const items = AppState.state.comments.slice().sort(
      (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
    );

    if (items.length === 0) {
      if (emptyHint) emptyHint.style.display = 'block';
      list.innerHTML = '';
      return;
    }
    if (emptyHint) emptyHint.style.display = 'none';

    list.innerHTML = '';
    items.forEach((c) => {
      const el = document.createElement('div');
      el.className = 'comment' + (c.resolved ? ' resolved' : '');
      el.dataset.id = c.id;

      const repliesHtml = (c.replies || [])
        .map(
          (r) => `
          <div class="reply">
            <span class="dot" style="background:${r.color || '#9ca3af'}"></span>
            <strong>${escapeHtml(r.author)}:</strong> ${escapeHtml(r.text)}
          </div>
        `
        )
        .join('');

      el.innerHTML = `
        <div class="comment-head">
          <span class="dot" style="background:${c.color || '#f59e0b'}"></span>
          <strong>${escapeHtml(c.author || 'Anon')}</strong>
          <span class="badge">${(c.view || '').toUpperCase()}</span>
          <span class="time">${formatTime(c.createdAt)}</span>
        </div>
        <div class="comment-body">${escapeHtml(c.text)}</div>
        ${repliesHtml ? `<div class="replies">${repliesHtml}</div>` : ''}
        <div class="comment-actions">
          <input type="text" placeholder="Yanıtla...">
          <button class="reply-btn" type="button">Yanıtla</button>
          <button class="resolve-btn" type="button">${c.resolved ? 'Yeniden Aç' : 'Çözüldü'}</button>
          <button class="del-btn" type="button">Sil</button>
        </div>
      `;

      const input = el.querySelector('input');
      const sendReply = () => {
        const text = input.value.trim();
        if (!text) return;
        AppState.socket.emit('comment:reply', { commentId: c.id, text });
        input.value = '';
      };
      el.querySelector('.reply-btn').addEventListener('click', sendReply);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') sendReply();
      });

      el.querySelector('.resolve-btn').addEventListener('click', () => {
        AppState.socket.emit('comment:resolve', {
          commentId: c.id,
          resolved: !c.resolved
        });
      });

      el.querySelector('.del-btn').addEventListener('click', () => {
        if (!confirm('Bu yorumu silmek istediğinize emin misiniz?')) return;
        AppState.socket.emit('comment:delete', { commentId: c.id });
      });

      list.appendChild(el);
    });
  }

  function openComment(id) {
    const el = list.querySelector(`[data-id="${id}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('highlight');
    setTimeout(() => el.classList.remove('highlight'), 1600);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (m) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[m])
    );
  }

  function formatTime(ts) {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  return { openComment };
})();
