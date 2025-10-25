-- 1. DATABASE CREATION
CREATE DATABASE IF NOT EXISTS voter_management_system;
USE voter_management_system;

-- 2. TABLE CREATION QUERIES

-- Voter Table (Updated structure)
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
);

-- OldVoterList Table
CREATE TABLE IF NOT EXISTS OldVoterList (
    OldVoterID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(255) NOT NULL,
    Age INT NOT NULL,
    Gender ENUM('Male', 'Female', 'Other') NOT NULL,
    EPIC_Number VARCHAR(20) NOT NULL UNIQUE,
    Address TEXT NOT NULL,
    Year INT NOT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Candidate Table (Optional)
CREATE TABLE IF NOT EXISTS Candidate (
    CandidateID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(255) NOT NULL,
    Party VARCHAR(255) NOT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vote Table (Optional)
CREATE TABLE IF NOT EXISTS Vote (
    VoteID INT AUTO_INCREMENT PRIMARY KEY,
    Voter_EPIC VARCHAR(20) NOT NULL,
    CandidateID INT NOT NULL,
    Timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Voter_EPIC) REFERENCES Voter(EPIC_Number),
    FOREIGN KEY (CandidateID) REFERENCES Candidate(CandidateID),
    UNIQUE KEY unique_voter (Voter_EPIC)
);

-- 3. INSERT QUERIES (Sample Data)

-- Insert sample voters
INSERT IGNORE INTO Voter (Name, FatherOrSpouseName, DateOfBirth, Age, Gender, Address, EPIC_Number) VALUES
('Rajesh Kumar', 'Suresh Kumar', '1990-05-15', 33, 'Male', '123 Main Street, Delhi', 'DL001234'),
('Priya Sharma', 'Ramesh Sharma', '1985-08-22', 38, 'Female', '456 Oak Avenue, Mumbai', 'MH005678'),
('Amit Patel', 'Vijay Patel', '1995-12-10', 28, 'Male', '789 Pine Road, Bangalore', 'KA009876'),
('Sunita Singh', 'Rajesh Singh', '1978-03-30', 45, 'Female', '321 Elm Street, Chennai', 'TN003456'),
('Rahul Verma', 'Anil Verma', '2000-07-18', 23, 'Male', '654 Maple Drive, Kolkata', 'WB007890'),
('Anjali Gupta', 'Sanjay Gupta', '1960-11-25', 63, 'Female', '987 Cedar Lane, Hyderabad', 'TS004321'),
('Vikram Joshi', 'Praveen Joshi', '1998-02-14', 25, 'Male', '147 Walnut Street, Pune', 'MH008765'),
('Neha Reddy', 'Kiran Reddy', '1972-09-08', 51, 'Female', '258 Birch Avenue, Ahmedabad', 'GJ002345');

-- Insert sample old voter data
INSERT IGNORE INTO OldVoterList (Name, Age, Gender, EPIC_Number, Address, Year) VALUES
('Rajesh Kumar', 32, 'Male', 'DL001234', '123 Main Street, Delhi', 2023),
('Priya Sharma', 37, 'Female', 'MH005678', '456 Oak Avenue, Mumbai', 2023),
('Amit Patel', 27, 'Male', 'KA009876', '789 Pine Road, Bangalore', 2023),
('Sunita Singh', 44, 'Female', 'TN003456', '321 Elm Street, Chennai', 2023),
('Deepak Mishra', 40, 'Male', 'UP001122', '555 Oak Lane, Lucknow', 2023);

INSERT INTO Voter (Name, FatherOrSpouseName, DateOfBirth, Age, Gender, Address, EPIC_Number) VALUES ('Test User', 'Test Father', '1995-01-01', 29, 'Male', 'Test Address', 'TEST123');

