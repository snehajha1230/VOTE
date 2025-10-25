const connection = require('../config/database');
const fs = require('fs');
const path = require('path');

// Calculate age from date of birth
const calculateAge = (dob) => {
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

// Helper function to append voter to db.sql file
const appendVoterToSQL = (voterData) => {
  try {
    const sqlFilePath = path.join(__dirname, '..', 'models', 'db.sql');
    const insertStatement = `INSERT INTO Voter (Name, FatherOrSpouseName, DateOfBirth, Age, Gender, Address, EPIC_Number) VALUES ('${voterData.name}', '${voterData.fatherOrSpouseName || ''}', '${voterData.dateOfBirth}', ${voterData.age}, '${voterData.gender}', '${voterData.address}', '${voterData.epicNumber}');\n`;
    
    fs.appendFileSync(sqlFilePath, insertStatement);
    console.log('✅ Voter added to db.sql file');
  } catch (error) {
    console.error('❌ Error writing to db.sql:', error);
  }
};

// Helper function to remove voter from db.sql file
const removeVoterFromSQL = (epicNumber) => {
  try {
    const sqlFilePath = path.join(__dirname, '..', 'models', 'db.sql');
    let content = fs.readFileSync(sqlFilePath, 'utf8');
    
    // Remove the line containing the voter with this EPIC number
    const lines = content.split('\n');
    const filteredLines = lines.filter(line => 
      !line.includes(`'${epicNumber}'`) || !line.includes('INSERT INTO Voter')
    );
    
    fs.writeFileSync(sqlFilePath, filteredLines.join('\n'));
    console.log('✅ Voter removed from db.sql file');
  } catch (error) {
    console.error('❌ Error removing from db.sql:', error);
  }
};

// Get all voters
exports.getAllVoters = async (req, res) => {
  try {
    const [voters] = await connection.execute('SELECT * FROM Voter ORDER BY Name');
    res.json({ voters, count: voters.length });
  } catch (error) {
    console.error('Get all voters error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Search voter by EPIC number
exports.searchByEPIC = async (req, res) => {
  try {
    const { epic } = req.params;

    const [voters] = await connection.execute('SELECT * FROM Voter WHERE EPIC_Number = ?', [epic]);

    if (voters.length === 0) {
      return res.status(404).json({ error: 'Voter not found' });
    }

    res.json({ voter: voters[0] });
  } catch (error) {
    console.error('Search by EPIC error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Search voters by name (wildcard search)
exports.searchByName = async (req, res) => {
  try {
    const { name } = req.query;

    if (!name) {
      return res.status(400).json({ error: 'Name parameter is required' });
    }

    const [voters] = await connection.execute('SELECT * FROM Voter WHERE Name LIKE ?', [`%${name}%`]);

    res.json({ voters, count: voters.length });
  } catch (error) {
    console.error('Search by name error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Advanced search with multiple filters
exports.advancedSearch = async (req, res) => {
  try {
    const { name, epic, gender, minAge, maxAge, address } = req.query;

    let query = `SELECT * FROM Voter WHERE 1=1`;
    const params = [];

    if (name) {
      query += ' AND Name LIKE ?';
      params.push(`%${name}%`);
    }

    if (epic) {
      query += ' AND EPIC_Number LIKE ?';
      params.push(`%${epic}%`);
    }

    if (gender) {
      query += ' AND Gender = ?';
      params.push(gender);
    }

    if (minAge) {
      query += ' AND Age >= ?';
      params.push(parseInt(minAge));
    }

    if (maxAge) {
      query += ' AND Age <= ?';
      params.push(parseInt(maxAge));
    }

    if (address) {
      query += ' AND Address LIKE ?';
      params.push(`%${address}%`);
    }

    query += ' ORDER BY Name';

    const [voters] = await connection.execute(query, params);
    res.json({ voters, count: voters.length });
  } catch (error) {
    console.error('Advanced search error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Add new voter
exports.addVoter = async (req, res) => {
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
    const age = calculateAge(dateOfBirth);
    
    if (age < 18) {
      return res.status(400).json({ error: 'Voter must be at least 18 years old' });
    }

    // Check if EPIC number already exists
    const [existingVoters] = await connection.execute('SELECT VoterID FROM Voter WHERE EPIC_Number = ?', [epicNumber]);

    if (existingVoters.length > 0) {
      return res.status(400).json({ error: 'Voter with this EPIC number already exists' });
    }

    // Insert new voter
    const [result] = await connection.execute(
      `INSERT INTO Voter (Name, FatherOrSpouseName, DateOfBirth, Age, Gender, Address, EPIC_Number) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, fatherOrSpouseName || null, dateOfBirth, age, gender, address, epicNumber]
    );

    // Also add to db.sql file
    appendVoterToSQL({
      name,
      fatherOrSpouseName: fatherOrSpouseName || '',
      dateOfBirth,
      age,
      gender,
      address,
      epicNumber
    });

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
  } catch (error) {
    console.error('Add voter error:', error);
    res.status(500).json({ error: 'Server error while adding voter' });
  }
};

// Update voter details
exports.updateVoter = async (req, res) => {
  try {
    const { epic } = req.params;
    const updates = req.body;

    // Build dynamic update query
    const updateFields = [];
    const params = [];

    Object.keys(updates).forEach(key => {
      if (['name', 'fatherOrSpouseName', 'dateOfBirth', 'gender', 'address'].includes(key)) {
        updateFields.push(`${key} = ?`);
        params.push(updates[key]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    // If date of birth is updated, recalculate age
    if (updates.dateOfBirth) {
      const age = calculateAge(updates.dateOfBirth);
      updateFields.push('Age = ?');
      params.push(age);
    }

    params.push(epic);

    const [result] = await connection.execute(
      `UPDATE Voter SET ${updateFields.join(', ')}, UpdatedAt = CURRENT_TIMESTAMP WHERE EPIC_Number = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Voter not found' });
    }

    res.json({ message: 'Voter updated successfully' });
  } catch (error) {
    console.error('Update voter error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete voter
exports.deleteVoter = async (req, res) => {
  try {
    const { epic } = req.params;

    const [result] = await connection.execute('DELETE FROM Voter WHERE EPIC_Number = ?', [epic]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Voter not found' });
    }

    // Also remove from db.sql file
    removeVoterFromSQL(epic);

    res.json({ message: 'Voter deleted successfully' });
  } catch (error) {
    console.error('Delete voter error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Generate printable voter list
exports.generateVoterList = async (req, res) => {
  try {
    const [voters] = await connection.execute('SELECT * FROM Voter ORDER BY Name');

    res.json({ 
      voters, 
      count: voters.length,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Generate voter list error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};