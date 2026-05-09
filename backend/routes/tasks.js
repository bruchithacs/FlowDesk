const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth'); // Uses the middleware above
const Task = require('../models/Task');

// @route   GET /api/tasks
// @desc    Get all active tasks for the logged-in user
router.get('/', auth, async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user.id, archived: false }).sort({ date: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/tasks/archive
// @desc    Get archived tasks
router.get('/archive', auth, async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user.id, archived: true }).sort({ date: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/tasks
// @desc    Create a task
router.post('/', auth, async (req, res) => {
  try {
    const newTask = new Task({
      title: req.body.title,
      sub: req.body.sub,
      tag: req.body.tag,
      user: req.user.id // Saves task under the logged-in user's ID
    });
    const task = await newTask.save();
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PATCH /api/tasks/:id
// @desc    Update/Archive/Complete task
// Update/Archive/Complete task
router.patch('/:id', auth, async (req, res) => {
  try {
    // 1. Find the task first
    let task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // 2. Ensure user owns the task
    if (task.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    // 3. Perform update
    task = await Task.findByIdAndUpdate(
      req.params.id, 
      { $set: req.body }, 
      { new: true }
    );
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   DELETE /api/tasks/:id
// @desc    Permanent delete
router.delete('/:id', auth, async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: 'Task removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;