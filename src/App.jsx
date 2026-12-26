
import { useEffect, useState } from "react";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

const emptyForm = {
  name: "",
  roll: "",
  email: "",
  phone: "",
  course: "",
  gender: "",
  address: "",
  status: "Active"
};

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Student API is unavailable. Start the backend and check its MongoDB connection.");
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    if (response.status === 502 || response.status === 503) {
      throw new Error("Student API is unavailable. Start the backend and check its MongoDB connection.");
    }
    throw new Error(`The server returned a non-JSON response (HTTP ${response.status}).`);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid JSON response.");
  }

  if (!response.ok) {
    throw new Error(result.message || `Request failed with status ${response.status}.`);
  }
  return result;
}

function normalizeStudent(student) {
  const id = student._id ?? student.id;
  if (!id) {
    throw new Error("The server returned a student record without an ID.");
  }
  return { ...student, id: String(id) };
}

function StatCard({ label, value, icon, tone }) {
  return (
    <article className={`card card-${tone}`}>
      <span className="card-icon" aria-hidden="true">{icon}</span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

function FormField({ label, htmlFor, required = false, children }) {
  return (
    <div className="form-field">
      <label htmlFor={htmlFor}>
        {label}{required && <span className="required-mark"> *</span>}
      </label>
      {children}
    </div>
  );
}

function StudentForm({
  form,
  onChange,
  onSubmit,
  onCancel,
  courses,
  isEditing,
  error,
  isSaving
}) {
  return (
    <>
      <header className="page-header">
        <p className="eyebrow">STUDENT RECORDS</p>
        <h1>{isEditing ? "Edit student" : "Student registration"}</h1>
        <p className="subtitle">Enter the student's details below.</p>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}

      <form className="student-form" onSubmit={onSubmit}>
        <div className="form-grid">
          <FormField label="Student name" htmlFor="student-name" required>
            <input
              id="student-name"
              name="name"
              value={form.name}
              onChange={onChange}
              autoComplete="name"
              placeholder="e.g. Alex Johnson"
              maxLength={80}
              required
            />
          </FormField>

          <FormField label="Roll number" htmlFor="student-roll" required>
            <input
              id="student-roll"
              name="roll"
              value={form.roll}
              onChange={onChange}
              placeholder="e.g. STU-1024"
              maxLength={30}
              required
            />
          </FormField>

          <FormField label="Email address" htmlFor="student-email" required>
            <input
              id="student-email"
              type="email"
              name="email"
              value={form.email}
              onChange={onChange}
              autoComplete="email"
              placeholder="student@example.com"
              maxLength={254}
              required
            />
          </FormField>

          <FormField label="Phone number" htmlFor="student-phone" required>
            <input
              id="student-phone"
              type="tel"
              name="phone"
              value={form.phone}
              onChange={onChange}
              autoComplete="tel"
              inputMode="numeric"
              pattern="[0-9]{10}"
              maxLength={10}
              placeholder="10-digit phone number"
              title="Enter a 10-digit phone number."
              required
            />
          </FormField>

          <FormField label="Gender" htmlFor="student-gender" required>
            <select
              id="student-gender"
              name="gender"
              value={form.gender}
              onChange={onChange}
              required
            >
              <option value="">Select gender</option>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </FormField>

          <FormField label="Course" htmlFor="student-course" required>
            <select
              id="student-course"
              name="course"
              value={form.course}
              onChange={onChange}
              required
            >
              <option value="">Select course</option>
              {courses.map(course => <option key={course}>{course}</option>)}
            </select>
          </FormField>

          <FormField label="Status" htmlFor="student-status">
            <select
              id="student-status"
              name="status"
              value={form.status}
              onChange={onChange}
            >
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </FormField>
        </div>

        <FormField label="Address" htmlFor="student-address" required>
          <textarea
            id="student-address"
            name="address"
            value={form.address}
            onChange={onChange}
            autoComplete="street-address"
            placeholder="Street, city, and postal code"
            maxLength={300}
            required
          />
        </FormField>

        <div className="form-actions">
          <button type="submit" className="submit-btn" disabled={isSaving}>
            {isSaving ? "Saving..." : isEditing ? "Save changes" : "Register student"}
          </button>
          <button type="button" className="cancel-btn" onClick={onCancel} disabled={isSaving}>
            Cancel
          </button>
        </div>
      </form>
    </>
  );
}

function App() {
  const [page, setPage] = useState("Dashboard");
  const [students, setStudents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [apiError, setApiError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [genderFilter, setGenderFilter] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadStudents() {
      try {
        const result = await apiRequest("/students", { signal: controller.signal });
        if (!Array.isArray(result)) {
          throw new Error("The server returned an invalid student list.");
        }
        setStudents(result.map(normalizeStudent));
        setApiError("");
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Unable to load students from the API.", error);
          setApiError(`Could not load student records. ${error.message}`);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadStudents();
    return () => controller.abort();
  }, []);

  const courses = ["BCA", "B.Com", "B.Sc", "BBA", "BA", "MCA"];

  const activeCount = students.filter(
    s => (s.status || "Active") === "Active"
  ).length;

  const courseCount = new Set(
    students.map(s => s.course).filter(Boolean)
  ).size;

  const handleChange = (e) => {
    setForm(current => ({ ...current, [e.target.name]: e.target.value }));
    setFormError("");
  };

  const goTo = (name) => {
    setPage(name);
    setSelectedStudent(null);
    setNotice("");
    setFormError("");

    if (name === "Add Student") {
      setForm(emptyForm);
      setEditingId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const normalizedForm = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, value.trim()])
    );

    const requiredFields = ["name", "roll", "email", "phone", "course", "gender", "address"];
    if (requiredFields.some(field => !normalizedForm[field])) {
      setFormError("Please complete all required fields.");
      return;
    }

    const duplicate = students.some(
      s => (s.roll || "").trim().toLowerCase() === normalizedForm.roll.toLowerCase()
        && s.id !== editingId
    );

    if (duplicate) {
      setFormError("That roll number is already registered. Use a unique roll number.");
      return;
    }

    const isEditing = editingId !== null;
    const path = isEditing ? `/students/${encodeURIComponent(editingId)}` : "/students";
    setIsSaving(true);
    setApiError("");

    try {
      const savedStudent = await apiRequest(path, {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(normalizedForm),
      });
      const student = normalizeStudent(savedStudent);

      setStudents(current => isEditing
        ? current.map(existing => existing.id === student.id ? student : existing)
        : [student, ...current]
      );
      setNotice(isEditing ? "Student details updated successfully." : "Student registered successfully.");
      setForm(emptyForm);
      setFormError("");
      setEditingId(null);
      setPage("Student List");
    } catch (error) {
      console.error("Unable to save student through the API.", error);
      setFormError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const editStudent = (student) => {
    setForm({ ...emptyForm, ...student });
    setEditingId(student.id);
    setSelectedStudent(null);
    setNotice("");
    setFormError("");
    setPage("Add Student");
  };

  const deleteStudent = async (id) => {
    if (window.confirm("Are you sure you want to delete this student?")) {
      setApiError("");
      try {
        await apiRequest(`/students/${encodeURIComponent(id)}`, { method: "DELETE" });
        setStudents(current => current.filter(student => student.id !== id));
        setNotice("Student deleted successfully.");
      } catch (error) {
        console.error("Unable to delete student through the API.", error);
        setApiError(`Could not delete the student. ${error.message}`);
      }
      setSelectedStudent(null);
    }
  };

  const filteredStudents = students.filter(s => {
    const text = search.toLowerCase();

    return (
      (s.name || "").toLowerCase().includes(text) ||
      (s.roll || "").toLowerCase().includes(text) ||
      (s.email || "").toLowerCase().includes(text) ||
      (s.phone || "").toLowerCase().includes(text) ||
      (s.course || "").toLowerCase().includes(text)
    ) &&
    (!courseFilter || s.course === courseFilter) &&
    (!genderFilter || s.gender === genderFilter);
  });

  const exportCSV = () => {
    if (!students.length) {
      alert("No students available!");
      return;
    }

    const headers = [
      "Roll No", "Name", "Email", "Phone",
      "Course", "Gender", "Address", "Status"
    ];

    const escapeCSV = value =>
      '"' + String(value ?? "").replace(/"/g, '""') + '"';

    const rows = students.map(s => [
      s.roll, s.name, s.email, s.phone,
      s.course, s.gender, s.address, s.status || "Active"
    ]);

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Student_Details.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const menu = [
    { name: "Dashboard", icon: "🏠" },
    { name: "Add Student", icon: "➕" },
    { name: "Student List", icon: "🎓" },
    { name: "Settings", icon: "⚙️" }
  ];

  return (
    <div className="container">

      <aside className="sidebar">
        <button
          type="button"
          className="sidebar-brand"
          onClick={() => goTo("Dashboard")}
        >
          <span className="brand-icon" aria-hidden="true">S</span>
          <span>Student<span className="brand-light">Space</span></span>
        </button>

        <p className="nav-caption">WORKSPACE</p>
        <nav aria-label="Main navigation">
          <ul className="sidebar-nav">
            {menu.map(item => (
              <li key={item.name}>
                <button
                  type="button"
                  className={`nav-item${page === item.name ? " active" : ""}`}
                  onClick={() => goTo(item.name)}
                  aria-current={page === item.name ? "page" : undefined}
                >
                  <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                  <span>{item.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-footer-dot" />
          <span>Student records workspace</span>
        </div>
      </aside>

      <main className="main-content">
        {apiError && <p className="storage-warning" role="alert">{apiError}</p>}
        {notice && <p className="success-notice" role="status">{notice}</p>}

        {/* DASHBOARD */}

        {page === "Dashboard" && (
          <>
            <header className="page-header">
              <p className="eyebrow">OVERVIEW</p>
              <h1>Dashboard</h1>
              <p className="subtitle">Welcome back. Here's your student overview.</p>
            </header>

            <div className="cards">
              <StatCard label="Total students" value={students.length} icon="🎓" tone="blue" />
              <StatCard label="Active students" value={activeCount} icon="✓" tone="green" />
              <StatCard label="Courses offered" value={courseCount} icon="▤" tone="violet" />
            </div>

            <div className="welcome-box">
              <div>
                <p className="eyebrow">STUDENT DIRECTORY</p>
                <h2>Keep your records in one place</h2>
                <p>Register students, update their details, and find records quickly.</p>
              </div>

              <div className="welcome-actions">
                <button onClick={() => goTo("Add Student")}>
                  + Register New Student
                </button>

                <button
                  className="secondary-btn"
                  onClick={() => goTo("Student List")}
                >
                  View Students
                </button>
              </div>
            </div>

            <div className="section-title">
              <div>
                <p className="eyebrow">LATEST RECORDS</p>
                <h2 className="section-heading">Recent students</h2>
              </div>
              <button className="text-btn" onClick={() => goTo("Student List")}>
                View all students <span aria-hidden="true">→</span>
              </button>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Name</th>
                    <th>Course</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.slice(0, 5).map(s => (
                    <tr key={s.id}>
                      <td>{s.roll}</td>
                      <td>{s.name}</td>
                      <td>{s.course}</td>
                      <td>{s.status || "Active"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {students.length === 0 && (
                <p className="empty">
                  {isLoading ? "Loading student records..." : "No students registered yet."}
                </p>
              )}
            </div>
          </>
        )}

        {/* ADD STUDENT */}

        {page === "Add Student" && (
          <StudentForm
            form={form}
            onChange={handleChange}
            onSubmit={handleSubmit}
            onCancel={() => goTo("Student List")}
            courses={courses}
            isEditing={editingId !== null}
            error={formError}
            isSaving={isSaving}
          />
        )}

        {/* STUDENT LIST */}

        {page === "Student List" && (
          <>
            <header className="page-header">
              <p className="eyebrow">DIRECTORY</p>
              <h1>Student list</h1>
              <p className="subtitle">Search, review, and manage student records.</p>
            </header>

            <div className="filter-row">
              <input
                className="search"
                aria-label="Search students"
                placeholder="Search name, roll number, email, phone, or course..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <select aria-label="Filter by course" value={courseFilter}
                onChange={e => setCourseFilter(e.target.value)}>
                <option value="">All Courses</option>
                {courses.map(c => <option key={c}>{c}</option>)}
              </select>

              <select aria-label="Filter by gender" value={genderFilter}
                onChange={e => setGenderFilter(e.target.value)}>
                <option value="">All Genders</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>

              <button onClick={exportCSV}>📥 Export CSV</button>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Course</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map(student => (
                    <tr key={student.id}>
                      <td>{student.roll}</td>
                      <td>{student.name}</td>
                      <td>{student.email}</td>
                      <td>{student.course}</td>
                      <td>{student.phone}</td>
                      <td>
                        <span className={
                          (student.status || "Active") === "Active"
                            ? "status active"
                            : "status inactive"
                        }>
                          {student.status || "Active"}
                        </span>
                      </td>
                      <td>
                        <button type="button" className="view-btn"
                          aria-label={`View ${student.name} details`}
                          onClick={() => setSelectedStudent(student)}>
                          View
                        </button>

                        <button type="button" className="edit-btn"
                          aria-label={`Edit ${student.name}`}
                          onClick={() => editStudent(student)}>
                          Edit
                        </button>

                        <button type="button" className="delete-btn"
                          aria-label={`Delete ${student.name}`}
                          onClick={() => deleteStudent(student.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredStudents.length === 0 && (
                <p className="empty">
                  {isLoading ? "Loading student records..." : "No students found."}
                </p>
              )}
            </div>
          </>
        )}

        {/* SETTINGS */}

        {page === "Settings" && (
          <>
            <header className="page-header">
              <p className="eyebrow">PREFERENCES</p>
              <h1>Settings</h1>
              <p className="subtitle">Application information and data backup.</p>
            </header>

            <div className="welcome-box">
              <div className="settings-copy">
                <h2>Student Management System</h2>
                <p>Version 1.0</p>
                <p>Frontend: React</p>
                <p>Database: MongoDB</p>
                <p>Total students: {students.length}</p>
              </div>

              <button onClick={exportCSV}>
                Download Student Backup
              </button>
            </div>
          </>
        )}

      </main>

      {/* STUDENT PROFILE MODAL */}

      {selectedStudent && (
        <div className="modal-overlay">
          <div className="profile-modal">
            <button type="button" className="modal-close" aria-label="Close student profile"
              onClick={() => setSelectedStudent(null)}>
              ✕
            </button>

            <h2>Student Profile</h2>
            <div className="profile-avatar">🎓</div>
            <h3>{selectedStudent.name}</h3>

            <div className="profile-details">
              <p><b>Roll No:</b> {selectedStudent.roll}</p>
              <p><b>Email:</b> {selectedStudent.email}</p>
              <p><b>Phone:</b> {selectedStudent.phone}</p>
              <p><b>Course:</b> {selectedStudent.course}</p>
              <p><b>Gender:</b> {selectedStudent.gender}</p>
              <p><b>Address:</b> {selectedStudent.address}</p>
              <p><b>Status:</b> {selectedStudent.status || "Active"}</p>
            </div>

            <button type="button" className="edit-btn"
              onClick={() => editStudent(selectedStudent)}>
              Edit Profile
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
