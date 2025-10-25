const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupDatabase() {
  let connection;
  
  try {
    console.log('🔄 Setting up database...');
    
    // Connect to MySQL server (without specifying database)
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
    });

    console.log('✅ Connected to MySQL server');

    // Create database if it doesn't exist
    await connection.execute(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'voter_management_system'}`);
    console.log('✅ Database created/verified');

    // Use the database
    await connection.execute(`USE ${process.env.DB_NAME || 'voter_management_system'}`);
    console.log('✅ Using database');

    // Read and execute the SQL file
    const fs = require('fs');
    const path = require('path');
    const sqlFile = fs.readFileSync(path.join(__dirname, 'models', 'db.sql'), 'utf8');
    
    // Split SQL file into individual statements
    const statements = sqlFile
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    // Execute each statement
    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await connection.execute(statement);
          console.log('✅ Executed SQL statement');
        } catch (error) {
          if (!error.message.includes('already exists')) {
            console.log('⚠️ SQL statement skipped (already exists or error):', error.message);
          }
        }
      }
    }

    console.log('✅ Database setup completed successfully!');
    console.log('📊 You can now start your server and the database will persist data.');

  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    console.log('\n🔧 Troubleshooting tips:');
    console.log('1. Make sure MySQL server is running');
    console.log('2. Check your database credentials in .env file');
    console.log('3. Make sure MySQL user has proper permissions');
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run the setup
setupDatabase();
