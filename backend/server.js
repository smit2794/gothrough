require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'GoThrough API is running'
  });
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

app.get('/api/ping', (req, res) => {
  res.json({ message: 'pong' });
});

const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

const userRoutes = require('./routes/user');
app.use('/api/user', userRoutes);

const bookingRoutes = require('./routes/booking');
app.use('/api/booking', bookingRoutes);

const busRoutes = require('./routes/bus');
app.use('/api/bus', busRoutes);

const notificationRoutes = require('./routes/notification');
app.use('/api/notification', notificationRoutes);

const mapsRoutes = require('./routes/maps');
app.use('/api/maps', mapsRoutes);

const savedReceiverRoutes = require('./routes/savedReceiver');
app.use('/api/saved-receiver', savedReceiverRoutes);

const issueRoutes = require('./routes/issue');
app.use('/api/issue', issueRoutes);

const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes);

const complaintRoutes = require('./routes/complaint');
app.use('/api/complaint', complaintRoutes);

const joinRequestRoutes = require('./routes/joinRequest');
app.use('/api/join-request', joinRequestRoutes);

const walletRoutes = require('./routes/wallet');
app.use('/api/wallet', walletRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));