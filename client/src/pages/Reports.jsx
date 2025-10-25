import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { voterAPI } from '../services/api';
import {
  BarChart, Bar, PieChart, Pie, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Cell, ComposedChart
} from 'recharts';

const Reports = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [voters, setVoters] = useState([]);
  const [reports, setReports] = useState({});
  const [loading, setLoading] = useState(true);

  // Colors for charts
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];
  const GENDER_COLORS = {
    'Male': '#0088FE',
    'Female': '#FF69B4',
    'Other': '#8884D8'
  };

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
      loadVoters();
    } else {
      navigate('/login');
    }
  }, [navigate]);

  const loadVoters = async () => {
    setLoading(true);
    try {
      const response = await voterAPI.getAll();
      setVoters(response.data.voters);
      processVoterData(response.data.voters);
    } catch (error) {
      console.error('Error loading voters:', error);
      toast.error('Failed to load voter data');
    } finally {
      setLoading(false);
    }
  };

  const processVoterData = (voterData) => {
    // Process voter data to generate reports
    const processedReports = {
      totalVoters: voterData.length,
      genderDistribution: getGenderDistribution(voterData),
      ageDistribution: getAgeDistribution(voterData),
      detailedAgeData: getDetailedAgeData(voterData),
      ageByGender: getAgeByGender(voterData)
    };
    
    setReports(processedReports);
  };

  const getGenderDistribution = (voters) => {
    const genderCount = {};
    voters.forEach(voter => {
      genderCount[voter.Gender] = (genderCount[voter.Gender] || 0) + 1;
    });
    
    return Object.entries(genderCount).map(([gender, count]) => ({
      Gender: gender,
      count: count
    }));
  };

  const getAgeDistribution = (voters) => {
    const ageGroups = {
      '18-25': 0,
      '26-35': 0,
      '36-45': 0,
      '46-55': 0,
      '56-65': 0,
      '65+': 0
    };
    
    voters.forEach(voter => {
      const age = voter.Age;
      if (age >= 18 && age <= 25) ageGroups['18-25']++;
      else if (age >= 26 && age <= 35) ageGroups['26-35']++;
      else if (age >= 36 && age <= 45) ageGroups['36-45']++;
      else if (age >= 46 && age <= 55) ageGroups['46-55']++;
      else if (age >= 56 && age <= 65) ageGroups['56-65']++;
      else if (age > 65) ageGroups['65+']++;
    });
    
    return Object.entries(ageGroups).map(([age_group, count]) => ({
      age_group,
      count
    }));
  };

  const getDetailedAgeData = (voters) => {
    const ageRanges = {};
    voters.forEach(voter => {
      const age = voter.Age;
      const range = `${Math.floor(age/5)*5}-${Math.floor(age/5)*5 + 4}`;
      ageRanges[range] = (ageRanges[range] || 0) + 1;
    });
    
    return Object.entries(ageRanges).map(([age_range, count]) => ({
      age_range,
      count
    }));
  };

  const getAgeByGender = (voters) => {
    const genderStats = {};
    
    voters.forEach(voter => {
      if (!genderStats[voter.Gender]) {
        genderStats[voter.Gender] = {
          count: 0,
          ages: []
        };
      }
      genderStats[voter.Gender].count++;
      genderStats[voter.Gender].ages.push(voter.Age);
    });
    
    return Object.entries(genderStats).map(([gender, stats]) => ({
      Gender: gender,
      count: stats.count,
      average_age: stats.ages.reduce((a, b) => a + b, 0) / stats.ages.length,
      min_age: Math.min(...stats.ages),
      max_age: Math.max(...stats.ages)
    }));
  };

  const getSeniorCitizens = () => {
    return voters.filter(voter => voter.Age >= 60);
  };

  const getAgeGenderStackedData = () => {
    const ageGroups = ['18-25', '26-35', '36-45', '46-55', '56-65', '65+'];
    const genderCounts = { Male: {}, Female: {}, Other: {} };
    
    // Initialize counts
    ageGroups.forEach(group => {
      genderCounts.Male[group] = 0;
      genderCounts.Female[group] = 0;
      genderCounts.Other[group] = 0;
    });
    
    // Count voters by age group and gender
    voters.forEach(voter => {
      const age = voter.Age;
      let ageGroup;
      if (age >= 18 && age <= 25) ageGroup = '18-25';
      else if (age >= 26 && age <= 35) ageGroup = '26-35';
      else if (age >= 36 && age <= 45) ageGroup = '36-45';
      else if (age >= 46 && age <= 55) ageGroup = '46-55';
      else if (age >= 56 && age <= 65) ageGroup = '56-65';
      else if (age > 65) ageGroup = '65+';
      
      if (ageGroup && genderCounts[voter.Gender]) {
        genderCounts[voter.Gender][ageGroup]++;
      }
    });
    
    return ageGroups.map(ageGroup => ({
      age_group: ageGroup,
      Male: genderCounts.Male[ageGroup],
      Female: genderCounts.Female[ageGroup],
      Other: genderCounts.Other[ageGroup]
    }));
  };

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-300 rounded shadow-lg">
          <p className="font-semibold">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };


  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-lg border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <div className="bg-purple-600 p-2 rounded-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
            <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                  Reports & Analytics
                </h1>
                <p className="text-gray-600 text-sm mt-1">Welcome back, {user.name}!</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/manage-voters')}
                className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-2.5 rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-200 text-sm font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                Manage Voters
              </button>
            <button
              onClick={() => navigate('/')}
                className="bg-gradient-to-r from-gray-500 to-gray-600 text-white px-6 py-2.5 rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all duration-200 text-sm font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              Back to Home
            </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-blue-500 hover:shadow-2xl transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Voters</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{reports.totalVoters || 0}</p>
                  <p className="text-sm text-gray-500">Active registered voters</p>
                </div>
                <div className="bg-blue-100 p-3 rounded-full">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>
            </div>
            
            {reports.genderDistribution?.map(item => (
              <div key={item.Gender} className={`bg-white rounded-2xl shadow-xl p-6 border-l-4 hover:shadow-2xl transition-all duration-300 ${
                item.Gender === 'Male' ? 'border-blue-500' :
                item.Gender === 'Female' ? 'border-pink-500' :
                'border-purple-500'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{item.Gender} Voters</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{item.count}</p>
                    <p className="text-sm text-gray-500">
                  {reports.totalVoters ? ((item.count / reports.totalVoters) * 100).toFixed(1) : 0}% of total
                </p>
                  </div>
                  <div className={`p-3 rounded-full ${
                    item.Gender === 'Male' ? 'bg-blue-100' :
                    item.Gender === 'Female' ? 'bg-pink-100' :
                    'bg-purple-100'
                  }`}>
                    <svg className={`w-6 h-6 ${
                      item.Gender === 'Male' ? 'text-blue-600' :
                      item.Gender === 'Female' ? 'text-pink-600' :
                      'text-purple-600'
                    }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Enhanced Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Enhanced Gender Distribution Pie Chart */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Gender Distribution</h3>
                <div className="bg-blue-100 p-2 rounded-full">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>
              {reports.genderDistribution && reports.genderDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={350}>
                  <PieChart>
                    <Pie
                      data={reports.genderDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}\n${(percent * 100).toFixed(1)}%`}
                      outerRadius={100}
                      innerRadius={30}
                      fill="#8884d8"
                      dataKey="count"
                      stroke="#fff"
                      strokeWidth={2}
                    >
                      {reports.genderDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={GENDER_COLORS[entry.Gender] || COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36}
                      iconType="circle"
                      wrapperStyle={{ fontSize: '14px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-80 flex items-center justify-center">
                  <div className="text-center">
                    <div className="bg-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <p className="text-gray-500 font-medium">No gender data available</p>
                  </div>
                </div>
              )}
            </div>

            {/* Enhanced Age Group Distribution */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Age Group Distribution</h3>
                <div className="bg-green-100 p-2 rounded-full">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              {reports.ageDistribution && reports.ageDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={reports.ageDistribution} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="age_group" 
                      tick={{ fontSize: 12 }}
                      axisLine={{ stroke: '#e0e0e0' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      axisLine={{ stroke: '#e0e0e0' }}
                    />
                    <Tooltip 
                      content={<CustomTooltip />}
                      cursor={{ fill: 'rgba(0, 136, 254, 0.1)' }}
                    />
                    <Legend />
                    <Bar 
                      dataKey="count" 
                      name="Voters" 
                      fill="#0088FE"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-80 flex items-center justify-center">
                  <div className="text-center">
                    <div className="bg-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <p className="text-gray-500 font-medium">No age distribution data available</p>
                  </div>
                </div>
              )}
            </div>
            </div>

          {/* Voter-Focused Analytics */}
          <div className="grid grid-cols-1 gap-8 mb-8">
            {/* Detailed Age Distribution - Enhanced */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Detailed Age Breakdown</h3>
                <div className="bg-purple-100 p-2 rounded-full">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
              </div>
              {reports.detailedAgeData && reports.detailedAgeData.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={reports.detailedAgeData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="age_range" 
                      tick={{ fontSize: 11 }}
                      axisLine={{ stroke: '#e0e0e0' }}
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      axisLine={{ stroke: '#e0e0e0' }}
                    />
                    <Tooltip 
                      content={<CustomTooltip />}
                      cursor={{ fill: 'rgba(0, 196, 159, 0.1)' }}
                    />
                    <Legend />
                    <Bar 
                      dataKey="count" 
                      name="Voters" 
                      fill="#00C49F"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-96 flex items-center justify-center">
                  <div className="text-center">
                    <div className="bg-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <p className="text-gray-500 font-medium">No detailed age data available</p>
                  </div>
                </div>
              )}
            </div>

            {/* Age Distribution by Gender - Enhanced Stacked Bar Chart */}
            {getAgeGenderStackedData().length > 0 && (
              <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-900">Age Distribution by Gender</h3>
                  <div className="bg-yellow-100 p-2 rounded-full">
                    <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={400}>
                  <ComposedChart data={getAgeGenderStackedData()} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="age_group" 
                      tick={{ fontSize: 12 }}
                      axisLine={{ stroke: '#e0e0e0' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      axisLine={{ stroke: '#e0e0e0' }}
                    />
                    <Tooltip 
                      content={<CustomTooltip />}
                      cursor={{ fill: 'rgba(0, 0, 0, 0.05)' }}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36}
                      iconType="rect"
                      wrapperStyle={{ fontSize: '14px' }}
                    />
                    <Bar dataKey="Male" stackId="a" fill="#0088FE" name="Male" radius={[0, 0, 4, 4]} />
                    <Bar dataKey="Female" stackId="a" fill="#FF69B4" name="Female" radius={[0, 0, 4, 4]} />
                    <Bar dataKey="Other" stackId="a" fill="#8884D8" name="Other" radius={[0, 0, 4, 4]} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}

          </div>

          {/* Enhanced Age Statistics by Gender */}
          {reports.ageByGender && reports.ageByGender.length > 0 && (
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 mb-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Age Statistics by Gender</h3>
                <div className="bg-indigo-100 p-2 rounded-full">
                  <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {reports.ageByGender.map((item, index) => (
                  <div key={item.Gender} className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 text-center border border-gray-200">
                    <div className={`w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center ${
                      item.Gender === 'Male' ? 'bg-blue-100' :
                      item.Gender === 'Female' ? 'bg-pink-100' :
                      'bg-purple-100'
                    }`}>
                      <svg className={`w-6 h-6 ${
                        item.Gender === 'Male' ? 'text-blue-600' :
                        item.Gender === 'Female' ? 'text-pink-600' :
                        'text-purple-600'
                      }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <h4 className="font-bold text-lg mb-4" style={{ color: GENDER_COLORS[item.Gender] }}>
                      {item.Gender} Voters
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Count:</span>
                        <span className="font-semibold text-gray-900">{item.count}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Avg Age:</span>
                        <span className="font-semibold text-gray-900">{parseFloat(item.average_age).toFixed(1)}</span>
                        </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Min Age:</span>
                        <span className="font-semibold text-gray-900">{item.min_age}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Max Age:</span>
                        <span className="font-semibold text-gray-900">{item.max_age}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Enhanced Senior Citizens Section */}
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Senior Citizens (Age 60+)</h3>
              <div className="bg-orange-100 p-2 rounded-full">
                <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            {getSeniorCitizens().length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {getSeniorCitizens().map(voter => (
                  <div key={voter.VoterID} className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                    <div className="flex items-start justify-between mb-4">
                      <div className="bg-orange-200 p-2 rounded-full">
                        <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h5 className="font-bold text-lg text-gray-900">{voter.Name}</h5>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p><span className="font-semibold">EPIC:</span> <span className="font-mono bg-white px-2 py-1 rounded text-xs">{voter.EPIC_Number}</span></p>
                        <p><span className="font-semibold">Age:</span> <span className="font-bold text-orange-600">{voter.Age}</span> | <span className="font-semibold">Gender:</span> {voter.Gender}</p>
                        <p><span className="font-semibold">DOB:</span> {new Date(voter.DateOfBirth).toLocaleDateString()}</p>
                        <p><span className="font-semibold">Address:</span> <span className="text-gray-700">{voter.Address}</span></p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="bg-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h4 className="text-lg font-semibold text-gray-700 mb-2">No Senior Citizens Found</h4>
                <p className="text-gray-500">There are currently no voters aged 60 or above in the system.</p>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};

export default Reports;