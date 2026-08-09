export function filterTasks(tasks, search, filter) {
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
