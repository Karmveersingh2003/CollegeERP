require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');

const app = express();

connectDB();

app.use(helmet());
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(morgan('dev'));
app.use(express.json());

// Routes
app.use('/api/auth',       require('./routes/auth.routes'));
app.use('/api/colleges',   require('./routes/college.routes'));
app.use('/api/sessions',   require('./routes/session.routes'));
app.use('/api/classes',    require('./routes/class.routes'));
app.use('/api/departments',require('./routes/department.routes'));
app.use('/api/employees',  require('./routes/employee.routes'));
app.use('/api/students',   require('./routes/student.routes'));
app.use('/api/transport',  require('./routes/transport.routes'));
app.use('/api/fees',       require('./routes/fee.routes'));
app.use('/api/payments',   require('./routes/payment.routes'));

// Centralized error handler
app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  res.status(status).json({ success: false, message: err.message || 'Server Error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
