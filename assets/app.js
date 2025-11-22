// assets/app.js
const API = './api/tasks.php';

document.addEventListener('DOMContentLoaded', () => {
  const todoList = document.getElementById('todoList');
  const inprogressList = document.getElementById('inprogressList');
  const doneList = document.getElementById('doneList');

  const form = document.getElementById('taskForm');
  const titleInput = document.getElementById('title');
  const priorityInput = document.getElementById('priority');
  const dueInput = document.getElementById('due_date');
  const tagsInput = document.getElementById('tags');

  const modal = document.getElementById('modal');
  const closeModal = document.getElementById('closeModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalPriority = document.getElementById('modalPriority');
  const modalDue = document.getElementById('modalDue');
  const modalTags = document.getElementById('modalTags');
  const editBtn = document.getElementById('editBtn');
  const deleteBtn = document.getElementById('deleteBtn');

  const searchInput = document.getElementById('searchInput');
  const exportBtn = document.getElementById('exportBtn');
  const importBtn = document.getElementById('importBtn');

  let tasks = [];
  let activeTask = null;

  async function fetchTasks(q = '') {
    const url = q ? `${API}?q=${encodeURIComponent(q)}` : API;
    const res = await fetch(url);
    tasks = await res.json();
    renderAll();
  }

  function createCard(task) {
    const el = document.createElement('div');
    el.className = 'card';
    el.draggable = true;
    el.dataset.id = task.id;
    el.innerHTML = `
      <div class="title">${escapeHtml(task.title)}</div>
      <div class="meta">
        <span class="badge">${task.priority}</span>
        <span>${task.due_date ? task.due_date : ''}</span>
      </div>
    `;
    el.addEventListener('dragstart', dragStart);
    el.addEventListener('click', () => openModal(task));
    return el;
  }

  function renderAll() {
    todoList.innerHTML = '';
    inprogressList.innerHTML = '';
    doneList.innerHTML = '';

    tasks.forEach(t => {
      const card = createCard(t);
      if (t.status === 'todo') todoList.appendChild(card);
      else if (t.status === 'inprogress') inprogressList.appendChild(card);
      else doneList.appendChild(card);
    });
  }

  /* Drag-and-drop */
  let draggingEl = null;
  function dragStart(e) {
    draggingEl = e.target;
    e.dataTransfer.setData('text/plain', e.target.dataset.id);
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(()=> e.target.classList.add('dragging'), 0);
  }

  function allowDrop(e) { e.preventDefault(); }
  function dropTo(e) {
    e.preventDefault();
    const col = e.currentTarget.closest('.column');
    const status = col.dataset.status;
    const id = parseInt(e.dataTransfer.getData('text/plain'));
    updateTask({ id, status }).then(fetchTasks);
  }

  document.querySelectorAll('.list').forEach(list => {
    list.addEventListener('dragover', allowDrop);
    list.addEventListener('drop', dropTo);
  });

  /* Form: add task */
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const payload = {
      title: titleInput.value.trim(),
      description: '',
      priority: priorityInput.value,
      due_date: dueInput.value || null,
      tags: tagsInput.value
    };
    if (!payload.title) return alert('Title required');
    const res = await fetch(API, {
      method: 'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)
    });
    const newTask = await res.json();
    titleInput.value = ''; tagsInput.value=''; dueInput.value=''; priorityInput.value='medium';
    fetchTasks();
  });

  /* Modal */
  function openModal(task) {
    activeTask = task;
    modalTitle.textContent = task.title;
    modalDesc.textContent = task.description || '—';
    modalPriority.textContent = task.priority;
    modalDue.textContent = task.due_date || '—';
    modalTags.textContent = task.tags || '—';
    modal.classList.remove('hidden');
  }
  closeModal.addEventListener('click', () => modal.classList.add('hidden'));

  editBtn.addEventListener('click', () => {
    if (!activeTask) return;
    const newTitle = prompt('Edit title', activeTask.title);
    if (newTitle === null) return;
    const newPriority = prompt('Priority (low/medium/high)', activeTask.priority) || activeTask.priority;
    updateTask({ id: activeTask.id, title: newTitle, priority: newPriority }).then(()=> {
      modal.classList.add('hidden');
      fetchTasks();
    });
  });

  deleteBtn.addEventListener('click', async () => {
    if (!activeTask) return;
    if (!confirm('Delete this task?')) return;
    await fetch(API, {
      method:'DELETE', headers:{'Content-Type':'application/json'}, body: JSON.stringify({id: activeTask.id})
    });
    modal.classList.add('hidden');
    fetchTasks();
  });

  /* update task helper */
  async function updateTask(data) {
    const res = await fetch(API, {
      method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data)
    });
    return await res.json();
  }

  /* search */
  let searchTimer;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(()=> fetchTasks(e.target.value.trim()), 350);
  });

  /* export/import */
  exportBtn.addEventListener('click', () => {
    const dataStr = JSON.stringify(tasks, null, 2);
    const blob = new Blob([dataStr], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'tasks.json'; a.click();
    URL.revokeObjectURL(url);
  });

  importBtn.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const text = await file.text();
      try {
        const arr = JSON.parse(text);
        for (const t of arr) {
          // create tasks for imported items
          await fetch(API, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({
            title: t.title || 'Imported',
            description: t.description || '',
            priority: t.priority || 'medium',
            due_date: t.due_date || null,
            tags: t.tags || ''
          })});
        }
        fetchTasks();
      } catch(err) { alert('Invalid JSON'); }
    };
    input.click();
  });

  /* small helper */
  function escapeHtml(s){ if(!s) return ''; return s.replace(/[&<>"']/g, (m)=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

  // initial load
  fetchTasks();
});