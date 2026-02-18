// Task Manager App
class TaskApp {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('flow-tasks')) || [];
        this.filter = 'all';
        this.editingId = null;
        
        this.init();
    }

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.updateDate();
        this.render();
    }

    cacheDOM() {
        this.taskInput = document.getElementById('taskInput');
        this.addBtn = document.getElementById('addBtn');
        this.taskList = document.getElementById('taskList');
        this.emptyState = document.getElementById('emptyState');
        this.progressCircle = document.getElementById('progressCircle');
        this.progressPercent = document.getElementById('progressPercent');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.bottomSheet = document.getElementById('bottomSheet');
        this.overlay = document.getElementById('overlay');
        this.editInput = document.getElementById('editInput');
        this.saveEditBtn = document.getElementById('saveEdit');
        this.cancelEditBtn = document.getElementById('cancelEdit');
    }

    bindEvents() {
        // Add task - FIX: Bind properly and check input
        this.addBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.addTask();
        });
        
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.addTask();
            }
        });

        // Enable/disable add button based on input
        this.taskInput.addEventListener('input', () => {
            const hasText = this.taskInput.value.trim().length > 0;
            this.addBtn.style.opacity = hasText ? '1' : '0.5';
            this.addBtn.style.pointerEvents = hasText ? 'auto' : 'none';
        });
        
        // Initialize button state
        this.addBtn.style.opacity = '0.5';
        this.addBtn.style.pointerEvents = 'none';

        // Filter tabs
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.filter = btn.dataset.filter;
                this.render();
            });
        });

        // Bottom sheet
        this.overlay.addEventListener('click', () => this.closeEdit());
        this.cancelEditBtn.addEventListener('click', () => this.closeEdit());
        this.saveEditBtn.addEventListener('click', () => this.saveEdit());
        this.editInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.saveEdit();
        });

        // Prevent zoom on double tap
        let lastTouchEnd = 0;
        document.addEventListener('touchend', (e) => {
            const now = Date.now();
            if (now - lastTouchEnd <= 300) {
                e.preventDefault();
            }
            lastTouchEnd = now;
        }, false);
    }

    updateDate() {
        const date = new Date();
        const options = { weekday: 'long', month: 'short', day: 'numeric' };
        document.getElementById('currentDate').textContent = date.toLocaleDateString('en-US', options);
    }

    addTask() {
        const text = this.taskInput.value.trim();
        if (!text) {
            console.log('No text entered');
            return;
        }

        const task = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.taskInput.value = '';
        
        // Reset button state
        this.addBtn.style.opacity = '0.5';
        this.addBtn.style.pointerEvents = 'none';
        
        this.taskInput.focus();
        this.render();
        
        if (navigator.vibrate) navigator.vibrate(10);
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.render();
            if (navigator.vibrate) navigator.vibrate(20);
        }
    }

    deleteTask(id) {
        const item = document.querySelector(`[data-id="${id}"]`);
        if (item) {
            item.classList.add('removing');
            setTimeout(() => {
                this.tasks = this.tasks.filter(t => t.id !== id);
                this.saveTasks();
                this.render();
            }, 300);
        }
        if (navigator.vibrate) navigator.vibrate([30, 50, 30]);
    }

    openEdit(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            this.editingId = id;
            this.editInput.value = task.text;
            this.bottomSheet.classList.add('open');
            this.overlay.classList.add('open');
            setTimeout(() => this.editInput.focus(), 100);
        }
    }

    closeEdit() {
        this.bottomSheet.classList.remove('open');
        this.overlay.classList.remove('open');
        this.editingId = null;
    }

    saveEdit() {
        const text = this.editInput.value.trim();
        if (text && this.editingId) {
            const task = this.tasks.find(t => t.id === this.editingId);
            if (task) {
                task.text = text;
                this.saveTasks();
                this.render();
            }
        }
        this.closeEdit();
    }

    getFilteredTasks() {
        switch (this.filter) {
            case 'active': return this.tasks.filter(t => !t.completed);
            case 'completed': return this.tasks.filter(t => t.completed);
            default: return this.tasks;
        }
    }

    updateProgress() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
        
        const circumference = 2 * Math.PI * 42;
        const offset = circumference - (percent / 100) * circumference;
        this.progressCircle.style.strokeDashoffset = offset;
        
        this.progressPercent.textContent = `${percent}%`;
        
        if (percent === 100) {
            this.progressCircle.style.stroke = '#10b981';
        } else {
            this.progressCircle.style.stroke = 'url(#gradient)';
        }
    }

    render() {
        const filtered = this.getFilteredTasks();
        
        // Clear task list
        this.taskList.innerHTML = '';
        
        if (filtered.length === 0) {
            // Show empty state as list item (no icon, just text)
            this.emptyState.classList.add('visible');
            this.taskList.appendChild(this.emptyState);
        } else {
            // Hide empty state
            this.emptyState.classList.remove('visible');
            
            // Render tasks
            filtered.forEach(task => {
                const el = document.createElement('div');
                el.innerHTML = this.createTaskHTML(task);
                const taskEl = el.firstElementChild;
                this.taskList.appendChild(taskEl);
                
                // Bind events
                taskEl.querySelector('.checkbox').addEventListener('click', () => this.toggleTask(task.id));
                taskEl.querySelector('.task-text').addEventListener('click', () => this.toggleTask(task.id));
                taskEl.querySelector('.edit').addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.openEdit(task.id);
                });
                taskEl.querySelector('.delete').addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.deleteTask(task.id);
                });
            });
        }
        
        this.updateProgress();
    }

    createTaskHTML(task) {
        return `
            <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                <div class="checkbox">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                </div>
                <span class="task-text">${this.escapeHtml(task.text)}</span>
                <div class="task-actions">
                    <button class="action-btn edit" aria-label="Edit">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    <button class="action-btn delete" aria-label="Delete">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </li>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveTasks() {
        localStorage.setItem('flow-tasks', JSON.stringify(this.tasks));
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new TaskApp());
} else {
    new TaskApp();
}
