import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "./App.css";

// Backend URL configuration
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

function App() {
  const [view, setView] = useState("login"); // login, register, dashboard
  const [user, setUser] = useState(null); 
  const [appointments, setAppointments] = useState([]);

  // Form States
  const [formData, setFormData] = useState({ name: "", email: "", password: "", role: "patient" });
  const [apptData, setApptData] = useState({ Department: "Cardiology", doctorName: "", date: "", timeSlot: "" });

  // --- Fetch appointments (Wrapped in useCallback to avoid dependency issues) ---
  const fetchAppointments = useCallback(async () => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("meditrack_user"));
      const token = storedUser?.token;

      if (!token) {
        logout();
        return;
      }

      const res = await axios.get(`${API_URL}/appointments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAppointments(res.data);
    } catch (err) {
      console.error("Fetch Error:", err.response?.data || err.message);
      if (err.response?.status === 401) {
        alert("Session expired. Please login again.");
        logout();
      }
    }
  }, []);

  // --- Load user from localStorage on Startup ---
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("meditrack_user"));
    if (storedUser && storedUser.token) {
      setUser(storedUser);
      setView("dashboard");
    }
  }, []);

  // --- Fetch appointments when view changes to dashboard ---
  useEffect(() => {
    if (view === "dashboard" && user) {
      fetchAppointments();
    }
  }, [view, user, fetchAppointments]);

  // --- Form handlers ---
  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleApptChange = (e) => setApptData({ ...apptData, [e.target.name]: e.target.value });

  // --- AUTHENTICATION ---
  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/auth/register`, formData);
      alert("Registration Successful! Please login.");
      setView("login");
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/auth/login`, {
        email: formData.email,
        password: formData.password,
      });
      
      // Store complete user object (token, role, name)
      localStorage.setItem("meditrack_user", JSON.stringify(res.data));
      setUser(res.data);
      setView("dashboard");
    } catch (err) {
      alert(err.response?.data?.message || "Login failed");
    }
  };

  const logout = () => {
    localStorage.removeItem("meditrack_user");
    setUser(null);
    setView("login");
    setAppointments([]);
  };

  // --- APPOINTMENTS ---
  const bookAppointment = async (e) => {
    e.preventDefault();
    try {
      const token = JSON.parse(localStorage.getItem("meditrack_user"))?.token;
      await axios.post(`${API_URL}/appointments`, apptData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Appointment Booked Successfully!");
      setApptData({ Department: "Cardiology", doctorName: "", date: "", timeSlot: "" });
      fetchAppointments(); // Refresh list
    } catch (err) {
      alert(err.response?.data?.message || "Booking failed");
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const token = JSON.parse(localStorage.getItem("meditrack_user"))?.token;
      await axios.put(`${API_URL}/appointments/${id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchAppointments();
    } catch (err) {
      alert("Update failed: " + (err.response?.data?.message || "Error"));
    }
  };

  // --- UI RENDERING ---

  if (view === "login") {
    return (
      <div className="auth-container">
        <h2>MediTrack Login</h2>
        <form onSubmit={handleLogin}>
          <input type="email" name="email" placeholder="Email" required onChange={handleInputChange} /><br /><br />
          <input type="password" name="password" placeholder="Password" required onChange={handleInputChange} /><br /><br />
          <button type="submit" className="btn-primary">Login</button>
        </form>
        <p>New here? <button className="link-btn" onClick={() => setView("register")}>Register</button></p>
      </div>
    );
  }

  if (view === "register") {
    return (
      <div className="auth-container">
        <h2>MediTrack Register</h2>
        <form onSubmit={handleRegister}>
          <input type="text" name="name" placeholder="Full Name" required onChange={handleInputChange} /><br /><br />
          <input type="email" name="email" placeholder="Email" required onChange={handleInputChange} /><br /><br />
          <input type="password" name="password" placeholder="Password" required onChange={handleInputChange} /><br /><br />
          <select name="role" onChange={handleInputChange} value={formData.role}>
            <option value="patient">Patient</option>
            <option value="doctor">Doctor</option>
          </select><br /><br />
          <button type="submit" className="btn-primary">Register</button>
        </form>
        <p>Already have an account? <button className="link-btn" onClick={() => setView("login")}>Login</button></p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h2>Welcome, {user?.name} <span className="role-tag">({user?.role})</span></h2>
        <button onClick={logout} className="logout-btn">Logout</button>
      </div>

      {user?.role === "patient" && (
        <div className="booking-form">
          <h3>📅 Book an Appointment</h3>
          <form onSubmit={bookAppointment}>
            <select name="Department" onChange={handleApptChange} value={apptData.Department}>
              <option value="Cardiology">Cardiology</option>
              <option value="Neurology">Neurology</option>
              <option value="Orthopedics">Orthopedics</option>
              <option value="General">General</option>
            </select>
            <input type="text" name="doctorName" placeholder="Doctor's Name" value={apptData.doctorName} required onChange={handleApptChange} />
            <input type="date" name="date" value={apptData.date} required onChange={handleApptChange} />
            <input type="time" name="timeSlot" value={apptData.timeSlot} required onChange={handleApptChange} />
            <button type="submit" className="book-btn">Confirm Booking</button>
          </form>
        </div>
      )}

      <h3>{user?.role === "patient" ? "My Appointments" : "Patient Appointments"}</h3>
      <table className="appointments-table">
        <thead>
          <tr>
            <th>Dept.</th>
            <th>Patient</th>
            <th>Doctor</th>
            <th>Date & Time</th>
            <th>Status</th>
            {user?.role === "doctor" && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {appointments.length === 0 ? (
            <tr><td colSpan={user?.role === "doctor" ? 6 : 5}>No appointments found.</td></tr>
          ) : (
            appointments.map((appt) => (
              <tr key={appt._id}>
                <td>{appt.Department}</td>
                <td>{appt.patientName}</td>
                <td>{appt.doctorName}</td>
                <td>{appt.date} | {appt.timeSlot}</td>
                <td className={`status-${appt.status.toLowerCase()}`}>{appt.status.toUpperCase()}</td>
                {user?.role === "doctor" && (
                  <td>
                    {appt.status === "pending" ? (
                      <>
                        <button onClick={() => updateStatus(appt._id, "approved")} className="approve-btn">✔</button>
                        <button onClick={() => updateStatus(appt._id, "rejected")} className="reject-btn">✖</button>
                      </>
                    ) : "Handled"}
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default App;