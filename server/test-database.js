const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Connect to database
const dbPath = path.join(__dirname, 'database', 'voter_management.db');
const db = new sqlite3.Database(dbPath);

console.log(' Testing Database Operations...\n');

// Test 1: Check current voters
console.log('1️⃣ Current voters in database:');
db.all('SELECT VoterID, Name, EPIC_Number FROM Voter ORDER BY Name', (err, rows) => {
  if (err) {
    console.error(' Error:', err.message);
  } else {
    console.log(`   Found ${rows.length} voters:`);
    rows.forEach(voter => {
      console.log(`   - ${voter.Name} (${voter.EPIC_Number})`);
    });
  }
});

// Test 2: Add a test voter
console.log('\n2️⃣ Adding test voter...');
const testVoter = {
  name: 'Test User',
  fatherOrSpouseName: 'Test Father',
  dateOfBirth: '1990-01-01',
  gender: 'Male',
  address: 'Test Address, Test City',
  epicNumber: 'TEST123456'
};

// Calculate age
const birthDate = new Date(testVoter.dateOfBirth);
const today = new Date();
let age = today.getFullYear() - birthDate.getFullYear();
const monthDiff = today.getMonth() - birthDate.getMonth();
if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
  age--;
}

db.run(
  'INSERT INTO Voter (Name, FatherOrSpouseName, DateOfBirth, Age, Gender, Address, EPIC_Number) VALUES (?, ?, ?, ?, ?, ?, ?)',
  [testVoter.name, testVoter.fatherOrSpouseName, testVoter.dateOfBirth, age, testVoter.gender, testVoter.address, testVoter.epicNumber],
  function(err) {
    if (err) {
      console.log('    Test voter already exists or error:', err.message);
    } else {
      console.log(`    Test voter added with ID: ${this.lastID}`);
    }
  }
);

// Test 3: Verify test voter was added
setTimeout(() => {
  console.log('\n3️⃣ Verifying test voter was added...');
  db.get('SELECT * FROM Voter WHERE EPIC_Number = ?', [testVoter.epicNumber], (err, row) => {
    if (err) {
      console.error('    Error:', err.message);
    } else if (row) {
      console.log(`   Test voter found: ${row.Name} (${row.EPIC_Number})`);
    } else {
      console.log('    Test voter not found');
    }
  });
}, 1000);

// Test 4: Delete test voter
setTimeout(() => {
  console.log('\n Deleting test voter...');
  db.run('DELETE FROM Voter WHERE EPIC_Number = ?', [testVoter.epicNumber], function(err) {
    if (err) {
      console.error('    Error:', err.message);
    } else if (this.changes > 0) {
      console.log(`   Test voter deleted successfully`);
    } else {
      console.log('    No voter found to delete');
    }
  });
}, 2000);

// Test 5: Final count
setTimeout(() => {
  console.log('\n Final voter count...');
  db.get('SELECT COUNT(*) as count FROM Voter', (err, row) => {
    if (err) {
      console.error('    Error:', err.message);
    } else {
      console.log(`   Total voters in database: ${row.count}`);
    }
    
    console.log('\nDatabase operations test completed!');
    console.log('Database file location:', dbPath);
    console.log('You can now use the frontend to add/delete voters and they will persist in the database.');
    
    db.close();
  });
}, 3000);
