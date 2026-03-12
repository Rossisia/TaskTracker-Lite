// ---------- Инициализация данных ----------
const STORAGE_KEYS = {
    USERS: 'tasktracker_users',
    TASKS: 'tasktracker_tasks',
    CURRENT_USER: 'tasktracker_current_user'
};

// Пользователи по умолчанию
const defaultUsers = [
    { id: 1, name: 'Анна (Менеджер)', role: 'manager' },
    { id: 2, name: 'Иван (Сотрудник)', role: 'employee' }
];

// Несколько демо-задач
const defaultTasks = [
    { id: 1, title: 'Подготовить презентацию для инвесторов', description: 'Собрать слайды, графики, демо', dueDate: '2026-04-10', assigneeId: 1, status: 0 },
    { id: 2, title: 'Написать документацию', description: 'Описание API и архитектуры', dueDate: '2026-04-05', assigneeId: 2, status: 0 },
    { id: 3, title: 'Забронировать переговорку', description: 'На 15:00 в четверг', dueDate: '2026-03-20', assigneeId: 2, status: 1 }
];

// Загрузка или инициализация
let users = loadUsers();
let tasks = loadTasks();
let currentUser = loadCurrentUser();

function loadUsers() {
    const stored = localStorage.getItem(STORAGE_KEYS.USERS);
    if (stored) return JSON.parse(stored);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(defaultUsers));
    return defaultUsers;
}

function loadTasks() {
    const stored = localStorage.getItem(STORAGE_KEYS.TASKS);
    if (stored) return JSON.parse(stored);
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(defaultTasks));
    return defaultTasks;
}

function loadCurrentUser() {
    const stored = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (stored) return JSON.parse(stored);
    // по умолчанию первый пользователь (менеджер)
    const defaultUser = users[0] || defaultUsers[0];
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(defaultUser));
    return defaultUser;
}

function saveUsers() {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
}

function saveCurrentUser(user) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    currentUser = user;
}

// ---------- Вспомогательные функции ----------
function getUserById(id) {
    return users.find(u => u.id === id) || null;
}

function canEditTask(task) {
    // Менеджер может редактировать любую задачу, сотрудник — только свою (где он исполнитель)
    if (currentUser.role === 'manager') return true;
    return task.assigneeId === currentUser.id;
}

function canDeleteTask(task) {
    return currentUser.role === 'manager'; // только менеджер удаляет
}

// ---------- Рендеринг ----------
let currentFilter = 'all'; // all, active, done

function renderUserSelect() {
    const select = document.getElementById('userSelect');
    select.innerHTML = '';
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.id;
        option.textContent = user.name;
        if (user.id === currentUser.id) option.selected = true;
        select.appendChild(option);
    });
    document.getElementById('userRoleBadge').textContent = 
        currentUser.role === 'manager' ? '👑 Менеджер' : '🧑‍💻 Сотрудник';
}

function renderAssigneeOptions(selectedId = null) {
    const select = document.getElementById('taskAssignee');
    select.innerHTML = '<option value="">— Не назначен —</option>';
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.id;
        option.textContent = user.name;
        if (user.id === selectedId) option.selected = true;
        select.appendChild(option);
    });
}

