/* ============================================================
   TaskFlow — Application Logic
   Manages tasks with CRUD, filtering, sorting, search,
   progress tracking, and Local Storage persistence
   ============================================================ */

(function () {
  'use strict';

  // ---- Constants ----
  const STORAGE_KEY = 'taskflow_tasks';

  // ---- DOM References ----
  const DOM = {
    form: document.getElementById('task-form'),
    titleInput: document.getElementById('task-title'),
    descInput: document.getElementById('task-desc'),
    dateInput: document.getElementById('task-date'),
    timeInput: document.getElementById('task-time'),
    editIdInput: document.getElementById('edit-task-id'),
    btnAdd: document.getElementById('btn-add-task'),
    btnAddText: document.getElementById('btn-add-text'),
    btnCancelEdit: document.getElementById('btn-cancel-edit'),
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    searchEmptyState: document.getElementById('search-empty-state'),
    tabGroup: document.getElementById('tab-group'),
    sortSelect: document.getElementById('sort-select'),
    statPending: document.getElementById('stat-pending'),
    statDone: document.getElementById('stat-done'),
    taskSummary: document.getElementById('task-summary'),
    modalOverlay: document.getElementById('modal-overlay'),
    btnCancelDelete: document.getElementById('btn-cancel-delete'),
    btnConfirmDelete: document.getElementById('btn-confirm-delete'),
    clearModalOverlay: document.getElementById('clear-completed-modal-overlay'),
    btnCancelClear: document.getElementById('btn-cancel-clear'),
    btnConfirmClear: document.getElementById('btn-confirm-clear'),
    toastContainer: document.getElementById('toast-container'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    progressFill: document.getElementById('progress-fill'),
    progressPercent: document.getElementById('progress-percent'),
    progressSection: document.getElementById('progress-section'),
    countAll: document.getElementById('count-all'),
    countPending: document.getElementById('count-pending'),
    countCompleted: document.getElementById('count-completed'),
  };

  // ---- State ----
  let tasks = [];
  let activeFilter = 'all';
  let deleteTargetId = null;
  let searchQuery = '';

  // ---- Utility Helpers ----

  /** Generate a unique ID */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  }

  /** Format a date string for display */
  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /** Format time string for display (12h) */
  function formatTime(timeStr) {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${m.toString().padStart(2, '0')} ${ampm}`;
  }

  /** Check if a task is overdue */
  function isOverdue(task) {
    if (task.completed || !task.dueDate) return false;
    const now = new Date();
    let dueDateTime;
    if (task.dueTime) {
      dueDateTime = new Date(`${task.dueDate}T${task.dueTime}`);
    } else {
      dueDateTime = new Date(`${task.dueDate}T23:59:59`);
    }
    return now > dueDateTime;
  }

  /** Check if a task is due soon (within 24 hours) */
  function isDueSoon(task) {
    if (task.completed || !task.dueDate || isOverdue(task)) return false;
    const now = new Date();
    let dueDateTime;
    if (task.dueTime) {
      dueDateTime = new Date(`${task.dueDate}T${task.dueTime}`);
    } else {
      dueDateTime = new Date(`${task.dueDate}T23:59:59`);
    }
    const hoursLeft = (dueDateTime - now) / (1000 * 60 * 60);
    return hoursLeft <= 24 && hoursLeft > 0;
  }

  /** Escape HTML to prevent XSS */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /** Highlight search matches in text */
  function highlightText(text, query) {
    if (!query) return escapeHtml(text);
    const escaped = escapeHtml(text);
    const escapedQuery = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedQuery})`, 'gi');
    return escaped.replace(regex, '<span class="highlight">$1</span>');
  }

  // ---- Local Storage ----

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function loadTasks() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      tasks = data ? JSON.parse(data) : [];
    } catch (e) {
      tasks = [];
    }
  }

  // ---- Toast Notifications ----

  function showToast(message, icon = '✅') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    DOM.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      toast.addEventListener('animationend', () => toast.remove());
    }, 2600);
  }

  // ---- Progress Bar ----

  function updateProgress() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    DOM.progressFill.style.width = `${percent}%`;
    DOM.progressPercent.textContent = `${percent}%`;

    // Hide progress section when there are no tasks
    if (total === 0) {
      DOM.progressSection.style.display = 'none';
    } else {
      DOM.progressSection.style.display = 'block';
    }
  }

  // ---- Stats & Summary ----

  function updateStats() {
    const pending = tasks.filter(t => !t.completed).length;
    const done = tasks.filter(t => t.completed).length;
    const total = tasks.length;

    DOM.statPending.textContent = `${pending} pending`;
    DOM.statDone.textContent = `${done} done`;

    // Tab counts
    DOM.countAll.textContent = total;
    DOM.countPending.textContent = pending;
    DOM.countCompleted.textContent = done;

    // Dynamic subtitle
    if (total === 0) {
      DOM.taskSummary.textContent = 'Your day, organized';
    } else if (pending === 0 && done > 0) {
      DOM.taskSummary.textContent = 'All tasks completed! 🎉';
    } else {
      const overdue = tasks.filter(t => isOverdue(t)).length;
      if (overdue > 0) {
        DOM.taskSummary.textContent = `${pending} remaining · ${overdue} overdue`;
      } else {
        DOM.taskSummary.textContent = `${pending} task${pending !== 1 ? 's' : ''} remaining`;
      }
    }

    updateProgress();
  }

  // ---- Rendering ----

  /** Build the SVG icons used in task cards */
  const ICONS = {
    calendar: `<svg viewBox="0 0 16 16" fill="none"><rect x="1.5" y="2.5" width="13" height="12" rx="2" stroke="currentColor" stroke-width="1.2"/><path d="M1.5 6.5h13" stroke="currentColor" stroke-width="1.2"/><path d="M5 1v3M11 1v3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
    clock: `<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.2"/><path d="M8 4.5V8l2.5 1.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    edit: `<svg viewBox="0 0 16 16" fill="none"><path d="M11.5 2.5l2 2-8 8H3.5v-2l8-8z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    trash: `<svg viewBox="0 0 16 16" fill="none"><path d="M2.5 4.5h11M5.5 4.5V3a1 1 0 011-1h3a1 1 0 011 1v1.5M6.5 7v4M9.5 7v4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.5 4.5l.5 8.5a1 1 0 001 1h6a1 1 0 001-1l.5-8.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };

  /** Create a task card DOM element */
  function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = `task-card${task.completed ? ' completed' : ''}`;
    card.dataset.id = task.id;

    const overdue = isOverdue(task);
    const dueSoon = isDueSoon(task);

    let metaHtml = '';
    if (task.dueDate) {
      const badgeClass = overdue ? ' overdue' : (dueSoon ? ' due-soon' : '');
      metaHtml += `<span class="meta-badge${badgeClass}">${ICONS.calendar} ${formatDate(task.dueDate)}</span>`;
    }
    if (task.dueTime) {
      const badgeClass = overdue ? ' overdue' : (dueSoon ? ' due-soon' : '');
      metaHtml += `<span class="meta-badge${badgeClass}">${ICONS.clock} ${formatTime(task.dueTime)}</span>`;
    }
    metaHtml += `<span class="status-badge ${task.completed ? 'done' : 'pending'}">${task.completed ? 'Completed' : 'Pending'}</span>`;

    const titleHtml = highlightText(task.title, searchQuery);
    const descHtml = task.description ? highlightText(task.description, searchQuery) : '';

    card.innerHTML = `
      <label class="task-checkbox">
        <input type="checkbox" ${task.completed ? 'checked' : ''} aria-label="Mark ${escapeHtml(task.title)} as ${task.completed ? 'pending' : 'completed'}" />
        <span class="checkmark"></span>
      </label>
      <div class="task-content">
        <div class="task-title">${titleHtml}</div>
        ${task.description ? `<div class="task-description">${descHtml}</div>` : ''}
        <div class="task-meta">${metaHtml}</div>
      </div>
      <div class="task-actions">
        <button class="btn-icon btn-edit" title="Edit task" aria-label="Edit task">${ICONS.edit}</button>
        <button class="btn-icon btn-delete" title="Delete task" aria-label="Delete task">${ICONS.trash}</button>
      </div>
    `;

    // Event: Toggle complete
    const checkbox = card.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => toggleComplete(task.id));

    // Event: Edit
    card.querySelector('.btn-edit').addEventListener('click', () => startEdit(task.id));

    // Event: Delete
    card.querySelector('.btn-delete').addEventListener('click', () => requestDelete(task.id));

    return card;
  }

  /** Create a section divider element */
  function createSectionDivider(text, showClearBtn = false) {
    const divider = document.createElement('div');
    divider.className = 'section-divider';
    
    let html = `
      <span class="section-divider-text">${text}</span>
      <span class="section-divider-line"></span>
    `;

    if (showClearBtn) {
      html += `<button class="btn-clear-completed" id="btn-clear-completed-inline" title="Clear all completed tasks">Clear all</button>`;
    }

    divider.innerHTML = html;

    if (showClearBtn) {
      divider.querySelector('.btn-clear-completed').addEventListener('click', requestClearCompleted);
    }

    return divider;
  }

  /** Get filtered, searched, and sorted tasks */
  function getDisplayTasks() {
    let filtered = tasks;

    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    }

    // Tab filter
    if (activeFilter === 'pending') {
      filtered = filtered.filter(t => !t.completed);
    } else if (activeFilter === 'completed') {
      filtered = filtered.filter(t => t.completed);
    }

    // Sort
    const sortBy = DOM.sortSelect.value;
    filtered = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'due-date':
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        case 'due-time':
          if (!a.dueTime && !b.dueTime) return 0;
          if (!a.dueTime) return 1;
          if (!b.dueTime) return -1;
          return a.dueTime.localeCompare(b.dueTime);
        case 'alpha':
          return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
        case 'created':
        default:
          return b.createdAt - a.createdAt;
      }
    });

    return filtered;
  }

  /** Render the task list */
  function renderTasks() {
    const displayTasks = getDisplayTasks();

    DOM.taskList.innerHTML = '';
    DOM.emptyState.classList.remove('visible');
    DOM.searchEmptyState.classList.remove('visible');

    if (displayTasks.length === 0) {
      if (searchQuery) {
        DOM.searchEmptyState.classList.add('visible');
      } else {
        DOM.emptyState.classList.add('visible');
      }
    } else {
      // If viewing "all" tab, group into pending and completed sections
      if (activeFilter === 'all' && !searchQuery) {
        const pendingTasks = displayTasks.filter(t => !t.completed);
        const completedTasks = displayTasks.filter(t => t.completed);

        if (pendingTasks.length > 0) {
          DOM.taskList.appendChild(createSectionDivider(`Pending (${pendingTasks.length})`));
          pendingTasks.forEach((task, i) => {
            const card = createTaskCard(task);
            card.style.animationDelay = `${i * 0.04}s`;
            DOM.taskList.appendChild(card);
          });
        }

        if (completedTasks.length > 0) {
          DOM.taskList.appendChild(createSectionDivider(`Completed (${completedTasks.length})`, true));
          completedTasks.forEach((task, i) => {
            const card = createTaskCard(task);
            card.style.animationDelay = `${(pendingTasks.length + i) * 0.04}s`;
            DOM.taskList.appendChild(card);
          });
        }
      } else {
        displayTasks.forEach((task, i) => {
          const card = createTaskCard(task);
          card.style.animationDelay = `${i * 0.04}s`;
          DOM.taskList.appendChild(card);
        });
      }
    }

    updateStats();
  }

  // ---- CRUD Operations ----

  /** Add a new task */
  function addTask(title, description, dueDate, dueTime) {
    const task = {
      id: generateId(),
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate || '',
      dueTime: dueTime || '',
      completed: false,
      createdAt: Date.now(),
    };

    tasks.unshift(task);
    saveTasks();
    renderTasks();
    showToast('Task added successfully', '✨');
  }

  /** Update an existing task */
  function updateTask(id, title, description, dueDate, dueTime) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    task.title = title.trim();
    task.description = description.trim();
    task.dueDate = dueDate || '';
    task.dueTime = dueTime || '';

    saveTasks();
    renderTasks();
    showToast('Task updated', '📝');
  }

  /** Toggle task completion */
  function toggleComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    task.completed = !task.completed;
    saveTasks();

    // Small delay so the checkbox animation plays
    setTimeout(() => renderTasks(), 200);
    showToast(task.completed ? 'Task completed!' : 'Task reopened', task.completed ? '🎉' : '🔄');
  }

  /** Delete a task (with animation) */
  function deleteTask(id) {
    const card = DOM.taskList.querySelector(`[data-id="${id}"]`);
    if (card) {
      card.classList.add('removing');
      card.addEventListener('animationend', () => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
      });
    } else {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      renderTasks();
    }
    showToast('Task deleted', '🗑️');
  }

  /** Clear all completed tasks */
  function clearCompleted() {
    const completedCount = tasks.filter(t => t.completed).length;
    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderTasks();
    showToast(`${completedCount} completed task${completedCount !== 1 ? 's' : ''} cleared`, '🧹');
  }

  // ---- Edit Mode ----

  function startEdit(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    DOM.titleInput.value = task.title;
    DOM.descInput.value = task.description;
    DOM.dateInput.value = task.dueDate;
    DOM.timeInput.value = task.dueTime;
    DOM.editIdInput.value = task.id;

    DOM.btnAddText.textContent = 'Save Changes';
    DOM.btnAdd.classList.add('editing');
    DOM.btnCancelEdit.classList.remove('hidden');
    DOM.form.classList.add('editing');
    DOM.titleInput.focus();

    // Scroll to form
    DOM.form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function cancelEdit() {
    DOM.form.reset();
    DOM.editIdInput.value = '';
    DOM.btnAddText.textContent = 'Add Task';
    DOM.btnAdd.classList.remove('editing');
    DOM.btnCancelEdit.classList.add('hidden');
    DOM.form.classList.remove('editing');
  }

  // ---- Delete Confirmation ----

  function requestDelete(id) {
    deleteTargetId = id;
    DOM.modalOverlay.classList.add('active');
  }

  function closeDeleteModal() {
    DOM.modalOverlay.classList.remove('active');
    deleteTargetId = null;
  }

  // ---- Clear Completed Confirmation ----

  function requestClearCompleted() {
    const completedCount = tasks.filter(t => t.completed).length;
    if (completedCount === 0) {
      showToast('No completed tasks to clear', '⚠️');
      return;
    }
    DOM.clearModalOverlay.classList.add('active');
  }

  function closeClearModal() {
    DOM.clearModalOverlay.classList.remove('active');
  }

  // ---- Validation ----

  function validateTitle(title) {
    return title && title.trim().length > 0;
  }

  // ---- Search ----

  function handleSearch() {
    const query = DOM.searchInput.value.trim();
    searchQuery = query;

    // Show/hide clear button
    if (query) {
      DOM.searchClear.classList.remove('hidden');
    } else {
      DOM.searchClear.classList.add('hidden');
    }

    renderTasks();
  }

  function clearSearch() {
    DOM.searchInput.value = '';
    searchQuery = '';
    DOM.searchClear.classList.add('hidden');
    renderTasks();
    DOM.searchInput.focus();
  }

  // ---- Event Listeners ----

  // Form submit (Add / Edit)
  DOM.form.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = DOM.titleInput.value;
    const desc = DOM.descInput.value;
    const date = DOM.dateInput.value;
    const time = DOM.timeInput.value;
    const editId = DOM.editIdInput.value;

    if (!validateTitle(title)) {
      DOM.titleInput.focus();
      showToast('Please enter a task title', '⚠️');
      return;
    }

    // Prevent duplicate empty tasks
    if (!editId) {
      const duplicate = tasks.find(
        t => t.title.trim().toLowerCase() === title.trim().toLowerCase() && !t.completed
      );
      if (duplicate && !desc && !date && !time) {
        showToast('A similar task already exists', '⚠️');
        return;
      }
    }

    if (editId) {
      updateTask(editId, title, desc, date, time);
    } else {
      addTask(title, desc, date, time);
    }

    cancelEdit();
  });

  // Cancel edit button
  DOM.btnCancelEdit.addEventListener('click', cancelEdit);

  // Tab filtering
  DOM.tabGroup.addEventListener('click', (e) => {
    const tab = e.target.closest('.tab');
    if (!tab) return;

    DOM.tabGroup.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeFilter = tab.dataset.filter;
    renderTasks();
  });

  // Sort change
  DOM.sortSelect.addEventListener('change', () => renderTasks());

  // Search
  DOM.searchInput.addEventListener('input', handleSearch);
  DOM.searchClear.addEventListener('click', clearSearch);

  // Delete modal
  DOM.btnCancelDelete.addEventListener('click', closeDeleteModal);
  DOM.btnConfirmDelete.addEventListener('click', () => {
    if (deleteTargetId) {
      deleteTask(deleteTargetId);
      closeDeleteModal();
    }
  });

  // Close delete modal on overlay click
  DOM.modalOverlay.addEventListener('click', (e) => {
    if (e.target === DOM.modalOverlay) closeDeleteModal();
  });

  // Clear completed modal
  DOM.btnCancelClear.addEventListener('click', closeClearModal);
  DOM.btnConfirmClear.addEventListener('click', () => {
    clearCompleted();
    closeClearModal();
  });

  // Close clear modal on overlay click
  DOM.clearModalOverlay.addEventListener('click', (e) => {
    if (e.target === DOM.clearModalOverlay) closeClearModal();
  });

  // Escape key to close modal or cancel edit
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (DOM.modalOverlay.classList.contains('active')) {
        closeDeleteModal();
      } else if (DOM.clearModalOverlay.classList.contains('active')) {
        closeClearModal();
      } else if (DOM.editIdInput.value) {
        cancelEdit();
      } else if (searchQuery) {
        clearSearch();
      }
    }
  });

  // Keyboard shortcut: Ctrl/Cmd + K to focus search
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      DOM.searchInput.focus();
    }
  });

  // ---- Initialization ----
  function init() {
    loadTasks();
    renderTasks();

    // Set min date for date input to today
    const today = new Date().toISOString().split('T')[0];
    DOM.dateInput.setAttribute('min', today);
  }

  init();
})();
