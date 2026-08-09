import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { initDb, isDbReady, pool } from './db.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000
const tasks = []

app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: isDbReady() ? 'postgres' : 'fallback' })
})

app.get('/api/tasks', async (req, res) => {
  if (!isDbReady()) {
    return res.json(tasks)
  }

  try {
    const result = await pool.query(
      'SELECT id, title, description, completed, created_at AS "createdAt" FROM tasks ORDER BY id DESC',
    )
    res.json(result.rows)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to fetch tasks' })
  }
})

app.post('/api/tasks', async (req, res) => {
  try {
    const { title, description } = req.body
    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Task title is required' })
    }

    if (!isDbReady()) {
      const task = {
        id: tasks.length + 1,
        title: title.trim(),
        description: typeof description === 'string' ? description.trim() : '',
        completed: false,
        createdAt: new Date().toISOString(),
      }
      tasks.push(task)
      return res.status(201).json(task)
    }

    const result = await pool.query(
      'INSERT INTO tasks (title, description) VALUES ($1, $2) RETURNING id, title, description, completed, created_at AS "createdAt"',
      [title.trim(), typeof description === 'string' ? description.trim() : ''],
    )

    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to create task' })
  }
})

app.patch('/api/tasks/:id', async (req, res) => {
  try {
    const { completed, title, description } = req.body

    if (!isDbReady()) {
      const task = tasks.find((item) => item.id === Number(req.params.id))
      if (!task) {
        return res.status(404).json({ error: 'Task not found' })
      }

      if (typeof completed !== 'undefined') {
        task.completed = completed
      }
      if (typeof title === 'string') {
        task.title = title.trim()
      }
      if (typeof description === 'string') {
        task.description = description.trim()
      }

      return res.json(task)
    }

    const updates = []
    const values = []

    if (typeof completed !== 'undefined') {
      updates.push(`completed = $${updates.length + 1}`)
      values.push(completed)
    }

    if (typeof title === 'string') {
      updates.push(`title = $${updates.length + 1}`)
      values.push(title.trim())
    }

    if (typeof description === 'string') {
      updates.push(`description = $${updates.length + 1}`)
      values.push(description.trim())
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid task update provided' })
    }

    values.push(req.params.id)
    const result = await pool.query(
      `UPDATE tasks SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING id, title, description, completed, created_at AS "createdAt"`,
      values,
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Task not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to update task' })
  }
})

app.delete('/api/tasks/:id', async (req, res) => {
  try {
    if (!isDbReady()) {
      const index = tasks.findIndex((item) => item.id === Number(req.params.id))
      if (index === -1) {
        return res.status(404).json({ error: 'Task not found' })
      }
      tasks.splice(index, 1)
      return res.status(204).send()
    }

    const result = await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id])

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Task not found' })
    }

    res.status(204).send()
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to delete task' })
  }
})

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`)
    })
  })
  .catch((error) => {
    console.error('Server startup failed', error)
    process.exit(1)
  })
