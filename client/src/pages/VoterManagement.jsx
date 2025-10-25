import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { voterAPI } from '../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const VoterManagement = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [voters, setVoters] = useState([]);
  const [filteredVoters, setFilteredVoters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
      loadVoters();
    } else {
      navigate('/login');
    }
  }, [navigate]);

  useEffect(() => {
    // Filter voters based on search term
    if (searchTerm.trim() === '') {
      setFilteredVoters(voters);
    } else {
      const filtered = voters.filter(voter => 
        voter.Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        voter.EPIC_Number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (voter.FatherOrSpouseName && voter.FatherOrSpouseName.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredVoters(filtered);
    }
  }, [searchTerm, voters]);

  const loadVoters = async () => {
    setLoading(true);
    try {
      const response = await voterAPI.getAll();
      setVoters(response.data.voters);
      setFilteredVoters(response.data.voters);
    } catch (error) {
      toast.error('Failed to load voters');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (epic) => {
    if (window.confirm('Are you sure you want to delete this voter? This action cannot be undone.')) {
      try {
        await voterAPI.deleteVoter(epic);
        toast.success('Voter deleted successfully');
        loadVoters(); // Refresh the list
      } catch (error) {
        toast.error(error.response?.data?.error || 'Failed to delete voter');
      }
    }
  };

  const generatePDF = async () => {
    try {
      // Use the existing voters data instead of making a new API call
      if (!voters || voters.length === 0) {
        toast.error('No voters to generate PDF');
        return;
      }

      const doc = new jsPDF();
      
      // Add title
      doc.setFontSize(20);
      doc.text('Voter List Report', 14, 22);
      
      // Add generation date
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
      doc.text(`Total Voters: ${voters.length}`, 14, 35);

      // Prepare table data
      const tableData = voters.map((voter, index) => [
        index + 1,
        voter.Name,
        voter.EPIC_Number,
        voter.Age,
        voter.Gender,
        voter.FatherOrSpouseName || 'N/A',
        new Date(voter.DateOfBirth).toLocaleDateString(),
        voter.Address
      ]);

      // Add table using autoTable
      autoTable(doc, {
        head: [['S.No', 'Name', 'EPIC Number', 'Age', 'Gender', 'Father/Spouse', 'DOB', 'Address']],
        body: tableData,
        startY: 40,
        pageBreak: 'auto',
        styles: { 
          fontSize: 7,
          cellPadding: 2,
          overflow: 'linebreak',
          cellWidth: 'wrap'
        },
        headStyles: { 
          fillColor: [66, 139, 202],
          textColor: 255,
          fontStyle: 'bold',
          fontSize: 8
        },
        columnStyles: {
          0: { cellWidth: 12 }, // S.No
          1: { cellWidth: 25 }, // Name
          2: { cellWidth: 22 }, // EPIC Number
          3: { cellWidth: 12 }, // Age
          4: { cellWidth: 15 }, // Gender
          5: { cellWidth: 25 }, // Father/Spouse
          6: { cellWidth: 20 }, // DOB
          7: { cellWidth: 60, cellHeight: 'auto' } // Address - wider and auto height
        },
        didDrawPage: function (data) {
          // Add page numbers
          doc.setFontSize(8);
          doc.text(`Page ${data.pageNumber}`, doc.internal.pageSize.width - 20, doc.internal.pageSize.height - 10);
        }
      });

      // Save the PDF
      doc.save(`voter-list-${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success('PDF generated successfully!');
    } catch (error) {
      toast.error('Failed to generate PDF');
      console.error('PDF generation error:', error);
      
      // Fallback: Generate a simple text-based PDF
      try {
        const fallbackDoc = new jsPDF();
        fallbackDoc.setFontSize(16);
        fallbackDoc.text('Voter List Report', 14, 22);
        fallbackDoc.setFontSize(10);
        fallbackDoc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
        fallbackDoc.text(`Total Voters: ${voters.length}`, 14, 35);
        
        let yPosition = 50;
        voters.forEach((voter, index) => {
          if (yPosition > 270) {
            fallbackDoc.addPage();
            yPosition = 20;
          }
          fallbackDoc.text(`${index + 1}. ${voter.Name} (${voter.EPIC_Number})`, 14, yPosition);
          fallbackDoc.text(`   Age: ${voter.Age}, Gender: ${voter.Gender}`, 14, yPosition + 5);
          fallbackDoc.text(`   Father/Spouse: ${voter.FatherOrSpouseName || 'N/A'}`, 14, yPosition + 10);
          fallbackDoc.text(`   DOB: ${new Date(voter.DateOfBirth).toLocaleDateString()}`, 14, yPosition + 15);
          
          // Handle long addresses by splitting them
          const address = voter.Address;
          const maxLineLength = 80;
          if (address.length > maxLineLength) {
            const words = address.split(' ');
            let currentLine = '   Address: ';
            let lineCount = 0;
            
            words.forEach(word => {
              if ((currentLine + word + ' ').length > maxLineLength) {
                fallbackDoc.text(currentLine.trim(), 14, yPosition + 20 + (lineCount * 5));
                currentLine = '   ' + word + ' ';
                lineCount++;
              } else {
                currentLine += word + ' ';
              }
            });
            if (currentLine.trim() !== '') {
              fallbackDoc.text(currentLine.trim(), 14, yPosition + 20 + (lineCount * 5));
            }
            yPosition += 25 + (lineCount * 5);
          } else {
            fallbackDoc.text(`   Address: ${address}`, 14, yPosition + 20);
            yPosition += 30;
          }
        });
        
        fallbackDoc.save(`voter-list-simple-${new Date().toISOString().split('T')[0]}.pdf`);
        toast.success('PDF generated successfully (simple format)!');
      } catch (fallbackError) {
        console.error('Fallback PDF generation error:', fallbackError);
        toast.error('Failed to generate PDF. Please try again.');
      }
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-lg border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Voter Management
                </h1>
                <p className="text-gray-600 text-sm mt-1">Welcome back, {user.name}!</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/add-voter')}
                className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-2.5 rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-200 text-sm font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                Add Voter
              </button>
              <button
                onClick={() => navigate('/')}
                className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-2.5 rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-200 text-sm font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Voter Database</h3>
                <p className="text-gray-600 mt-1">Manage and update voter information</p>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={generatePDF}
                  className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-6 py-2.5 rounded-lg hover:from-purple-600 hover:to-purple-700 transition-all duration-200 text-sm font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Generate PDF
                </button>
                <button
                  onClick={loadVoters}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-2.5 rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-200 text-sm font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh List
                </button>
              </div>
            </div>

            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search by name, EPIC number, or father/spouse name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
              </div>
              {searchTerm && (
                <p className="mt-2 text-sm text-gray-600">
                  Showing {filteredVoters.length} of {voters.length} voters
                </p>
              )}
            </div>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-600">Loading voters...</p>
              </div>
            ) : filteredVoters.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Voter Details</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">EPIC Number</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredVoters.map(voter => (
                      <tr key={voter.VoterID} className="hover:bg-gray-50 transition-colors duration-150">
                        <td className="px-6 py-6 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="bg-blue-100 p-2 rounded-full mr-4">
                              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-gray-900">{voter.Name}</div>
                              <div className="text-sm text-gray-500">Father/Spouse: {voter.FatherOrSpouseName || 'N/A'}</div>
                              <div className="text-sm text-gray-500">Age: {voter.Age} | Gender: {voter.Gender}</div>
                              <div className="text-sm text-gray-500">DOB: {new Date(voter.DateOfBirth).toLocaleDateString()}</div>
                              <div className="text-sm text-gray-500 max-w-xs truncate">{voter.Address}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-6 whitespace-nowrap">
                          <div className="text-sm font-mono font-semibold text-gray-900 bg-gray-100 px-3 py-1 rounded-md inline-block">
                            {voter.EPIC_Number}
                          </div>
                        </td>
                        <td className="px-6 py-6 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleDelete(voter.EPIC_Number)}
                            className="bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-2 rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-200 text-sm font-medium shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                          >
                            <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="bg-gray-100 p-4 rounded-full w-16 h-16 mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                {searchTerm ? (
                  <>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No voters found</h3>
                    <p className="text-gray-500 mb-6">No voters match your search criteria</p>
                    <button
                      onClick={() => setSearchTerm('')}
                      className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-3 rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                      Clear Search
                    </button>
                  </>
                ) : (
                  <>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No voters found</h3>
                    <p className="text-gray-500 mb-6">Start by adding voters to your database</p>
                    <button
                      onClick={() => navigate('/add-voter')}
                      className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-3 rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                      Add First Voter
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default VoterManagement;