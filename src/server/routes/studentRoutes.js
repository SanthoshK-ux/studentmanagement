import express from "express";

const courses = new Set(["BCA", "B.Com", "B.Sc", "BBA", "BA", "MCA"]);
const genders = new Set(["Male", "Female", "Other"]);
const statuses = new Set(["Active", "Inactive"]);
const studentFields = ["name", "roll", "email", "phone", "course", "gender", "address", "status"];

function validateStudent(input) {
  const student = Object.fromEntries(
    studentFields.map(field => [
      field,
      typeof input[field] === "string" ? input[field].trim() : "",
    ])
  );

  student.roll = student.roll.toUpperCase();
  student.email = student.email.toLowerCase();
  student.status ||= "Active";

  if (!student.name || student.name.length > 80) {
    return { error: "Student name is required and must be 80 characters or fewer." };
  }
  if (!student.roll || student.roll.length > 30) {
    return { error: "Roll number is required and must be 30 characters or fewer." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email) || student.email.length > 254) {
    return { error: "Enter a valid email address." };
  }
  if (!/^[0-9]{10}$/.test(student.phone)) {
    return { error: "Phone number must contain exactly 10 digits." };
  }
  if (!courses.has(student.course)) {
    return { error: "Select a valid course." };
  }
  if (!genders.has(student.gender)) {
    return { error: "Select a valid gender." };
  }
  if (!student.address || student.address.length > 300) {
    return { error: "Address is required and must be 300 characters or fewer." };
  }
  if (!statuses.has(student.status)) {
    return { error: "Select a valid status." };
  }

  return { student };
}

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function isDuplicateRollError(error) {
  return error.code === "ERR_SQLITE_ERROR" &&
    error.message.includes("UNIQUE constraint failed: students.roll");
}

export function createStudentRouter(database) {
  const router = express.Router();
  const listStudents = database.prepare("SELECT * FROM students ORDER BY createdAt DESC, id DESC");
  const findStudent = database.prepare("SELECT * FROM students WHERE id = ?");
  const findRoll = database.prepare("SELECT id FROM students WHERE roll = ? COLLATE NOCASE");
  const insertStudent = database.prepare(`
    INSERT INTO students (name, roll, email, phone, course, gender, address, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updateStudent = database.prepare(`
    UPDATE students
    SET name = ?, roll = ?, email = ?, phone = ?, course = ?, gender = ?,
        address = ?, status = ?, updatedAt = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ?
  `);
  const deleteStudent = database.prepare("DELETE FROM students WHERE id = ?");

  router.get("/", (req, res) => {
    return res.json(listStudents.all());
  });

  router.get("/:id", (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Invalid student ID." });
    }

    const student = findStudent.get(id);
    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }
    return res.json(student);
  });

  router.post("/", (req, res) => {
    const { student, error } = validateStudent(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }
    if (findRoll.get(student.roll)) {
      return res.status(409).json({ message: "That roll number is already registered." });
    }

    try {
      const result = insertStudent.run(
        student.name,
        student.roll,
        student.email,
        student.phone,
        student.course,
        student.gender,
        student.address,
        student.status
      );
      return res.status(201).json(findStudent.get(Number(result.lastInsertRowid)));
    } catch (insertError) {
      if (isDuplicateRollError(insertError)) {
        return res.status(409).json({ message: "That roll number is already registered." });
      }
      throw insertError;
    }
  });

  router.put("/:id", (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Invalid student ID." });
    }

    const existing = findStudent.get(id);
    if (!existing) {
      return res.status(404).json({ message: "Student not found." });
    }

    const input = Object.fromEntries(studentFields.map(field => [
      field,
      Object.hasOwn(req.body, field) ? req.body[field] : existing[field],
    ]));
    const { student, error } = validateStudent(input);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const duplicate = findRoll.get(student.roll);
    if (duplicate && duplicate.id !== id) {
      return res.status(409).json({ message: "That roll number is already registered." });
    }

    try {
      updateStudent.run(
        student.name,
        student.roll,
        student.email,
        student.phone,
        student.course,
        student.gender,
        student.address,
        student.status,
        id
      );
      return res.json(findStudent.get(id));
    } catch (updateError) {
      if (isDuplicateRollError(updateError)) {
        return res.status(409).json({ message: "That roll number is already registered." });
      }
      throw updateError;
    }
  });

  router.delete("/:id", (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Invalid student ID." });
    }

    const result = deleteStudent.run(id);
    if (result.changes === 0) {
      return res.status(404).json({ message: "Student not found." });
    }
    return res.json({ message: "Student deleted successfully." });
  });

  return router;
}
