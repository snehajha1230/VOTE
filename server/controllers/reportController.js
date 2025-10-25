const mysql = require('mysql2/promise');

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'voter_management_system'
};

// Dashboard stats with only available data
exports.dashboardStats = async (req, res) => {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    
    // Total active voters
    const [totalVoters] = await connection.execute(
      'SELECT COUNT(*) as total FROM Voter WHERE Status = "Active"'
    );

    // Gender distribution
    const [genderDistribution] = await connection.execute(
      `SELECT Gender, COUNT(*) as count 
       FROM Voter 
       WHERE Status = "Active" 
       GROUP BY Gender`
    );

    // Age distribution for charts - SIMPLIFIED to avoid GROUP BY issues
    const [ageDistribution] = await connection.execute(
      `SELECT '18-25' as age_group, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 18 AND 25
       UNION ALL
       SELECT '26-40' as age_group, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 26 AND 40
       UNION ALL
       SELECT '41-60' as age_group, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 41 AND 60
       UNION ALL
       SELECT '60+' as age_group, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age > 60`
    );

    // Detailed age data for bar chart - SIMPLIFIED
    const [detailedAgeData] = await connection.execute(
      `SELECT '18-22' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 18 AND 22
       UNION ALL
       SELECT '23-27' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 23 AND 27
       UNION ALL
       SELECT '28-32' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 28 AND 32
       UNION ALL
       SELECT '33-37' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 33 AND 37
       UNION ALL
       SELECT '38-42' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 38 AND 42
       UNION ALL
       SELECT '43-47' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 43 AND 47
       UNION ALL
       SELECT '48-52' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 48 AND 52
       UNION ALL
       SELECT '53-57' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 53 AND 57
       UNION ALL
       SELECT '58-62' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 58 AND 62
       UNION ALL
       SELECT '63+' as age_range, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age > 62`
    );


    // Voter registration trend (by month)
    const [registrationTrend] = await connection.execute(
      `SELECT 
        DATE_FORMAT(CreatedAt, '%Y-%m') as month,
        COUNT(*) as new_registrations
       FROM Voter 
       WHERE Status = "Active"
       GROUP BY DATE_FORMAT(CreatedAt, '%Y-%m')
       ORDER BY month DESC
       LIMIT 12`
    );

    // Status distribution
    const [statusDistribution] = await connection.execute(
      `SELECT Status, COUNT(*) as count 
       FROM Voter 
       GROUP BY Status`
    );

    // Age statistics by gender
    const [ageByGender] = await connection.execute(
      `SELECT 
        Gender,
        AVG(Age) as average_age,
        MIN(Age) as min_age,
        MAX(Age) as max_age,
        COUNT(*) as count
       FROM Voter 
       WHERE Status = "Active"
       GROUP BY Gender`
    );

    res.json({
      totalVoters: totalVoters[0].total,
      genderDistribution,
      ageDistribution,
      detailedAgeData,
      registrationTrend: registrationTrend.reverse(), // Reverse to show chronological order
      statusDistribution,
      ageByGender
    });
  } catch (error) {
    console.error('❌ Dashboard stats error:', error);
    res.status(500).json({ 
      error: 'Server error in dashboard stats',
      details: error.message
    });
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

    // Senior citizens (age 60+)
exports.seniorCitizens = async (req, res) => {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    const [voters] = await connection.execute(
      `SELECT * FROM Voter WHERE Age >= 60 AND Status = "Active" ORDER BY Age DESC`
    );
    res.json({ seniorCitizens: voters, count: voters.length });
  } catch (error) {
    console.error('❌ Senior citizens error:', error);
    res.status(500).json({ 
      error: 'Server error in senior citizens',
      details: error.message
    });
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

// Get voter demographics for advanced charts
exports.voterDemographics = async (req, res) => {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    
    // Age distribution by gender for combined chart - SIMPLIFIED
    const [ageGenderData] = await connection.execute(
      `SELECT '18-25' as age_group, 'Male' as Gender, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 18 AND 25 AND Gender = 'Male'
       UNION ALL
       SELECT '18-25' as age_group, 'Female' as Gender, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 18 AND 25 AND Gender = 'Female'
       UNION ALL
       SELECT '26-40' as age_group, 'Male' as Gender, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 26 AND 40 AND Gender = 'Male'
       UNION ALL
       SELECT '26-40' as age_group, 'Female' as Gender, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 26 AND 40 AND Gender = 'Female'
       UNION ALL
       SELECT '41-60' as age_group, 'Male' as Gender, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 41 AND 60 AND Gender = 'Male'
       UNION ALL
       SELECT '41-60' as age_group, 'Female' as Gender, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age BETWEEN 41 AND 60 AND Gender = 'Female'
       UNION ALL
       SELECT '60+' as age_group, 'Male' as Gender, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age > 60 AND Gender = 'Male'
       UNION ALL
       SELECT '60+' as age_group, 'Female' as Gender, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Age > 60 AND Gender = 'Female'`
    );

    // Voters by city (extracted from address) - SIMPLIFIED
    const [votersByCity] = await connection.execute(
      `SELECT 'Delhi' as city, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Address LIKE '%Delhi%'
       UNION ALL
       SELECT 'Mumbai' as city, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Address LIKE '%Mumbai%'
       UNION ALL
       SELECT 'Bangalore' as city, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Address LIKE '%Bangalore%'
       UNION ALL
       SELECT 'Chennai' as city, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Address LIKE '%Chennai%'
       UNION ALL
       SELECT 'Kolkata' as city, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Address LIKE '%Kolkata%'
       UNION ALL
       SELECT 'Hyderabad' as city, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Address LIKE '%Hyderabad%'
       UNION ALL
       SELECT 'Pune' as city, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Address LIKE '%Pune%'
       UNION ALL
       SELECT 'Ahmedabad' as city, COUNT(*) as count FROM Voter WHERE Status = "Active" AND Address LIKE '%Ahmedabad%'
       UNION ALL
       SELECT 'Other Cities' as city, COUNT(*) as count FROM Voter WHERE Status = "Active" AND 
         Address NOT LIKE '%Delhi%' AND Address NOT LIKE '%Mumbai%' AND Address NOT LIKE '%Bangalore%' 
         AND Address NOT LIKE '%Chennai%' AND Address NOT LIKE '%Kolkata%' AND Address NOT LIKE '%Hyderabad%'
         AND Address NOT LIKE '%Pune%' AND Address NOT LIKE '%Ahmedabad%'`
    );

    res.json({
      ageGenderData,
      votersByCity
    });
  } catch (error) {
    console.error('❌ Voter demographics error:', error);
    res.status(500).json({ 
      error: 'Server error in voter demographics',
      details: error.message
    });
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};