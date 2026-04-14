// Asset panel UI: renders catalog cards and manages "armed" placement mode.
// An armed asset overrides the left-toolbar tool; the next click on the 2D
// or 3D canvas places it. Stays armed until disarmed so you can drop multiple.

(function () {
  const pane = document.getElementById('assets-pane');
  if (!pane || !window.ASSET_CATEGORIES) return;

  render();

  function render() {
    const catsHtml = ASSET_CATEGORIES.map(
      (cat) => `
        <section class="asset-cat">
          <h4>${escapeHtml(cat.name)}</h4>
          <div class="asset-grid">
            ${cat.assets.map(renderCard).join('')}
          </div>
        </section>
      `
    ).join('');

    pane.innerHTML = `
      <div class="asset-header">
        <p class="hint">Bir asset'e tıkla, ardından 2D veya 3D haritaya tıklayarak yerleştir. Yerleştirdiğin bir asset'i kaldırmak için "Seç" aracına geç, tıklayıp sol alttaki "Seçileni Sil"e bas.</p>
        <button id="disarm-btn" type="button" class="disarm-btn">Asset modunu kapat (Esc)</button>
      </div>
      ${catsHtml}
    `;

    pane.querySelectorAll('.asset-card').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.id;
        const asset = window.findAssetById(id);
        if (asset) arm(asset);
      });
    });

    const disarmBtn = pane.querySelector('#disarm-btn');
    if (disarmBtn) disarmBtn.addEventListener('click', disarm);
  }

  function renderCard(a) {
    const shape =
      a.d2.type === 'circle'
        ? '<span class="shape circle"></span>'
        : '<span class="shape rect"></span>';
    return `
      <button type="button" class="asset-card" data-id="${a.id}" title="${escapeHtml(a.name)}">
        <span class="asset-preview" style="--c:${a.color}">${shape}</span>
        <span class="asset-name">${escapeHtml(a.name)}</span>
      </button>
    `;
  }

  function arm(asset) {
    AppState.armedAsset = asset;
    // Reset left toolbar to "select" visually so the previous primitive tool
    // doesn't also fire on click.
    AppState.selectedTool = 'select';
    document.querySelectorAll('#toolbar-2d button[data-tool]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tool') === 'select');
    });
    document
      .querySelectorAll('#toolbar-3d button[data-tool3d]')
      .forEach((b) => b.classList.remove('active'));

    pane.querySelectorAll('.asset-card').forEach((c) =>
      c.classList.toggle('armed', c.dataset.id === asset.id)
    );
    document.body.classList.add('asset-armed');

    // Auto-switch the right panel to Assets if user armed from the hotkey
    // path (no-op if already on assets).
    switchRightTab('assets');
  }

  function disarm() {
    AppState.armedAsset = null;
    pane.querySelectorAll('.asset-card').forEach((c) =>
      c.classList.remove('armed')
    );
    document.body.classList.remove('asset-armed');
  }

  function switchRightTab(target) {
    document.querySelectorAll('.right-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.panel === target);
    });
    document.querySelectorAll('.panel-pane').forEach((p) => {
      p.classList.toggle('active', p.id === target + '-pane');
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') disarm();
  });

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

  window.AssetsUI = { arm, disarm };
})();
