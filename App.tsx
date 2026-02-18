
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Task, FilterStatus, ToastMessage } from './types';
import { PlusIcon, SearchIcon, TrashIcon, EditIcon, CheckIcon } from './components/Icons';
import TaskForm from './components/TaskForm';
import Modal from './components/Modal';
import Toast from './components/Toast';

const STORAGE_KEY = 'zentask_data_v1';

const App: React.FC = () => {
  // --- State ---
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  
  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>(undefined);
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);

  // --- Initialization ---
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setTasks(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse tasks", e);
      }
    }
    setIsInitialized(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Persistence ---
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }
  }, [tasks, isInitialized]);

  // --- Actions ---
  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleAddTask = (data: Partial<Task>) => {
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      title: data.title || 'Untitled Task',
      description: data.description || '',
      completed: false,
      dueDate: data.dueDate,
      createdAt: Date.now(),
    };
    setTasks((prev) => [newTask, ...prev]);
    setIsFormOpen(false);
    addToast('Task created successfully');
  };

  const handleUpdateTask = (data: Partial<Task>) => {
    if (!editingTask) return;
    setTasks((prev) => 
      prev.map((t) => (t.id === editingTask.id ? { ...t, ...data } : t))
    );
    setEditingTask(undefined);
    addToast('Task updated');
  };

  const toggleTaskStatus = (id: string) => {
    setTasks((prev) => 
      prev.map((t) => (t.id === id ? { ...t, ...completedStatus(t) } : t))
    );
  };

  const completedStatus = (task: Task) => {
    const isNowCompleted = !task.completed;
    if (isNowCompleted) addToast('Task marked as complete');
    return { completed: isNowCompleted };
  };

  const deleteTask = () => {
    if (!taskToDelete) return;
    setTasks((prev) => prev.filter((t) => t.id !== taskToDelete));
    setTaskToDelete(null);
    addToast('Task deleted', 'info');
  };

  // --- Computed ---
  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        const matchesFilter = 
          filter === 'all' ? true : 
          filter === 'completed' ? t.completed : !t.completed;
        const matchesSearch = 
          t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
          t.description.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesFilter && matchesSearch;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [tasks, filter, searchQuery]);

  // --- Render Helpers ---
  const renderEmptyState = () => (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
        <svg className="w-10 h-10 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-gray-900">No tasks found</h3>
      <p className="text-gray-500 max-w-xs mx-auto mt-1">
        {searchQuery ? "We couldn't find any tasks matching your search." : "Ready to get productive? Create your first task to begin."}
      </p>
      {!searchQuery && (
        <button 
          onClick={() => setIsFormOpen(true)}
          className="mt-6 flex items-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition-colors"
        >
          <PlusIcon />
          Add First Task
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <CheckIcon className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">ZenTask</h1>
          </div>
          <button 
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-sm"
          >
            <PlusIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Add Task</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 mt-8">
        {/* Toolbar */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-400">
              <SearchIcon className="w-5 h-5" />
            </div>
            <input 
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white border border-gray-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
            />
          </div>
          
          <div className="flex bg-white p-1 rounded-2xl border border-gray-100 shadow-sm self-start">
            {(['all', 'pending', 'completed'] as FilterStatus[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-5 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${
                  filter === f ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Task List */}
        <div className="space-y-4">
          {!isInitialized ? (
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-200 rounded-2xl" />)}
            </div>
          ) : filteredTasks.length > 0 ? (
            filteredTasks.map((task) => (
              <div 
                key={task.id}
                className={`group flex items-start gap-4 p-5 rounded-2xl border transition-all duration-200 ${
                  task.completed 
                    ? 'bg-gray-50/50 border-gray-100 opacity-80' 
                    : 'bg-white border-white shadow-sm hover:shadow-md hover:border-gray-100'
                }`}
              >
                {/* Status Toggle */}
                <button 
                  onClick={() => toggleTaskStatus(task.id)}
                  className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                    task.completed 
                      ? 'bg-emerald-500 border-emerald-500' 
                      : 'border-gray-200 hover:border-indigo-500'
                  }`}
                >
                  {task.completed && <CheckIcon className="w-4 h-4 text-white" />}
                </button>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className={`text-lg font-bold truncate transition-all ${
                      task.completed ? 'text-gray-400 line-through' : 'text-gray-900'
                    }`}>
                      {task.title}
                    </h3>
                    {task.dueDate && (
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        new Date(task.dueDate) < new Date() && !task.completed
                          ? 'bg-rose-100 text-rose-600'
                          : 'bg-indigo-50 text-indigo-600'
                      }`}>
                        {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </span>
                    )}
                  </div>
                  <p className={`text-sm line-clamp-2 ${task.completed ? 'text-gray-400' : 'text-gray-500'}`}>
                    {task.description || 'No description provided.'}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => setEditingTask(task)}
                    className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                  >
                    <EditIcon className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => setTaskToDelete(task.id)}
                    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            renderEmptyState()
          )}
        </div>
      </main>

      {/* Footer Info */}
      <footer className="max-w-4xl mx-auto px-4 mt-12 text-center">
        <p className="text-gray-400 text-sm font-medium">
          {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} total • {tasks.filter(t => !t.completed).length} pending
        </p>
      </footer>

      {/* --- Modals --- */}
      
      {/* Create Task Modal */}
      <Modal 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        title="New Task"
      >
        <TaskForm 
          onSubmit={handleAddTask} 
          onCancel={() => setIsFormOpen(false)} 
        />
      </Modal>

      {/* Edit Task Modal */}
      <Modal 
        isOpen={!!editingTask} 
        onClose={() => setEditingTask(undefined)} 
        title="Edit Task"
      >
        <TaskForm 
          initialData={editingTask} 
          onSubmit={handleUpdateTask} 
          onCancel={() => setEditingTask(undefined)} 
        />
      </Modal>

      {/* Confirm Delete Modal */}
      <Modal 
        isOpen={!!taskToDelete} 
        onClose={() => setTaskToDelete(null)} 
        title="Delete Task"
        footer={(
          <>
            <button 
              onClick={() => setTaskToDelete(null)}
              className="px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
            >
              Keep Task
            </button>
            <button 
              onClick={deleteTask}
              className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors shadow-sm"
            >
              Yes, Delete
            </button>
          </>
        )}
      >
        <p className="text-gray-600">Are you sure you want to permanently remove this task? This action cannot be undone.</p>
      </Modal>

      {/* Notifications */}
      <Toast toasts={toasts} removeToast={removeToast} />
    </div>
  );
};

export default App;
