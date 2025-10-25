import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Home from "./pages/Home";
import Login from "./pages/Login";
import AddVoter from "./pages/AddVoter";
import VoterSearch from "./pages/VoterSearch";
import VoterManagement from "./pages/VoterManagement";
import Reports from "./pages/Reports";

// Protected route component
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <>
      <ToastContainer 
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      <Router>
        <Routes>
          <Route path="/" element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          } />
          <Route path="/login" element={<Login />} />
          <Route path="/add-voter" element={
            <ProtectedRoute>
              <AddVoter />
            </ProtectedRoute>
          } />
          <Route path="/search-voters" element={
            <ProtectedRoute>
              <VoterSearch />
            </ProtectedRoute>
          } />
          <Route path="/manage-voters" element={
            <ProtectedRoute>
              <VoterManagement />
            </ProtectedRoute>
          } />
          <Route path="/reports" element={
            <ProtectedRoute>
              <Reports />
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </>
  );
}

export default App;