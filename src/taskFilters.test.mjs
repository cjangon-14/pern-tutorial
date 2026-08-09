import test from 'node:test'
import assert from 'node:assert/strict'
import { filterTasks } from './taskFilters.js'

test('filters tasks by search and status together', () => {
  const tasks = [
    { id: 1, title: 'Write report', description: 'Quarterly summary', completed: false },
    { id: 2, title: 'Review PR', description: 'Check the code', completed: true },
    { id: 3, title: 'Plan launch', description: 'Marketing plan', completed: false },
  ]

  assert.deepEqual(filterTasks(tasks, 'report', 'active'), [{ id: 1, title: 'Write report', description: 'Quarterly summary', completed: false }])
  assert.deepEqual(filterTasks(tasks, 'review', 'completed'), [{ id: 2, title: 'Review PR', description: 'Check the code', completed: true }])
  assert.deepEqual(filterTasks(tasks, 'plan', 'active'), [{ id: 3, title: 'Plan launch', description: 'Marketing plan', completed: false }])
})
