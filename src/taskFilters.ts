export type TaskFilter = 'all' | 'active' | 'inactive' | 'completed'

export type Task = {
  id: number
  title: string
  description?: string
  completed: boolean
}

export function filterTasks(tasks: Task[], search: string, filter: TaskFilter): Task[] {
  const normalizedSearch = search.trim().toLowerCase()

  return tasks.filter((task) => {
    const normalizedDescription = (task.description ?? '').trim().toLowerCase()
    const matchesSearch =
      normalizedSearch.length === 0 ||
      task.title.toLowerCase().includes(normalizedSearch) ||
      normalizedDescription.includes(normalizedSearch)

    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && !task.completed) ||
      (filter === 'inactive' && task.completed) ||
      (filter === 'completed' && task.completed)

    return matchesSearch && matchesFilter
  })
}
