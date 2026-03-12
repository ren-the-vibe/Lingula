// Vector SVG-based glyph editor
const GlyphEditorVectorView = {
  fontId: null,
  charId: null,
  svgEl: null,
  points: [],      // { x, y, type: 'move'|'line'|'curve', cx1, cy1, cx2, cy2 }
  selectedPoint: -1,
  selectedHandle: null,  // 'h1' or 'h2'
  tool: 'pen',    // 'pen', 'select', 'delete'
  isDragging: false,
  undoStack: [],
  redoStack: [],
  viewSize: 512,

  async render(container, params = {}) {
    this.fontId = params.fontId;
    this.charId = params.charId;
    if (!this.fontId || !this.charId) {
      container.innerHTML = '<p class="text-muted">Missing font or character ID.</p>';
      return;
    }

    const font = await window.api.fonts.get(this.fontId);
    const char = await window.api.characters.get(this.charId);
    const existing = await window.api.glyphs.get(this.fontId, this.charId);

    this.points = [];
    if (existing && existing.path_data) {
      try { this.points = JSON.parse(existing.path_data); } catch (e) {}
    } else if (existing && existing.svg_data) {
      this.parseSVGPath(existing.svg_data);
    }

    container.innerHTML = `
      <div class="flex-between mb-8">
        <div>
          <h2>Vector: ${char.name} <span class="text-muted text-sm">(${char.romanization})</span></h2>
          <p class="text-muted text-sm">Font: ${font.name} &mdash; Vector Mode</p>
        </div>
        <div class="flex-row">
          <button class="btn btn-sm" id="vec-help" title="Help">?</button>
          <button class="btn" id="vec-back">Back to Font</button>
          <button class="btn btn-primary" id="vec-save">Save Glyph</button>
        </div>
      </div>

      <div class="glyph-editor-container">
        <div class="glyph-editor-main">
          <div class="glyph-toolbar">
            <button class="glyph-tool-btn active" data-tool="pen">Pen</button>
            <button class="glyph-tool-btn" data-tool="select">Select</button>
            <button class="glyph-tool-btn" data-tool="delete">Delete Point</button>
            <div class="toolbar-separator"></div>
            <button class="glyph-tool-btn" id="vec-close-path">Close Path</button>
            <button class="glyph-tool-btn" id="vec-new-path">New Path</button>
            <div class="toolbar-separator"></div>
            <button class="glyph-tool-btn" id="vec-undo">Undo</button>
            <button class="glyph-tool-btn" id="vec-redo">Redo</button>
            <button class="glyph-tool-btn" id="vec-clear">Clear</button>
          </div>
          <div class="glyph-canvas-wrapper" id="vec-wrapper">
            <svg id="vec-svg" viewBox="0 0 ${this.viewSize} ${this.viewSize}" width="512" height="512"
                 style="background: white; border-radius: 4px;">
              <!-- Guidelines -->
              <g id="vec-guidelines"></g>
              <!-- Path preview -->
              <path id="vec-path-fill" class="vector-path-preview" d=""/>
              <path id="vec-path-outline" class="vector-path-outline" d=""/>
              <!-- Control points layer -->
              <g id="vec-controls"></g>
            </svg>
          </div>
        </div>

        <div class="glyph-editor-sidebar">
          <h4>Glyph Metrics</h4>
          <div class="form-group">
            <label>Advance Width</label>
            <input type="number" id="vec-advance" value="${existing?.advance_width || 500}">
          </div>
          <div class="form-group">
            <label>Baseline</label>
            <input type="number" id="vec-baseline" value="${existing?.baseline || 384}">
          </div>

          <h4 class="mt-16">Guidelines</h4>
          <div class="form-group">
            <label><input type="checkbox" id="vec-show-guides" checked> Show Guidelines</label>
          </div>

          <h4 class="mt-16">Selected Point</h4>
          <div id="vec-point-info" class="text-sm text-muted">No point selected</div>

          <h4 class="mt-16">Path Data</h4>
          <textarea id="vec-path-text" class="text-mono text-sm" style="height: 80px; font-size: 11px;"
            readonly>${this.buildSVGPath()}</textarea>

          <h4 class="mt-16">Character</h4>
          <p class="text-sm">Name: ${char.name}</p>
          <p class="text-sm">Roman: ${char.romanization}</p>
          <p class="text-sm ipa-display">IPA: ${char.ipa || 'N/A'}</p>
        </div>
      </div>
    `;

    this.svgEl = document.getElementById('vec-svg');
    this.drawGuidelines();
    this.updatePath();
    this.bindEvents(container, font, char);
  },

  drawGuidelines() {
    const g = document.getElementById('vec-guidelines');
    if (!g) return;
    if (!document.getElementById('vec-show-guides')?.checked) {
      g.innerHTML = '';
      return;
    }
    const baseline = parseInt(document.getElementById('vec-baseline')?.value || 384);
    g.innerHTML = `
      <line x1="0" y1="${baseline}" x2="${this.viewSize}" y2="${baseline}" stroke="rgba(233,69,96,0.4)" stroke-dasharray="4"/>
      <line x1="0" y1="${baseline - 300}" x2="${this.viewSize}" y2="${baseline - 300}" stroke="rgba(96,165,250,0.3)" stroke-dasharray="4"/>
      <line x1="0" y1="${baseline + 128}" x2="${this.viewSize}" y2="${baseline + 128}" stroke="rgba(96,165,250,0.3)" stroke-dasharray="4"/>
      <line x1="0" y1="${baseline - 200}" x2="${this.viewSize}" y2="${baseline - 200}" stroke="rgba(251,191,36,0.3)" stroke-dasharray="4"/>
    `;
  },

  buildSVGPath() {
    let d = '';
    for (const p of this.points) {
      switch (p.type) {
        case 'M': d += `M${p.x.toFixed(1)},${p.y.toFixed(1)} `; break;
        case 'L': d += `L${p.x.toFixed(1)},${p.y.toFixed(1)} `; break;
        case 'C': d += `C${p.cx1.toFixed(1)},${p.cy1.toFixed(1)} ${p.cx2.toFixed(1)},${p.cy2.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)} `; break;
        case 'Q': d += `Q${p.cx1.toFixed(1)},${p.cy1.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)} `; break;
        case 'Z': d += 'Z '; break;
      }
    }
    return d.trim();
  },

  buildPathCommands() {
    return this.points.map(p => {
      const cmd = { type: p.type, x: p.x, y: p.y };
      if (p.type === 'C') { cmd.x1 = p.cx1; cmd.y1 = p.cy1; cmd.x2 = p.cx2; cmd.y2 = p.cy2; }
      if (p.type === 'Q') { cmd.x1 = p.cx1; cmd.y1 = p.cy1; }
      return cmd;
    });
  },

  updatePath() {
    const d = this.buildSVGPath();
    const fill = document.getElementById('vec-path-fill');
    const outline = document.getElementById('vec-path-outline');
    if (fill) fill.setAttribute('d', d);
    if (outline) outline.setAttribute('d', d);
    const textArea = document.getElementById('vec-path-text');
    if (textArea) textArea.value = d;
    this.drawControlPoints();
  },

  drawControlPoints() {
    const controls = document.getElementById('vec-controls');
    if (!controls) return;
    let html = '';

    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i];
      if (p.type === 'Z') continue;

      const isSelected = i === this.selectedPoint;
      const r = isSelected ? 6 : 4;
      const fill = isSelected ? '#e94560' : '#ffffff';
      const stroke = isSelected ? '#ffffff' : '#e94560';

      html += `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"
        class="vector-control-point" data-idx="${i}" data-handle="main" style="cursor:move"/>`;

      // Draw bezier handles for curve points
      if (isSelected && p.type === 'C') {
        html += `<line x1="${p.cx1}" y1="${p.cy1}" x2="${this.points[i-1]?.x || p.cx1}" y2="${this.points[i-1]?.y || p.cy1}"
          class="vector-handle-line"/>`;
        html += `<line x1="${p.cx2}" y1="${p.cy2}" x2="${p.x}" y2="${p.y}" class="vector-handle-line"/>`;
        html += `<circle cx="${p.cx1}" cy="${p.cy1}" r="4" class="vector-handle-point"
          data-idx="${i}" data-handle="h1"/>`;
        html += `<circle cx="${p.cx2}" cy="${p.cy2}" r="4" class="vector-handle-point"
          data-idx="${i}" data-handle="h2"/>`;
      }
      if (isSelected && p.type === 'Q') {
        html += `<line x1="${p.cx1}" y1="${p.cy1}" x2="${p.x}" y2="${p.y}" class="vector-handle-line"/>`;
        html += `<circle cx="${p.cx1}" cy="${p.cy1}" r="4" class="vector-handle-point"
          data-idx="${i}" data-handle="h1"/>`;
      }
    }

    controls.innerHTML = html;
  },

  getSVGPoint(e) {
    const svg = this.svgEl;
    const rect = svg.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * this.viewSize,
      y: (e.clientY - rect.top) / rect.height * this.viewSize
    };
  },

  pushUndo() {
    this.undoStack.push(JSON.parse(JSON.stringify(this.points)));
    this.redoStack = [];
  },

  parseSVGPath(d) {
    this.points = [];
    const commands = d.match(/[MLCQZmlcqz][^MLCQZmlcqz]*/g) || [];
    for (const cmd of commands) {
      const type = cmd[0].toUpperCase();
      const nums = cmd.slice(1).trim().split(/[\s,]+/).map(Number);
      switch (type) {
        case 'M': this.points.push({ type: 'M', x: nums[0], y: nums[1] }); break;
        case 'L': this.points.push({ type: 'L', x: nums[0], y: nums[1] }); break;
        case 'C': this.points.push({ type: 'C', x: nums[4], y: nums[5], cx1: nums[0], cy1: nums[1], cx2: nums[2], cy2: nums[3] }); break;
        case 'Q': this.points.push({ type: 'Q', x: nums[2], y: nums[3], cx1: nums[0], cy1: nums[1] }); break;
        case 'Z': this.points.push({ type: 'Z', x: 0, y: 0 }); break;
      }
    }
  },

  bindEvents(container, font, char) {
    const svg = this.svgEl;
    let activePointerId = null;

    // Prevent touch defaults on SVG
    svg.style.touchAction = 'none';

    // Tool selection
    document.querySelectorAll('.glyph-tool-btn[data-tool]').forEach(btn => {
      btn.onclick = () => {
        this.tool = btn.dataset.tool;
        document.querySelectorAll('.glyph-tool-btn[data-tool]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    // SVG pointer down — add point or select
    svg.addEventListener('pointerdown', (e) => {
      if (activePointerId !== null && activePointerId !== e.pointerId) return;
      activePointerId = e.pointerId;

      const target = e.target;
      const pos = this.getSVGPoint(e);

      if (target.dataset?.idx !== undefined) {
        const idx = parseInt(target.dataset.idx);
        const handle = target.dataset.handle;

        if (this.tool === 'delete') {
          this.pushUndo();
          this.points.splice(idx, 1);
          this.selectedPoint = -1;
          this.updatePath();
          activePointerId = null;
          return;
        }

        this.selectedPoint = idx;
        this.selectedHandle = handle !== 'main' ? handle : null;
        this.isDragging = true;
        this.updatePath();
        this.updatePointInfo();
        svg.setPointerCapture(e.pointerId);
        return;
      }

      if (this.tool === 'pen') {
        this.pushUndo();
        if (this.points.length === 0) {
          this.points.push({ type: 'M', x: pos.x, y: pos.y });
        } else {
          if (e.shiftKey) {
            const prev = this.points[this.points.length - 1];
            const midX = (prev.x + pos.x) / 2;
            const midY = (prev.y + pos.y) / 2;
            this.points.push({
              type: 'C', x: pos.x, y: pos.y,
              cx1: midX, cy1: prev.y,
              cx2: midX, cy2: pos.y
            });
          } else {
            this.points.push({ type: 'L', x: pos.x, y: pos.y });
          }
        }
        this.selectedPoint = this.points.length - 1;
        this.updatePath();
        this.updatePointInfo();
      } else if (this.tool === 'select') {
        this.selectedPoint = -1;
        this.updatePath();
        this.updatePointInfo();
      }
      activePointerId = null;
    });

    svg.addEventListener('pointermove', (e) => {
      if (!this.isDragging || this.selectedPoint < 0) return;
      const pos = this.getSVGPoint(e);
      const p = this.points[this.selectedPoint];

      if (this.selectedHandle === 'h1') {
        p.cx1 = pos.x; p.cy1 = pos.y;
      } else if (this.selectedHandle === 'h2') {
        p.cx2 = pos.x; p.cy2 = pos.y;
      } else {
        const dx = pos.x - p.x;
        const dy = pos.y - p.y;
        p.x = pos.x;
        p.y = pos.y;
        if (p.cx1 !== undefined) { p.cx1 += dx; p.cy1 += dy; }
        if (p.cx2 !== undefined) { p.cx2 += dx; p.cy2 += dy; }
      }
      this.updatePath();
      this.updatePointInfo();
    });

    const finishDrag = (e) => {
      this.isDragging = false;
      activePointerId = null;
    };
    svg.addEventListener('pointerup', finishDrag);
    svg.addEventListener('pointercancel', finishDrag);
    svg.addEventListener('lostpointercapture', finishDrag);

    // Close path
    document.getElementById('vec-close-path').onclick = () => {
      if (this.points.length > 1) {
        this.pushUndo();
        this.points.push({ type: 'Z', x: 0, y: 0 });
        this.updatePath();
      }
    };

    // New sub-path
    document.getElementById('vec-new-path').onclick = () => {
      // Next click will start a new M command
      this.selectedPoint = -1;
      this.updatePath();
      // Add a dummy — next pen click will be M
      Toast.info('Click to start a new sub-path');
    };

    // Undo/Redo
    document.getElementById('vec-undo').onclick = () => {
      if (this.undoStack.length === 0) return;
      this.redoStack.push(JSON.parse(JSON.stringify(this.points)));
      this.points = this.undoStack.pop();
      this.selectedPoint = -1;
      this.updatePath();
    };
    document.getElementById('vec-redo').onclick = () => {
      if (this.redoStack.length === 0) return;
      this.undoStack.push(JSON.parse(JSON.stringify(this.points)));
      this.points = this.redoStack.pop();
      this.selectedPoint = -1;
      this.updatePath();
    };

    // Clear
    document.getElementById('vec-clear').onclick = async () => {
      const confirmed = await Modal.confirm('Clear', 'Clear all paths?');
      if (!confirmed) return;
      this.pushUndo();
      this.points = [];
      this.selectedPoint = -1;
      this.updatePath();
    };

    // Guidelines
    document.getElementById('vec-show-guides').onchange = () => this.drawGuidelines();

    // Save
    document.getElementById('vec-save').onclick = async () => {
      const svgPath = this.buildSVGPath();
      const pathCmds = JSON.stringify(this.buildPathCommands());
      await window.api.glyphs.upsert({
        font_id: this.fontId,
        character_id: this.charId,
        svg_data: svgPath,
        canvas_data: '',
        path_data: pathCmds,
        width: this.viewSize,
        height: this.viewSize,
        baseline: parseInt(document.getElementById('vec-baseline').value) || 384,
        advance_width: parseInt(document.getElementById('vec-advance').value) || 500,
        lsb: 0
      });
      Toast.success('Glyph saved');
    };

    // Back
    document.getElementById('vec-back').onclick = () => App.navigate('fonts');

    // Help
    document.getElementById('vec-help').onclick = () => {
      HelpSystem.show('glyph-editor-vector');
    };

    // Keyboard shortcuts
    document.onkeydown = (e) => {
      if (e.ctrlKey && e.key === 'z') { e.preventDefault(); document.getElementById('vec-undo').click(); }
      else if (e.ctrlKey && e.key === 'y') { e.preventDefault(); document.getElementById('vec-redo').click(); }
      else if (e.key === 'Delete' && this.selectedPoint >= 0) {
        this.pushUndo();
        this.points.splice(this.selectedPoint, 1);
        this.selectedPoint = -1;
        this.updatePath();
      }
    };
  },

  updatePointInfo() {
    const info = document.getElementById('vec-point-info');
    if (!info) return;
    if (this.selectedPoint < 0) {
      info.textContent = 'No point selected';
      return;
    }
    const p = this.points[this.selectedPoint];
    let text = `Point ${this.selectedPoint}: ${p.type} (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`;
    if (p.type === 'C') text += `\nH1: (${p.cx1.toFixed(1)}, ${p.cy1.toFixed(1)})\nH2: (${p.cx2.toFixed(1)}, ${p.cy2.toFixed(1)})`;
    if (p.type === 'Q') text += `\nH: (${p.cx1.toFixed(1)}, ${p.cy1.toFixed(1)})`;
    info.textContent = text;
  }
};
