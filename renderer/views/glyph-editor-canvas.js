// Canvas-based glyph editor (freehand drawing) — with drawing tablet support
const GlyphEditorCanvasView = {
  canvas: null,
  ctx: null,
  isDrawing: false,
  activePointerId: null,
  tool: 'brush',
  brushSize: 4,
  brushColor: '#000000',
  pressureEnabled: true,
  strokes: [],
  currentStroke: null,
  undoStack: [],
  redoStack: [],
  fontId: null,
  charId: null,
  canvasSize: 512,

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

    container.innerHTML = `
      <div class="flex-between mb-8">
        <div>
          <h2>Drawing: ${char.name} <span class="text-muted text-sm">(${char.romanization})</span></h2>
          <p class="text-muted text-sm">Font: ${font.name} &mdash; Canvas Mode</p>
        </div>
        <div class="flex-row">
          <button class="btn btn-sm" id="glyph-help" title="Help">?</button>
          <button class="btn" id="glyph-back">Back to Font</button>
          <button class="btn btn-primary" id="glyph-save">Save Glyph</button>
        </div>
      </div>

      <div class="glyph-editor-container">
        <div class="glyph-editor-main">
          <div class="glyph-toolbar">
            <button class="glyph-tool-btn active" data-tool="brush">Brush</button>
            <button class="glyph-tool-btn" data-tool="eraser">Eraser</button>
            <div class="toolbar-separator"></div>
            <label class="text-sm text-muted">Size:</label>
            <input type="range" class="brush-size-slider" id="brush-size" min="1" max="30" value="${this.brushSize}">
            <span id="brush-size-label" class="text-sm">${this.brushSize}px</span>
            <div class="toolbar-separator"></div>
            <label class="text-sm text-muted">Color:</label>
            <input type="color" id="brush-color" value="${this.brushColor}" class="color-picker-btn">
            <div class="toolbar-separator"></div>
            <label class="text-sm text-muted">
              <input type="checkbox" id="pressure-toggle" ${this.pressureEnabled ? 'checked' : ''}> Pressure
            </label>
            <div class="toolbar-separator"></div>
            <button class="glyph-tool-btn" id="glyph-undo">Undo</button>
            <button class="glyph-tool-btn" id="glyph-redo">Redo</button>
            <button class="glyph-tool-btn" id="glyph-clear">Clear</button>
          </div>
          <div class="glyph-canvas-wrapper">
            <canvas id="glyph-canvas" width="${this.canvasSize}" height="${this.canvasSize}"
              style="touch-action: none;"></canvas>
          </div>
          <div id="input-device-info" class="text-sm text-muted mt-8"></div>
        </div>

        <div class="glyph-editor-sidebar">
          <h4>Glyph Metrics</h4>
          <div class="form-group">
            <label>Advance Width</label>
            <input type="number" id="glyph-advance" value="${existing?.advance_width || 500}">
          </div>
          <div class="form-group">
            <label>Baseline</label>
            <input type="number" id="glyph-baseline" value="${existing?.baseline || 384}">
          </div>

          <h4 class="mt-16">Guidelines</h4>
          <div class="form-group">
            <label><input type="checkbox" id="show-guidelines" checked> Show Guidelines</label>
          </div>
          <div class="form-group">
            <label><input type="checkbox" id="show-grid"> Show Grid</label>
          </div>

          <h4 class="mt-16">Character Info</h4>
          <p class="text-sm">Name: ${char.name}</p>
          <p class="text-sm">Roman: ${char.romanization}</p>
          <p class="text-sm ipa-display">IPA: ${char.ipa || 'N/A'}</p>
          <p class="text-sm">Type: ${char.char_type}</p>
        </div>
      </div>
    `;

    this.initCanvas(existing);
    this.bindEvents(container, font, char);
  },

  initCanvas(existing) {
    this.canvas = document.getElementById('glyph-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.strokes = [];
    this.undoStack = [];
    this.redoStack = [];
    this.isDrawing = false;
    this.activePointerId = null;

    // Fill white background
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.canvasSize, this.canvasSize);

    // Load existing glyph
    if (existing && existing.canvas_data) {
      if (existing.canvas_data.startsWith('data:image')) {
        const img = new Image();
        img.onload = () => {
          this.ctx.drawImage(img, 0, 0);
          this.drawGuidelines();
        };
        img.src = existing.canvas_data;
      } else {
        try {
          this.strokes = JSON.parse(existing.canvas_data);
          this.redrawStrokes();
        } catch (e) {}
      }
    }

    this.drawGuidelines();
  },

  drawGuidelines() {
    if (!document.getElementById('show-guidelines')?.checked) return;
    const ctx = this.ctx;
    const s = this.canvasSize;
    const baseline = parseInt(document.getElementById('glyph-baseline')?.value || 384);

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;

    // Baseline
    ctx.strokeStyle = 'rgba(233, 69, 96, 0.4)';
    ctx.beginPath();
    ctx.moveTo(0, baseline);
    ctx.lineTo(s, baseline);
    ctx.stroke();

    // Ascender line
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.3)';
    ctx.beginPath();
    ctx.moveTo(0, baseline - 300);
    ctx.lineTo(s, baseline - 300);
    ctx.stroke();

    // Descender line
    ctx.beginPath();
    ctx.moveTo(0, baseline + 128);
    ctx.lineTo(s, baseline + 128);
    ctx.stroke();

    // x-height
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
    ctx.beginPath();
    ctx.moveTo(0, baseline - 200);
    ctx.lineTo(s, baseline - 200);
    ctx.stroke();

    ctx.restore();

    // Grid
    if (document.getElementById('show-grid')?.checked) {
      ctx.save();
      ctx.strokeStyle = 'rgba(128, 128, 128, 0.1)';
      ctx.lineWidth = 0.5;
      ctx.setLineDash([]);
      const gridSize = 32;
      for (let x = gridSize; x < s; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke();
      }
      for (let y = gridSize; y < s; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke();
      }
      ctx.restore();
    }
  },

  redrawStrokes() {
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.canvasSize, this.canvasSize);
    this.drawGuidelines();

    for (const stroke of this.strokes) {
      this.drawStroke(stroke);
    }
  },

  drawStroke(stroke) {
    if (!stroke.points || stroke.points.length < 2) return;
    const ctx = this.ctx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const color = stroke.eraser ? '#ffffff' : (stroke.color || '#000000');
    ctx.strokeStyle = color;

    for (let i = 1; i < stroke.points.length; i++) {
      const prev = stroke.points[i - 1];
      const curr = stroke.points[i];
      // Per-segment pressure-varying width
      const pressure = this.pressureEnabled && curr.pressure != null ? curr.pressure : 1;
      ctx.lineWidth = (stroke.size || 4) * Math.max(0.2, pressure);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }
  },

  getPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      pressure: e.pressure != null ? e.pressure : 0.5
    };
  },

  bindEvents(container, font, char) {
    const canvas = this.canvas;

    // Prevent default touch actions on canvas
    canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    canvas.addEventListener('touchend', (e) => e.preventDefault(), { passive: false });

    // Pointer down — start a stroke
    canvas.addEventListener('pointerdown', (e) => {
      // If already drawing with another pointer, ignore
      if (this.isDrawing && this.activePointerId !== null && this.activePointerId !== e.pointerId) return;

      this.isDrawing = true;
      this.activePointerId = e.pointerId;
      canvas.setPointerCapture(e.pointerId);

      const pos = this.getPos(e);
      this.currentStroke = {
        points: [pos],
        color: this.tool === 'eraser' ? '#ffffff' : this.brushColor,
        size: this.brushSize,
        eraser: this.tool === 'eraser'
      };

      // Show input device info
      const info = document.getElementById('input-device-info');
      if (info) {
        const type = e.pointerType || 'unknown';
        info.textContent = `Input: ${type}${type === 'pen' ? ' (pressure ' + (this.pressureEnabled ? 'on' : 'off') + ')' : ''}`;
      }
    });

    // Pointer move — continue stroke with coalesced events
    canvas.addEventListener('pointermove', (e) => {
      if (!this.isDrawing || this.activePointerId !== e.pointerId) return;

      // Use coalesced events for smoother strokes (tablet support)
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ce of events) {
        const pos = this.getPos(ce);
        this.currentStroke.points.push(pos);

        // Draw current segment incrementally
        const pts = this.currentStroke.points;
        if (pts.length >= 2) {
          const prev = pts[pts.length - 2];
          const curr = pts[pts.length - 1];
          const pressure = this.pressureEnabled && curr.pressure != null ? curr.pressure : 1;
          this.ctx.beginPath();
          this.ctx.strokeStyle = this.currentStroke.color;
          this.ctx.lineWidth = (this.currentStroke.size || 4) * Math.max(0.2, pressure);
          this.ctx.lineCap = 'round';
          this.ctx.lineJoin = 'round';
          this.ctx.moveTo(prev.x, prev.y);
          this.ctx.lineTo(curr.x, curr.y);
          this.ctx.stroke();
        }
      }
    });

    // Pointer up — finish stroke
    const finishStroke = (e) => {
      if (!this.isDrawing || this.activePointerId !== e.pointerId) return;
      this.isDrawing = false;
      this.activePointerId = null;

      if (this.currentStroke && this.currentStroke.points.length > 1) {
        // Deep copy for undo stack
        this.undoStack.push(JSON.parse(JSON.stringify(this.strokes)));
        this.redoStack = [];
        this.strokes.push(this.currentStroke);
      }
      this.currentStroke = null;
    };

    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
    canvas.addEventListener('lostpointercapture', (e) => {
      // Safety: if we lose capture, end the stroke
      if (this.isDrawing && this.activePointerId === e.pointerId) {
        finishStroke(e);
      }
    });

    // Pressure toggle
    document.getElementById('pressure-toggle').onchange = (e) => {
      this.pressureEnabled = e.target.checked;
    };

    // Tools
    document.querySelectorAll('.glyph-tool-btn[data-tool]').forEach(btn => {
      btn.onclick = () => {
        this.tool = btn.dataset.tool;
        document.querySelectorAll('.glyph-tool-btn[data-tool]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    // Brush size
    document.getElementById('brush-size').oninput = (e) => {
      this.brushSize = parseInt(e.target.value);
      document.getElementById('brush-size-label').textContent = `${this.brushSize}px`;
    };

    // Color
    document.getElementById('brush-color').oninput = (e) => {
      this.brushColor = e.target.value;
    };

    // Undo
    document.getElementById('glyph-undo').onclick = () => {
      if (this.undoStack.length === 0) return;
      this.redoStack.push(JSON.parse(JSON.stringify(this.strokes)));
      this.strokes = this.undoStack.pop();
      this.redrawStrokes();
    };

    // Redo
    document.getElementById('glyph-redo').onclick = () => {
      if (this.redoStack.length === 0) return;
      this.undoStack.push(JSON.parse(JSON.stringify(this.strokes)));
      this.strokes = this.redoStack.pop();
      this.redrawStrokes();
    };

    // Clear
    document.getElementById('glyph-clear').onclick = async () => {
      const confirmed = await Modal.confirm('Clear Canvas', 'Clear all strokes?');
      if (!confirmed) return;
      this.undoStack.push(JSON.parse(JSON.stringify(this.strokes)));
      this.strokes = [];
      this.redrawStrokes();
    };

    // Guidelines toggle
    document.getElementById('show-guidelines').onchange = () => this.redrawStrokes();
    document.getElementById('show-grid').onchange = () => this.redrawStrokes();

    // Save
    document.getElementById('glyph-save').onclick = async () => {
      const dataUrl = canvas.toDataURL('image/png');
      await window.api.glyphs.upsert({
        font_id: this.fontId,
        character_id: this.charId,
        canvas_data: dataUrl,
        svg_data: '',
        path_data: '',
        width: this.canvasSize,
        height: this.canvasSize,
        baseline: parseInt(document.getElementById('glyph-baseline').value) || 384,
        advance_width: parseInt(document.getElementById('glyph-advance').value) || 500,
        lsb: 0
      });
      Toast.success('Glyph saved');
    };

    // Back
    document.getElementById('glyph-back').onclick = () => {
      App.navigate('fonts');
    };

    // Help
    document.getElementById('glyph-help').onclick = () => {
      HelpSystem.show('glyph-editor-canvas');
    };

    // Keyboard shortcuts
    document.onkeydown = (e) => {
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        document.getElementById('glyph-undo').click();
      } else if (e.ctrlKey && e.key === 'y') {
        e.preventDefault();
        document.getElementById('glyph-redo').click();
      }
    };
  }
};
