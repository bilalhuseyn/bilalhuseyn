// Tab switching between 2D and 3D editors.

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');

    const view = tab.dataset.view;
    AppState.view = view;

    document.getElementById('stage-2d').classList.toggle('active', view === '2d');
    document.getElementById('stage-3d').classList.toggle('active', view === '3d');
    document.getElementById('toolbar-2d').classList.toggle('hidden', view !== '2d');
    document.getElementById('toolbar-3d').classList.toggle('hidden', view !== '3d');

    // Resize editors so canvases adapt to visibility change.
    setTimeout(() => {
      if (window.Editor2D && window.Editor2D.resize) window.Editor2D.resize();
      if (window.Editor3D && window.Editor3D.onResize) window.Editor3D.onResize();
    }, 30);
  });
});
