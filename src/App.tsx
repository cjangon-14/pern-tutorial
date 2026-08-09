import { useEffect, useMemo, useState, type FormEvent } from 'react'
import './App.css'
import { filterTasks, type TaskFilter } from './taskFilters'

type Task = {
  id: number
  title: string
  description?: string
  completed: boolean
  createdAt?: string
}

async function requestJson(path: string, init?: RequestInit) {
  const candidates = [`/api${path}`, `http://localhost:5000/api${path}`]
  let lastError: unknown

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate, init)
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      if (response.status === 204) {
        return null
      }

      return await response.json()
    } catch (error) {
      lastError = error
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Unable to reach the server')
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const data = (await requestJson('/tasks')) as Task[]
        setTasks(data)
        setError('')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load tasks')
      } finally {
        setIsLoading(false)
      }
    }

    loadTasks()
  }, [])

  const completedCount = useMemo(() => tasks.filter((task) => task.completed).length, [tasks])
  const visibleTasks = useMemo(() => filterTasks(tasks, search, filter), [filter, search, tasks])

  const addTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const title = draft.trim()
    if (!title) return

    try {
      const task = (await requestJson('/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      })) as Task
      setTasks((current) => [task, ...current])
      setDraft('')
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add task')
    }
  }

  const toggleTask = async (id: number) => {
    const task = tasks.find((item) => item.id === id)
    if (!task) return

    try {
      const updatedTask = (await requestJson(`/tasks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !task.completed }),
      })) as Task
      setTasks((current) => current.map((item) => (item.id === id ? updatedTask : item)))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update task')
    }
  }

  const deleteTask = async (id: number) => {
    try {
      await requestJson(`/tasks/${id}`, { method: 'DELETE' })
      setTasks((current) => current.filter((task) => task.id !== id))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete task')
    }
  }

  const startEditing = (task: Task) => {
    setEditingId(task.id)
    setEditTitle(task.title)
    setEditDescription(task.description ?? '')
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditTitle('')
    setEditDescription('')
  }

  const saveEdit = async (id: number) => {
    const title = editTitle.trim()
    if (!title) {
      setError('Task title is required')
      return
    }

    try {
      const updatedTask = (await requestJson(`/tasks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description: editDescription.trim() }),
      })) as Task
      setTasks((current) => current.map((task) => (task.id === id ? updatedTask : task)))
      setEditingId(null)
      setEditTitle('')
      setEditDescription('')
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update task')
    }
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Task manager</p>
          <h1>Stay on top of your day.</h1>
          <p className="hero-copy">
            Create tasks, mark them complete, and keep your plans tidy in one simple workspace.
          </p>
        </div>

        <div className="summary-card">
          <strong>{tasks.length}</strong>
          <span>Total tasks</span>
          <strong>{completedCount}</strong>
          <span>Completed</span>
        </div>
      </section>

      <form className="task-form" onSubmit={addTask}>
        <input
          aria-label="New task"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add a new task..."
        />
        <button type="submit">Add task</button>
      </form>

      <section className="toolbar" aria-label="Search and filter tasks">
        <label className="search-box">
          <span className="sr-only">Search tasks</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tasks"
          />
        </label>

        <div className="filter-row" role="group" aria-label="Filter tasks">
          {(['all', 'active', 'inactive', 'completed'] as TaskFilter[]).map((option) => (
            <button
              key={option}
              type="button"
              className={`filter-chip ${filter === option ? 'active' : ''}`}
              onClick={() => setFilter(option)}
            >
              {option === 'all' ? 'All' : option === 'active' ? 'Active' : option === 'inactive' ? 'Inactive' : 'Completed'}
            </button>
          ))}
        </div>
      </section>

      {error ? <p className="error-message">{error}</p> : null}

      <section className="task-list" aria-label="Task list">
        {isLoading ? (
          <div className="empty-state">
            <h2>Loading tasks…</h2>
            <p>Connecting to your task list.</p>
          </div>
        ) : visibleTasks.length === 0 ? (
          <div className="empty-state">
            <h2>No tasks match your filters</h2>
            <p>Try a different search or status filter.</p>
          </div>
        ) : (
          visibleTasks.map((task) => (
            <article key={task.id} className={`task-item ${task.completed ? 'done' : ''}`}>
              <label className="task-main">
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => toggleTask(task.id)}
                />
                <div className="task-copy">
                  <span>{task.title}</span>
                  {task.description ? <p>{task.description}</p> : null}
                </div>
              </label>

              {editingId === task.id ? (
                <div className="edit-form">
                  <input
                    aria-label="Edit task title"
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                    placeholder="Task title"
                  />
                  <textarea
                    aria-label="Edit task description"
                    value={editDescription}
                    onChange={(event) => setEditDescription(event.target.value)}
                    placeholder="Task description"
                  />
                  <div className="edit-actions">
                    <button type="button" className="primary-action" onClick={() => saveEdit(task.id)}>
                      Save
                    </button>
                    <button type="button" className="secondary-action" onClick={cancelEditing}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="task-actions">
                  <button type="button" className="inline-btn" onClick={() => startEditing(task)}>
                    Edit
                  </button>
                  <button type="button" className="delete-btn" onClick={() => deleteTask(task.id)}>
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </main>
  )
}

export default App
