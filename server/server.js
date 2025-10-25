const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Mount reports routes
app.use('/api/reports', require('./routes/reports'));

// Database connection
const db = require('./config/database');

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username } = req.body;

    console.log('Login attempt for EPIC:', username);

    if (!username) {
      return res.status(400).json({ error: 'EPIC number is required' });
    }

    const [voters] = await db.execute('SELECT * FROM Voter WHERE EPIC_Number = ?', [username]);
    const voter = voters[0];

    console.log('Found voter:', voter ? 'Yes' : 'No');

    if (!voter) {
      return res.status(401).json({ error: 'Invalid EPIC number. Try: DL001234, MH005678, etc.' });
    }

    const token = 'demo_token_' + Date.now();

    res.json({
      message: 'Login successful!',
      token,
      user: {
        id: voter.VoterID,
        epicNumber: voter.EPIC_Number,
        name: voter.Name,
        age: voter.Age,
        gender: voter.Gender,
        address: voter.Address
      }
    });

    console.log('Login successful for:', voter.Name);
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Get all voters
app.get('/api/voters', async (req, res) => {
  try {
    const [voters] = await db.execute('SELECT * FROM Voter ORDER BY Name');
    res.json({ voters, count: voters.length });
  } catch (error) {
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Add new voter
app.post('/api/voters', async (req, res) => {
  try {
    const { 
      name, 
      fatherOrSpouseName, 
      dateOfBirth, 
      gender, 
      address, 
      epicNumber
    } = req.body;

    // Validation
    if (!name || !dateOfBirth || !gender || !address || !epicNumber) {
      return res.status(400).json({ error: 'Please fill all required fields' });
    }

    // Calculate age
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    if (age < 18) {
      return res.status(400).json({ error: 'Voter must be at least 18 years old' });
    }

    // Check if EPIC number already exists
    const [existingVoters] = await db.execute('SELECT VoterID FROM Voter WHERE EPIC_Number = ?', [epicNumber]);

    if (existingVoters.length > 0) {
      return res.status(400).json({ error: 'Voter with this EPIC number already exists' });
    }

    // Insert new voter
    const [result] = await db.execute(
      `INSERT INTO Voter (Name, FatherOrSpouseName, DateOfBirth, Age, Gender, Address, EPIC_Number) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, fatherOrSpouseName || null, dateOfBirth, age, gender, address, epicNumber]
    );

    res.status(201).json({
      message: 'Voter added successfully',
      voter: {
        id: result.insertId,
        name,
        fatherOrSpouseName,
        dateOfBirth,
        age,
        gender,
        address,
        epicNumber
      }
    });

    console.log('New voter added:', name);
    
  } catch (error) {
    console.error('❌ Add voter error:', error);
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Delete voter
app.delete('/api/voters/:epic', async (req, res) => {
  try {
    const { epic } = req.params;

    const [result] = await db.execute('DELETE FROM Voter WHERE EPIC_Number = ?', [epic]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Voter not found' });
    }

    res.json({ message: 'Voter deleted successfully' });
    console.log('Voter deleted:', epic);
    
  } catch (error) {
    console.error('❌ Delete voter error:', error);
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Dashboard stats endpoint
app.get('/api/dashboard-stats', async (req, res) => {
  try {
    const [voters] = await db.execute('SELECT COUNT(*) as totalVoters FROM Voter');
    
    res.json({
      totalVoters: voters[0].totalVoters
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Test database connection endpoint
app.get('/api/test-db', async (req, res) => {
  try {
    const [voters] = await db.execute('SELECT COUNT(*) as voterCount FROM Voter');
    
    res.json({
      message: 'Database connection successful!',
      voterCount: voters[0].voterCount,
      database: 'MySQL',
      file: process.env.DB_NAME
    });
  } catch (error) {
    console.error('Database test error:', error);
    res.status(500).json({ error: 'Database connection failed: ' + error.message });
  }
});

// Mount voter routes
app.use('/api/voters', require('./routes/voters'));

// Mount auth routes
app.use('/api/auth', require('./routes/auth'));

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Database: MySQL (${process.env.DB_NAME})`);
  console.log(`API available at: http://localhost:${PORT}/api`);
  console.log(`Reports available at: http://localhost:${PORT}/api/reports/dashboard-stats`);
  console.log(`Sample EPIC numbers: DL001234, MH005678, KA009876`);
});