/* Browser code for the internship board. filter.js is loaded first and gives us window.Board.
   Open the page through a local server, not by double-clicking the file (fetch() does not work on file://):
     npx serve .        or        python -m http.server 8080        or VS Code "Live Server". */
'use strict';

const els = {
  form: document.querySelector('.filters'),
  q: document.getElementById('q'),
  domain: document.getElementById('domain'),
  count: document.getElementById('count'),
  state: document.getElementById('state'),
  list: document.getElementById('list'),
  template: document.getElementById('card-template'),
  dialog: document.getElementById('details'),
  closeDialog: document.getElementById('close-dialog'),
  dialogTitle: document.getElementById('dialog-title'),
  dialogMeta: document.getElementById('dialog-meta'),
  dialogSummary: document.getElementById('dialog-summary'),
  dialogSkills: document.getElementById('dialog-skills'),
  dialogExtra: document.getElementById('dialog-extra'),
};

let all = [];
let lastFocusedButton = null;

async function loadInternships() {
  showState('loading');
  try {
    const response = await fetch('data/internships.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = await response.json();
    all = body.internships || [];
    els.domain.length = 1; // Keep only "All domains" on retry
    fillDomainOptions(all);
    update();
  } catch (error) {
    console.error('Could not load internships:', error.message);
    showState('error');
  }
}

function fillDomainOptions(list) {
  for (const domain of Board.uniqueValues(list, 'domain')) {
    els.domain.add(new Option(domain, domain));
  }
}

function currentFilters() {
  const modeInput = els.form.elements.mode;
  return {
    query: els.q.value,
    domain: els.domain.value,
    mode: modeInput ? modeInput.value : 'all',
  };
}

function update() {
  const shown = Board.filterInternships(all, currentFilters());
  els.count.textContent = Board.countLabel(shown.length);
  if (shown.length === 0) {
    showState('empty');
  } else {
    showState(null);
    render(shown);
  }
}

/** state: 'loading' | 'empty' | 'error' | null (hide the message). */
function showState(state) {
  els.state.hidden = state === null;
  els.state.replaceChildren();
  els.list.setAttribute('aria-busy', state === 'loading' ? 'true' : 'false');

  if (!state) return;
  els.list.replaceChildren();

  const msg = document.createElement('p');

  if (state === 'loading') {
    msg.textContent = 'Loading internships...';
    els.state.appendChild(msg);
  } else if (state === 'empty') {
    msg.textContent = 'No internships match your current filters. ';
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.textContent = 'Clear filters';
    clearBtn.addEventListener('click', () => {
      els.form.reset();
      update();
      els.q.focus();
    });
    msg.appendChild(clearBtn);
    els.state.appendChild(msg);
  } else if (state === 'error') {
    msg.textContent = 'We could not load internships. ';
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.textContent = 'Retry';
    retryBtn.addEventListener('click', () => {
      loadInternships();
    });
    msg.appendChild(retryBtn);
    els.state.appendChild(msg);
  }
}

function render(list) {
  const fragment = document.createDocumentFragment();

  list.forEach((item, index) => {
    const clone = els.template.content.cloneNode(true);
    const titleEl = clone.querySelector('.title');
    const titleId = `role-title-${item.id || index}`;
    titleEl.id = titleId;
    titleEl.textContent = item.title || 'Untitled Role';

    clone.querySelector('.domain').textContent = item.domain || '';
    const locationPart = item.location ? ` • ${item.location}` : '';
    clone.querySelector('.mode-location').textContent = `${item.mode || ''}${locationPart}`;

    const skillsList = clone.querySelector('.skills');
    if (Array.isArray(item.skills)) {
      for (const skill of item.skills) {
        const li = document.createElement('li');
        li.textContent = skill;
        skillsList.appendChild(li);
      }
    }

    const openingsCount = item.openings ?? 1;
    clone.querySelector('.openings').textContent = `${openingsCount} ${openingsCount === 1 ? 'opening' : 'openings'}`;
    clone.querySelector('.apply-by').textContent = item.applyBy ? `Apply by ${item.applyBy}` : '';

    const btn = clone.querySelector('.details-btn');
    btn.setAttribute('aria-describedby', titleId);
    btn.addEventListener('click', () => openDetails(item, btn));

    fragment.appendChild(clone);
  });

  els.list.replaceChildren(fragment);
}

function openDetails(item, triggerButton) {
  lastFocusedButton = triggerButton;

  els.dialogTitle.textContent = item.title || 'Role Details';
  const detailsParts = [item.domain, item.mode, item.location].filter(Boolean);
  els.dialogMeta.textContent = detailsParts.join(' • ');
  els.dialogSummary.textContent = item.summary || item.description || 'No additional description provided.';

  els.dialogSkills.replaceChildren();
  if (Array.isArray(item.skills)) {
    for (const skill of item.skills) {
      const li = document.createElement('li');
      li.textContent = skill;
      els.dialogSkills.appendChild(li);
    }
  }

  els.dialogExtra.replaceChildren();
  const extraFields = [
    ['Duration', item.duration],
    ['Stipend', item.stipend],
    ['Openings', item.openings],
    ['Apply by', item.applyBy],
    ['Role ID', item.id],
  ];

  for (const [label, value] of extraFields) {
    if (value !== undefined && value !== null && value !== '') {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = String(value);
      els.dialogExtra.append(dt, dd);
    }
  }

  els.dialog.showModal();
}

// Dialog close & focus restoration
els.closeDialog.addEventListener('click', () => {
  els.dialog.close();
});

els.dialog.addEventListener('click', (event) => {
  if (event.target === els.dialog) {
    els.dialog.close();
  }
});

els.dialog.addEventListener('close', () => {
  if (lastFocusedButton && typeof lastFocusedButton.focus === 'function') {
    lastFocusedButton.focus();
  }
});

// Live filtering with a 150ms debounce on search typing
let debounceTimer = null;
els.q.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(update, 150);
});

els.form.addEventListener('change', (event) => {
  if (event.target !== els.q) {
    update();
  }
});

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  update();
});

loadInternships();
