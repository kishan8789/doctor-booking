// ==================== FRONTEND: App.js ====================
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

// Use backend URL from .env (for local: http://localhost:5000)
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

function App() {
  const [view, setView] = useState("login"); // login, register, dashboard
  const [user, setUser] = useState(null); // { token, role, name }
  const [appointments, setAppointments] = useState([]);

  // Form States
  const [formData, setFormData] = useState({ name: "", email: "", password: "", role: "patient" });
  const [apptData, setApptData] = useState({ Department: "Cardiology", doctorName: "", date: "", timeSlot: "" });

  // --- Load user from localStorage ---
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("meditrack_user"));
    if (storedUser) {
      setUser(storedUser);
      setView("dashboard");
    }
  }, []);

  // --- Fetch appointments when dashboard loads ---
  useEffect(() => {
    if (view === "dashboard" && user) fetchAppointments();
  }, [view, user]);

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
      setUser(res.data);
      localStorage.setItem("meditrack_user", JSON.stringify(res.data));
      setView("dashboard");
    } catch (err) {
      alert(err.response?.data?.message || "Login failed");
    }
  };

  const logout = () => {
    localStorage.removeItem("meditrack_user");
    setUser(null);
    setView("login");
  };

  // --- APPOINTMENTS ---
  const fetchAppointments = async () => {
    try {
      const token = JSON.parse(localStorage.getItem("meditrack_user"))?.token;
      if (!token) return setView("login");
      const res = await axios.get(`${API_URL}/appointments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAppointments(res.data);
    } catch (err) {
      console.error(err.response?.data || err);
    }
  };

  const bookAppointment = async (e) => {
    e.preventDefault();
    try {
      const token = JSON.parse(localStorage.getItem("meditrack_user"))?.token;
      if (!token) return setView("login");
      await axios.post(`${API_URL}/appointments`, apptData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Appointment Booked!");
      setApptData({ Department: "Cardiology", doctorName: "", date: "", timeSlot: "" });
      fetchAppointments();
    } catch (err) {
      alert(err.response?.data?.message || "Booking failed");
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const token = JSON.parse(localStorage.getItem("meditrack_user"))?.token;
      if (!token) return setView("login");
      await axios.put(`${API_URL}/appointments/${id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchAppointments();
    } catch (err) {
      alert("Update failed");
    }
  };

  // --- RENDER VIEWS ---
  if (view === "login") {
    return (
      <div className="auth-container">
        <h2>MediTrack Login</h2>
        <form onSubmit={handleLogin}>
          <input type="email" name="email" placeholder="Email" required onChange={handleInputChange} /><br /><br />
          <input type="password" name="password" placeholder="Password" required onChange={handleInputChange} /><br /><br />
          <button type="submit">Login</button>
        </form>
        <p>New here? <button onClick={() => setView("register")}>Register</button></p>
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
          <select name="role" onChange={handleInputChange}>
            <option value="patient">Patient</option>
            <option value="doctor">Doctor</option>
          </select><br /><br />
          <button type="submit">Register</button>
        </form>
        <p>Already have an account? <button onClick={() => setView("login")}>Login</button></p>
      </div>
    );
  }

  // --- DASHBOARD ---
  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h2>Welcome, {user.name} ({user.role})</h2>
        <button onClick={logout}>Logout</button>
      </div>

      {/* Patient: Booking Form */}
      {user.role === "patient" && (
        <div className="booking-form">
          <h3>Book an Appointment</h3>
          <form onSubmit={bookAppointment}>
            <select name="Department" onChange={handleApptChange} value={apptData.Department} required>
              <option value="Cardiology">Cardiology</option>
              <option value="Neurology">Neurology</option>
              <option value="Orthopedics">Orthopedics</option>
              <option value="General">General</option>
            </select>
            <input type="text" name="doctorName" placeholder="Doctor's Exact Name" value={apptData.doctorName} required onChange={handleApptChange} />
            <input type="date" name="date" value={apptData.date} required onChange={handleApptChange} />
            <input type="time" name="timeSlot" value={apptData.timeSlot} required onChange={handleApptChange} />
            <button type="submit">Book</button>
          </form>
        </div>
      )}

      {/* Appointments Table */}
      <h3>{user.role === "patient" ? "My Appointments" : "Assigned Appointments"}</h3>
      <table className="appointments-table">
        <thead>
          <tr>
            <th>Department</th>
            <th>Patient Name</th>
            <th>Doctor Name</th>
            <th>Date & Time</th>
            <th>Status</th>
            {user.role === "doctor" && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {appointments.length === 0 ? <tr><td colSpan={user.role === "doctor" ? 6 : 5}>No appointments found.</td></tr> : null}
          {appointments.map((appt) => (
            <tr key={appt._id}>
              <td>{appt.Department}</td>
              <td>{appt.patientName}</td>
              <td>{appt.doctorName}</td>
              <td>{appt.date} at {appt.timeSlot}</td>
              <td style={{
                color: appt.status === "approved" ? "green" : appt.status === "rejected" ? "red" : "orange",
                fontWeight: "bold"
              }}>
                {appt.status.toUpperCase()}
              </td>
              {user.role === "doctor" && (
                <td>
                  {appt.status === "pending" ? (
                    <>
                      <button onClick={() => updateStatus(appt._id, "approved")} className="approve-btn">Approve</button>
                      <button onClick={() => updateStatus(appt._id, "rejected")} className="reject-btn">Reject</button>
                    </>
                  ) : "Done"}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;