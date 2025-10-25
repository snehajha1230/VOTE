const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const connection = require('../config/database');

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '30d' });
};

// Login
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Please provide username and password' });
    }

    // Check if user exists (using EPICNumber as username)
    const [users] = await connection.execute(
      'SELECT * FROM Voter WHERE EPICNumber = ?',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.Password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if user is active
    if (user.Status !== 'Active') {
      return res.status(401).json({ error: 'Account is not active' });
    }

    const token = generateToken(user.VoterID);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.VoterID,
        epicNumber: user.EPICNumber,
        name: user.Name,
        age: user.Age,
        gender: user.Gender,
        email: user.Email,
        phone: user.Phone,
        address: user.Address,
        status: user.Status
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
};

// Signup
exports.signup = async (req, res) => {
  try {
    const { name, username, age, gender, address, phone, email, password } = req.body;

    // Validation
    if (!name || !username || !age || !gender || !address || !password) {
      return res.status(400).json({ error: 'Please fill all required fields' });
    }

    if (age < 18) {
      return res.status(400).json({ error: 'You must be at least 18 years old to register' });
    }

    // Check if user already exists
    const [existingUsers] = await connection.execute(
      'SELECT VoterID FROM Voter WHERE EPICNumber = ?',
      [username]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'Voter with this EPIC number already exists' });
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Insert new voter
    const [result] = await connection.execute(
      `INSERT INTO Voter (EPICNumber, Name, Age, Gender, Address, Phone, Email, Password, IsFirstTime) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [username, name, age, gender, address, phone || null, email || null, hashedPassword, true]
    );

    const token = generateToken(result.insertId);

    res.status(201).json({
      message: 'Voter registered successfully',
      token,
      user: {
        id: result.insertId,
        epicNumber: username,
        name,
        age,
        gender,
        email,
        phone,
        address
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
};

// Get current user
exports.getMe = async (req, res) => {
  try {
    res.json({ user: req.user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};