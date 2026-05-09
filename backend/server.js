const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/auth', require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks')); 
// Ensure this path matches your frontend axios calls
app.use('/api/focus', require('./routes/focus'));

// Basic Route for testing
app.get('/', (req, res) => res.send('Flowdesk API is running...'));

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ Connection Error:', err));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🚀 Server spinning on port ${PORT}`));