function renderTasks() {
    const container = document.getElementById('taskList');
    let filteredTasks = tasks;

    if (currentFilter === 'active') {
        filteredTasks = tasks.filter(t => t.status === 0);
    } else if (currentFilter === 'done') {
        filteredTasks = tasks.filter(t => t.status === 1);
    }

    if (filteredTasks.length === 0) {
        container.innerHTML = '<div class="empty-state">✨ Задач нет. Создайте новую!</div>';
        return;
    }

    // Сортируем: сначала активные, потом выполненные
    filteredTasks.sort((a, b) => a.status - b.status || a.id - b.id);

    let html = '';
    filteredTasks.forEach(task => {
        const assignee = getUserById(task.assigneeId);
        const assigneeName = assignee ? assignee.name : 'Не назначен';
        const canEdit = canEditTask(task);
        const canDelete = canDeleteTask(task);
        const isManager = currentUser.role === 'manager';

        html += `
            <div class="task-card ${task.status ? 'done' : ''}">
                <div class="task-info">
                    <div class="task-title">${task.title}</div>
                    <div class="task-meta">
                        <span>📅 ${task.dueDate || 'без срока'}</span>
                        <span>👤 ${assigneeName}</span>
                        <span>${task.status ? '✅ Выполнена' : '⏳ В работе'}</span>
                    </div>
                    <div class="task-description">${task.description || ''}</div>
                </div>
                <div class="task-actions">
                    ${!task.status ? `<button class="success" onclick="markDone(${task.id})" ${!canEdit ? 'disabled' : ''}>✓ Выполнить</button>` : ''}
                    <button class="warning" onclick="editTask(${task.id})" ${!canEdit ? 'disabled' : ''}>✎ Редактировать</button>
                    ${canDelete ? `<button class="danger" onclick="deleteTask(${task.id})">✗ Удалить</button>` : ''}
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

// ---------- Обработчики действий ----------
window.markDone = function(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    if (!canEditTask(task)) {
        alert('Вы не можете отметить эту задачу (только свою как сотрудник).');
        return;
    }
    task.status = 1;
    saveTasks();
    renderTasks();
};

window.deleteTask = function(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    if (!canDeleteTask(task)) {
        alert('Только менеджер может удалять задачи.');
        return;
    }
    if (confirm('Удалить задачу?')) {
        tasks = tasks.filter(t => t.id !== taskId);
        saveTasks();
        renderTasks();
    }
};

// Редактирование: открыть модалку с данными задачи
window.editTask = function(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    if (!canEditTask(task)) {
        alert('Вы не можете редактировать эту задачу.');
        return;
    }
    document.getElementById('modalTitle').textContent = 'Редактировать задачу';
    document.getElementById('taskId').value = task.id;
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDesc').value = task.description || '';
    document.getElementById('taskDue').value = task.dueDate || '';
    renderAssigneeOptions(task.assigneeId);
    document.getElementById('statusGroup').style.display = 'block';
    document.getElementById('taskStatus').value = task.status;
    document.getElementById('taskModal').style.display = 'flex';
};

// Создание новой задачи
document.getElementById('addTaskBtn').addEventListener('click', () => {
    document.getElementById('modalTitle').textContent = 'Новая задача';
    document.getElementById('taskId').value = '';
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskDesc').value = '';
    document.getElementById('taskDue').value = '';
    renderAssigneeOptions(currentUser.id); // по умолчанию текущий пользователь
    document.getElementById('statusGroup').style.display = 'none'; // при создании статус всегда 0
    document.getElementById('taskModal').style.display = 'flex';
});

// Отмена модалки
document.getElementById('cancelModalBtn').addEventListener('click', () => {
    document.getElementById('taskModal').style.display = 'none';
});

// Сохранение формы
document.getElementById('taskForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const id = document.getElementById('taskId').value;
    const title = document.getElementById('taskTitle').value.trim();
    if (!title) return alert('Название обязательно');

    const description = document.getElementById('taskDesc').value.trim();
    const dueDate = document.getElementById('taskDue').value || null;
    const assigneeId = document.getElementById('taskAssignee').value ? parseInt(document.getElementById('taskAssignee').value) : null;
    const status = parseInt(document.getElementById('taskStatus')?.value || 0);

    if (id) {
        // Редактирование
        const task = tasks.find(t => t.id === parseInt(id));
        if (task) {
            if (!canEditTask(task)) {
                alert('Нет прав на редактирование');
                return;
            }
            task.title = title;
            task.description = description;
            task.dueDate = dueDate;
            task.assigneeId = assigneeId;
            task.status = status;
        }
    } else {
        // Создание
        const newId = tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 1;
        const newTask = {
            id: newId,
            title,
            description,
            dueDate,
            assigneeId,
            status: 0 // всегда 0 при создании
        };
        tasks.push(newTask);
    }

    saveTasks();
    document.getElementById('taskModal').style.display = 'none';
    renderTasks();
});

// Смена пользователя
document.getElementById('userSelect').addEventListener('change', (e) => {
    const userId = parseInt(e.target.value);
    const user = users.find(u => u.id === userId);
    if (user) {
        saveCurrentUser(user);
        renderUserSelect();
        renderTasks();
    }
});

// Фильтры
document.getElementById('filterAll').addEventListener('click', () => {
    currentFilter = 'all';
    renderTasks();
});
document.getElementById('filterActive').addEventListener('click', () => {
    currentFilter = 'active';
    renderTasks();
});
document.getElementById('filterDone').addEventListener('click', () => {
    currentFilter = 'done';
    renderTasks();
});

// Первоначальный рендеринг
renderUserSelect();
renderTasks();

// Закрытие модалки по клику на фон
document.getElementById('taskModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('taskModal')) {
        document.getElementById('taskModal').style.display = 'none';
    }
});