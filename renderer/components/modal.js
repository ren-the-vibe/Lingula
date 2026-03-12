// Modal component
const Modal = {
  show(title, contentHtml, options = {}) {
    const overlay = document.getElementById('modal-overlay');
    const container = document.getElementById('modal-container');

    let footerHtml = '';
    if (options.buttons) {
      footerHtml = `<div class="modal-footer">
        ${options.buttons.map(b =>
          `<button class="btn ${b.class || ''}" data-action="${b.action}">${b.label}</button>`
        ).join('')}
      </div>`;
    }

    container.innerHTML = `
      <div class="modal-header">
        <h3>${title}</h3>
        <button class="btn btn-icon modal-close">&times;</button>
      </div>
      <div class="modal-body">${contentHtml}</div>
      ${footerHtml}
    `;

    overlay.classList.remove('hidden');

    // Close handlers
    container.querySelector('.modal-close').onclick = () => Modal.hide();
    overlay.onclick = (e) => {
      if (e.target === overlay) Modal.hide();
    };

    // Button handlers
    if (options.buttons) {
      for (const btn of options.buttons) {
        const el = container.querySelector(`[data-action="${btn.action}"]`);
        if (el && btn.onClick) {
          el.onclick = () => btn.onClick();
        }
      }
    }

    if (options.onShow) options.onShow(container);

    return container;
  },

  hide() {
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('modal-container').innerHTML = '';
  },

  confirm(title, message) {
    return new Promise((resolve) => {
      Modal.show(title, `<p>${message}</p>`, {
        buttons: [
          { label: 'Cancel', action: 'cancel', class: '', onClick: () => { Modal.hide(); resolve(false); } },
          { label: 'Confirm', action: 'confirm', class: 'btn-primary', onClick: () => { Modal.hide(); resolve(true); } }
        ]
      });
    });
  },

  prompt(title, label, defaultValue = '') {
    return new Promise((resolve) => {
      Modal.show(title, `
        <div class="form-group">
          <label>${label}</label>
          <input type="text" id="modal-prompt-input" value="${defaultValue}">
        </div>
      `, {
        buttons: [
          { label: 'Cancel', action: 'cancel', class: '', onClick: () => { Modal.hide(); resolve(null); } },
          { label: 'OK', action: 'ok', class: 'btn-primary', onClick: () => {
            const val = document.getElementById('modal-prompt-input').value;
            Modal.hide();
            resolve(val);
          }}
        ],
        onShow: () => {
          const input = document.getElementById('modal-prompt-input');
          setTimeout(() => input.focus(), 50);
          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              Modal.hide();
              resolve(input.value);
            }
          });
        }
      });
    });
  }
};
