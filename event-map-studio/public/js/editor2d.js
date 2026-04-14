// 2D event map editor (Konva).
// Shapes: rect / circle / text. Comments: clickable pins.

(function () {
  const container = document.getElementById('stage-2d');
  let stage, gridLayer, objectLayer, commentLayer, transformer;
  const nodeMap = new Map();      // objId -> Konva node
  const commentNodes = new Map(); // cmtId -> Konva node

  AppState.listen('ready', init);

  function init() {
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;

    stage = new Konva.Stage({
      container: 'stage-2d',
      width: w,
      height: h
    });

    gridLayer = new Konva.Layer({ listening: false });
    objectLayer = new Konva.Layer();
    commentLayer = new Konva.Layer();
    stage.add(gridLayer);
    stage.add(objectLayer);
    stage.add(commentLayer);

    drawGrid(w, h);

    transformer = new Konva.Transformer({
      rotateEnabled: true,
      anchorSize: 8,
      borderStroke: '#f59e0b',
      anchorStroke: '#f59e0b',
      anchorFill: '#111827'
    });
    objectLayer.add(transformer);

    // Initial render from state
    AppState.state.objects2d.forEach(addShape);
    AppState.state.comments
      .filter((c) => c.view === '2d')
      .forEach(addCommentPin);

    stage.on('click tap', handleStageClick);

    // Tool buttons
    document.querySelectorAll('#toolbar-2d button[data-tool]').forEach((b) => {
      b.addEventListener('click', () => {
        // Picking a primitive tool always cancels any armed asset.
        if (window.AssetsUI) window.AssetsUI.disarm();
        AppState.selectedTool = b.getAttribute('data-tool');
        document
          .querySelectorAll('#toolbar-2d button[data-tool]')
          .forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        if (AppState.selectedTool === 'select') {
          container.style.cursor = 'default';
        } else if (AppState.selectedTool === 'comment') {
          container.style.cursor = 'help';
        } else {
          container.style.cursor = 'crosshair';
        }
      });
    });

    document.getElementById('delete-2d').addEventListener('click', () => {
      if (!AppState.selectedObjectId) return;
      AppState.socket.emit('object:delete', {
        view: '2d',
        id: AppState.selectedObjectId
      });
    });

    // Live sync
    AppState.listen('object:add', ({ view, object }) => {
      if (view !== '2d') return;
      if (nodeMap.has(object.id)) return;
      addShape(object);
      // Also reflect into local state
      if (!AppState.state.objects2d.some((o) => o.id === object.id)) {
        AppState.state.objects2d.push(object);
      }
    });
    AppState.listen('object:update', ({ view, object }) => {
      if (view !== '2d') return;
      const node = nodeMap.get(object.id);
      if (!node) return;
      const local = AppState.state.objects2d.find((o) => o.id === object.id);
      if (local) Object.assign(local, object);
      updateShape(node, local || object);
    });
    AppState.listen('object:delete', ({ view, id }) => {
      if (view !== '2d') return;
      const node = nodeMap.get(id);
      if (node) {
        if (AppState.selectedObjectId === id) {
          transformer.nodes([]);
          AppState.selectedObjectId = null;
        }
        node.destroy();
        nodeMap.delete(id);
        objectLayer.draw();
      }
      AppState.state.objects2d = AppState.state.objects2d.filter(
        (o) => o.id !== id
      );
    });
    AppState.listen('comment:add', (c) => {
      if (c.view !== '2d') return;
      if (!commentNodes.has(c.id)) addCommentPin(c);
    });
    AppState.listen('comment:update', (c) => {
      if (!c || c.view !== '2d') return;
      const node = commentNodes.get(c.id);
      if (!node) return;
      const dot = node.findOne('Circle');
      if (dot) dot.fill(c.resolved ? '#4ade80' : c.color || '#f59e0b');
      commentLayer.draw();
    });
    AppState.listen('comment:delete', ({ commentId }) => {
      const node = commentNodes.get(commentId);
      if (node) {
        node.destroy();
        commentNodes.delete(commentId);
        commentLayer.draw();
      }
    });

    new ResizeObserver(resize).observe(container);
    window.addEventListener('resize', resize);
  }

  function drawGrid(w, h) {
    gridLayer.destroyChildren();
    const step = 40;
    for (let x = 0; x <= w; x += step) {
      gridLayer.add(
        new Konva.Line({
          points: [x, 0, x, h],
          stroke: '#1f2937',
          strokeWidth: 1
        })
      );
    }
    for (let y = 0; y <= h; y += step) {
      gridLayer.add(
        new Konva.Line({
          points: [0, y, w, y],
          stroke: '#1f2937',
          strokeWidth: 1
        })
      );
    }
    gridLayer.draw();
  }

  function resize() {
    if (!stage) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w <= 0 || h <= 0) return;
    stage.width(w);
    stage.height(h);
    drawGrid(w, h);
  }

  function handleStageClick(e) {
    // Armed asset takes precedence over the left-toolbar primitive tool.
    if (AppState.armedAsset) {
      const pos = stage.getPointerPosition();
      if (pos) placeArmedAsset(AppState.armedAsset, pos);
      return;
    }

    const tool = AppState.selectedTool;

    if (tool === 'select') {
      if (e.target === stage) {
        transformer.nodes([]);
        AppState.selectedObjectId = null;
        return;
      }
      let target = e.target;
      while (target && !target.getAttr('objId')) target = target.getParent();
      if (target && target.getAttr('objId')) {
        transformer.nodes([target]);
        AppState.selectedObjectId = target.getAttr('objId');
      }
      return;
    }

    const pos = stage.getPointerPosition();
    if (!pos) return;

    if (tool === 'comment') {
      const text = prompt('Yorumunuz:');
      if (!text) return;
      AppState.socket.emit('comment:add', {
        comment: { view: '2d', x: pos.x, y: pos.y, text }
      });
      return;
    }

    const color = document.getElementById('color-2d').value;
    const label = document.getElementById('label-2d').value;
    let object = null;

    if (tool === 'rect') {
      object = {
        type: 'rect',
        x: pos.x - 50,
        y: pos.y - 30,
        w: 100,
        h: 60,
        color,
        label,
        rotation: 0
      };
    } else if (tool === 'circle') {
      object = {
        type: 'circle',
        x: pos.x,
        y: pos.y,
        r: 40,
        color,
        label,
        rotation: 0
      };
    } else if (tool === 'text') {
      const t = prompt('Metin:', label || 'Etiket');
      if (!t) return;
      object = {
        type: 'text',
        x: pos.x,
        y: pos.y,
        text: t,
        color,
        fontSize: 22
      };
    }

    if (object) {
      AppState.socket.emit('object:add', { view: '2d', object });
    }
  }

  function placeArmedAsset(asset, pos) {
    const d2 = asset.d2 || {};
    const base = {
      color: asset.color || '#f59e0b',
      label: asset.name || '',
      rotation: 0
    };
    let object = null;
    if (d2.type === 'rect') {
      object = {
        ...base,
        type: 'rect',
        w: d2.w,
        h: d2.h,
        x: pos.x - d2.w / 2,
        y: pos.y - d2.h / 2
      };
    } else if (d2.type === 'circle') {
      object = {
        ...base,
        type: 'circle',
        r: d2.r,
        x: pos.x,
        y: pos.y
      };
    }
    if (object) {
      AppState.socket.emit('object:add', { view: '2d', object });
    }
  }

  function addShape(o) {
    let node = null;

    if (o.type === 'rect') {
      node = new Konva.Group({
        x: o.x,
        y: o.y,
        draggable: true,
        rotation: o.rotation || 0
      });
      const body = new Konva.Rect({
        width: o.w,
        height: o.h,
        fill: o.color,
        stroke: '#f8fafc',
        strokeWidth: 1,
        opacity: 0.92,
        cornerRadius: 3
      });
      node.add(body);
      if (o.label) {
        node.add(
          new Konva.Text({
            text: o.label,
            x: 6,
            y: 6,
            fontSize: 14,
            fill: '#0b1220',
            fontStyle: 'bold'
          })
        );
      }
    } else if (o.type === 'circle') {
      node = new Konva.Group({
        x: o.x,
        y: o.y,
        draggable: true,
        rotation: o.rotation || 0
      });
      node.add(
        new Konva.Circle({
          radius: o.r,
          fill: o.color,
          stroke: '#f8fafc',
          strokeWidth: 1,
          opacity: 0.92
        })
      );
      if (o.label) {
        node.add(
          new Konva.Text({
            text: o.label,
            x: -o.r + 8,
            y: -7,
            fontSize: 13,
            fill: '#0b1220',
            fontStyle: 'bold'
          })
        );
      }
    } else if (o.type === 'text') {
      node = new Konva.Text({
        x: o.x,
        y: o.y,
        text: o.text,
        fontSize: o.fontSize || 22,
        fill: o.color || '#f59e0b',
        draggable: true,
        fontStyle: 'bold'
      });
    } else {
      return;
    }

    node.setAttr('objId', o.id);

    node.on('dragend', () => emitTransform(o, node));
    node.on('transformend', () => emitTransform(o, node));

    objectLayer.add(node);
    nodeMap.set(o.id, node);
    objectLayer.draw();
  }

  function emitTransform(o, node) {
    const upd = { id: o.id };
    upd.x = node.x();
    upd.y = node.y();
    upd.rotation = node.rotation();

    if (o.type === 'rect' && node.scaleX() !== 1) {
      upd.w = (o.w || 100) * node.scaleX();
      upd.h = (o.h || 60) * node.scaleY();
      node.scaleX(1);
      node.scaleY(1);
      // Also resize children (Rect body)
      const body = node.findOne('Rect');
      if (body) {
        body.width(upd.w);
        body.height(upd.h);
      }
    } else if (o.type === 'circle' && node.scaleX() !== 1) {
      const s = Math.max(node.scaleX(), node.scaleY());
      upd.r = (o.r || 40) * s;
      node.scaleX(1);
      node.scaleY(1);
      const body = node.findOne('Circle');
      if (body) body.radius(upd.r);
    } else if (o.type === 'text' && node.scaleX() !== 1) {
      upd.fontSize = (o.fontSize || 22) * node.scaleX();
      node.scaleX(1);
      node.scaleY(1);
      node.fontSize(upd.fontSize);
    }

    Object.assign(o, upd);
    AppState.socket.emit('object:update', { view: '2d', object: upd });
  }

  function updateShape(node, o) {
    node.x(o.x);
    node.y(o.y);
    if (o.rotation !== undefined) node.rotation(o.rotation);
    if (node.getClassName() === 'Group') {
      const body = node.findOne('Rect') || node.findOne('Circle');
      if (body) {
        if (o.w !== undefined && body.width) body.width(o.w);
        if (o.h !== undefined && body.height) body.height(o.h);
        if (o.r !== undefined && body.radius) body.radius(o.r);
      }
    } else if (node.getClassName() === 'Text') {
      if (o.text !== undefined) node.text(o.text);
      if (o.fontSize !== undefined) node.fontSize(o.fontSize);
    }
    objectLayer.draw();
  }

  function addCommentPin(c) {
    const group = new Konva.Group({ x: c.x, y: c.y });
    group.setAttr('cmtId', c.id);
    const dot = new Konva.Circle({
      radius: 11,
      fill: c.resolved ? '#4ade80' : c.color || '#f59e0b',
      stroke: '#fff',
      strokeWidth: 2,
      shadowColor: '#000',
      shadowBlur: 6,
      shadowOpacity: 0.4
    });
    const inner = new Konva.Circle({
      radius: 4,
      fill: '#fff'
    });
    group.add(dot);
    group.add(inner);
    group.on('click tap', () => {
      if (window.CommentsUI && window.CommentsUI.openComment) {
        window.CommentsUI.openComment(c.id);
      }
    });
    group.on('mouseenter', () => {
      container.style.cursor = 'pointer';
    });
    group.on('mouseleave', () => {
      if (AppState.selectedTool === 'select') container.style.cursor = 'default';
      else container.style.cursor = 'crosshair';
    });
    commentLayer.add(group);
    commentNodes.set(c.id, group);
    commentLayer.draw();
  }

  window.Editor2D = { resize };
})();
