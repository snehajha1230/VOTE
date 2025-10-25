const mysql = require('mysql2/promise');
require('dotenv').config();

// MySQL database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'voter_management_system',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create MySQL connection pool
const pool = mysql.createPool(dbConfig);

// Test database connection
const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('MySQL database connected successfully');
    console.log('Database:', process.env.DB_NAME);
    connection.release();
  } catch (error) {
    console.error('❌ MySQL database connection failed:', error.message);
  }
};

testConnection();

// Initialize database tables
const initializeDatabase = async () => {
  try {
    const connection = await pool.getConnection();
    
    // Create Voter table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS Voter (
        VoterID INT AUTO_INCREMENT PRIMARY KEY,
        Name VARCHAR(255) NOT NULL,
        FatherOrSpouseName VARCHAR(255),
        DateOfBirth DATE NOT NULL,
        Age INT NOT NULL,
        Gender ENUM('Male', 'Female', 'Other') NOT NULL,
        Address TEXT NOT NULL,
        EPIC_Number VARCHAR(20) NOT NULL UNIQUE,
        CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CHECK (Age >= 18)
      )
    `);

    // Create OldVoterList table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS OldVoterList (
        OldVoterID INT AUTO_INCREMENT PRIMARY KEY,
        Name VARCHAR(255) NOT NULL,
        Age INT NOT NULL,
        Gender ENUM('Male', 'Female', 'Other') NOT NULL,
        EPIC_Number VARCHAR(20) NOT NULL UNIQUE,
        Address TEXT NOT NULL,
        Year INT NOT NULL,
        CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Candidate table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS Candidate (
        CandidateID INT AUTO_INCREMENT PRIMARY KEY,
        Name VARCHAR(255) NOT NULL,
        Party VARCHAR(255) NOT NULL,
        CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Vote table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS Vote (
        VoteID INT AUTO_INCREMENT PRIMARY KEY,
        Voter_EPIC VARCHAR(20) NOT NULL,
        CandidateID INT NOT NULL,
        Timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (Voter_EPIC) REFERENCES Voter(EPIC_Number),
        FOREIGN KEY (CandidateID) REFERENCES Candidate(CandidateID),
        UNIQUE KEY unique_voter (Voter_EPIC)
      )
    `);

    console.log('Database tables created successfully');

    // Insert sample voter data
    await connection.execute(`
      INSERT IGNORE INTO Voter (Name, FatherOrSpouseName, DateOfBirth, Age, Gender, Address, EPIC_Number) VALUES
      ('Rajesh Kumar', 'Suresh Kumar', '1990-05-15', 33, 'Male', '123 Main Street, Delhi', 'DL001234'),
      ('Priya Sharma', 'Ramesh Sharma', '1985-08-22', 38, 'Female', '456 Oak Avenue, Mumbai', 'MH005678'),
      ('Amit Patel', 'Vijay Patel', '1995-12-10', 28, 'Male', '789 Pine Road, Bangalore', 'KA009876'),
      ('Sunita Singh', 'Rajesh Singh', '1978-03-30', 45, 'Female', '321 Elm Street, Chennai', 'TN003456'),
      ('Rahul Verma', 'Anil Verma', '2000-07-18', 23, 'Male', '654 Maple Drive, Kolkata', 'WB007890'),
      ('Anjali Gupta', 'Sanjay Gupta', '1960-11-25', 63, 'Female', '987 Cedar Lane, Hyderabad', 'TS004321'),
      ('Vikram Joshi', 'Praveen Joshi', '1998-02-14', 25, 'Male', '147 Walnut Street, Pune', 'MH008765'),
      ('Neha Reddy', 'Kiran Reddy', '1972-09-08', 51, 'Female', '258 Birch Avenue, Ahmedabad', 'GJ002345')
    `);

    // Insert sample old voter data
    await connection.execute(`
      INSERT IGNORE INTO OldVoterList (Name, Age, Gender, EPIC_Number, Address, Year) VALUES
      ('Rajesh Kumar', 32, 'Male', 'DL001234', '123 Main Street, Delhi', 2023),
      ('Priya Sharma', 37, 'Female', 'MH005678', '456 Oak Avenue, Mumbai', 2023),
      ('Amit Patel', 27, 'Male', 'KA009876', '789 Pine Road, Bangalore', 2023),
      ('Sunita Singh', 44, 'Female', 'TN003456', '321 Elm Street, Chennai', 2023),
      ('Deepak Mishra', 40, 'Male', 'UP001122', '555 Oak Lane, Lucknow', 2023)
    `);

    console.log('Sample data inserted successfully');
    
    connection.release();
  } catch (error) {
    console.error('❌ Error initializing database:', error.message);
  }
};

// Initialize database on startup
initializeDatabase();

// Export database connection
module.exports = pool;