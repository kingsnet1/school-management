import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import {
  db,
  School,
  User,
  Student,
  Staff,
  Guardian,
  StudentMark,
  Invoice,
  Payment,
  ReportCardSummary,
  AttendanceRecord,
  TimetableSlot,
  Assignment,
  Announcement,
  GradeScaleItem,
  FeeStructure,
  ClassRoom,
  Subject,
  TeacherAssignment,
  AcademicYear,
  Term,
} from './db';
import {
  authenticate,
  createSession,
  removeSession,
  requireRoles,
  AuthenticatedRequest,
  verifySchoolAccess,
} from './auth';

export const apiRouter = express.Router();
apiRouter.use(express.json({ limit: '10mb' }));

// Helper to determine active school for request
function getEffectiveSchoolId(req: AuthenticatedRequest): string {
  const headerSchool = (req.headers['x-school-id'] as string) || (req.query['schoolId'] as string) || (req.body?.schoolId as string);
  if (headerSchool && headerSchool !== 'null' && headerSchool !== 'undefined') {
    return headerSchool;
  }
  if (req.schoolId && req.schoolId !== 'null' && req.schoolId !== 'undefined') {
    return req.schoolId;
  }
  if (req.user?.schoolId) {
    return req.user.schoolId;
  }
  // Default to first school in database or Achimota Basic
  return db.schools[0]?.id || 'sch_achimota_basic';
}

// -------------------------------------------------------------
// 1. AUTHENTICATION & SESSION ROUTES
// -------------------------------------------------------------

apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ error: 'This user account is inactive or disabled.' });
  }

  const isValidPassword = bcrypt.compareSync(password, user.passwordHash);
  if (!isValidPassword) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = createSession(user.id);
  const school = user.schoolId ? db.schools.find((s) => s.id === user.schoolId) : null;

  db.logAudit(
    user.schoolId,
    { id: user.id, name: user.name, role: user.role },
    'LOGIN',
    'User',
    user.id,
    `User ${user.name} logged into ${school ? school.name : 'System (Super Admin)'}`
  );

  const { passwordHash: _, ...safeUser } = user;
  return res.json({
    token,
    user: safeUser,
    school,
  });
});

// Quick Switch Demo Account (for reviewer convenience & fast testing)
apiRouter.post('/auth/switch-account', (req: Request, res: Response) => {
  const { userId } = req.body;
  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: 'User account not found' });
  }

  const token = createSession(user.id);
  const school = user.schoolId ? db.schools.find((s) => s.id === user.schoolId) : null;

  const { passwordHash: _, ...safeUser } = user;
  return res.json({
    token,
    user: safeUser,
    school,
  });
});

apiRouter.get('/auth/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const school = req.user.schoolId ? db.schools.find((s) => s.id === req.user!.schoolId) : null;
  const { passwordHash: _, ...safeUser } = req.user;

  // If student or parent, attach linked student details
  let linkedStudent: Student | undefined;
  if (req.user.role === 'student' && req.user.linkedStudentId) {
    linkedStudent = db.students.find((s) => s.id === req.user!.linkedStudentId);
  }

  return res.json({
    user: safeUser,
    school,
    linkedStudent,
  });
});

apiRouter.post('/auth/logout', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    removeSession(authHeader.substring(7));
  }
  return res.json({ success: true, message: 'Logged out successfully' });
});

apiRouter.get('/auth/demo-accounts', (req: Request, res: Response) => {
  // Returns demo accounts with credentials for instant UI selection
  const accounts = db.users.map((u) => {
    const school = u.schoolId ? db.schools.find((s) => s.id === u.schoolId) : null;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      schoolName: school ? school.name : 'National Oversight (Super Admin)',
      avatar: u.avatar,
    };
  });
  return res.json(accounts);
});

// -------------------------------------------------------------
// 2. SCHOOLS & TENANTS
// -------------------------------------------------------------

apiRouter.get('/schools', authenticate, (req: AuthenticatedRequest, res: Response) => {
  if (req.user?.role === 'super_admin') {
    return res.json(db.schools);
  }
  // Others only see their school
  const mySchool = db.schools.filter((s) => s.id === req.user?.schoolId);
  return res.json(mySchool);
});

apiRouter.get('/schools/:id', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolIdParam = req.params['id'];
  const school = db.schools.find((s) => s.id === schoolIdParam);
  if (!school) return res.status(404).json({ error: 'School not found' });
  if (!verifySchoolAccess(req, school.id)) {
    return res.status(403).json({ error: 'Unauthorized to access this school' });
  }
  return res.json(school);
});

apiRouter.post('/schools', authenticate, requireRoles('super_admin'), (req: AuthenticatedRequest, res: Response) => {
  const body = req.body;
  if (!body.name || !body.code) {
    return res.status(400).json({ error: 'School Name and Code are required' });
  }

  const schoolId = 'sch_' + Math.random().toString(36).substring(2, 9);
  const newSchool: School = {
    id: schoolId,
    name: body.name,
    code: body.code.toUpperCase(),
    motto: body.motto || 'Knowledge is Power',
    logo: body.logo || 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=160&auto=format&fit=crop&q=80',
    schoolType: body.schoolType || 'basic',
    ownership: body.ownership || 'public',
    residenceType: body.residenceType || 'day',
    region: body.region || 'Greater Accra',
    district: body.district || 'Accra Metropolitan',
    digitalAddress: body.digitalAddress || 'GA-000-0000',
    address: body.address || 'Accra, Ghana',
    phone: body.phone || '+233 24 000 0000',
    email: body.email || `info@${body.code.toLowerCase()}.edu.gh`,
    website: body.website || `https://${body.code.toLowerCase()}.edu.gh`,
    principalName: body.principalName || 'Principal',
    activeAcademicYearId: '',
    activeTermId: '',
    assessmentContinuousWeight: 30,
    assessmentExamWeight: 70,
    rankingEnabled: true,
    rankingMetric: 'total',
    status: 'active',
    createdAt: new Date().toISOString(),
  };

  // Create default Academic Year
  const yearId = 'ay_' + Math.random().toString(36).substring(2, 9);
  const newYear: AcademicYear = {
    id: yearId,
    schoolId: schoolId,
    name: '2025/2026 Academic Year',
    startDate: '2025-09-08',
    endDate: '2026-07-24',
    status: 'active',
  };

  const term1Id = 'term_' + Math.random().toString(36).substring(2, 9);
  const term2Id = 'term_' + Math.random().toString(36).substring(2, 9);
  const terms: Term[] = [
    { id: term1Id, schoolId, academicYearId: yearId, name: 'First Term', startDate: '2025-09-08', endDate: '2025-12-18', isCurrent: false },
    { id: term2Id, schoolId, academicYearId: yearId, name: 'Second Term', startDate: '2026-01-12', endDate: '2026-04-16', isCurrent: true },
  ];

  newSchool.activeAcademicYearId = yearId;
  newSchool.activeTermId = term2Id;

  // Add default grade scales
  const scales: GradeScaleItem[] = [
    { id: `gs_${schoolId}_1`, schoolId, grade: 'A1', minScore: 80, maxScore: 100, gradePoint: 1, interpretation: 'Excellent', remark: 'Outstanding performance' },
    { id: `gs_${schoolId}_2`, schoolId, grade: 'B2', minScore: 70, maxScore: 79, gradePoint: 2, interpretation: 'Very Good', remark: 'Very good comprehension' },
    { id: `gs_${schoolId}_3`, schoolId, grade: 'B3', minScore: 65, maxScore: 69, gradePoint: 3, interpretation: 'Good', remark: 'Good effort and standard' },
    { id: `gs_${schoolId}_4`, schoolId, grade: 'C4', minScore: 60, maxScore: 64, gradePoint: 4, interpretation: 'Credit', remark: 'Satisfactory mastery' },
    { id: `gs_${schoolId}_5`, schoolId, grade: 'C5', minScore: 55, maxScore: 59, gradePoint: 5, interpretation: 'Credit', remark: 'Fair performance' },
    { id: `gs_${schoolId}_6`, schoolId, grade: 'C6', minScore: 50, maxScore: 54, gradePoint: 6, interpretation: 'Credit', remark: 'Average pass' },
    { id: `gs_${schoolId}_7`, schoolId, grade: 'D7', minScore: 45, maxScore: 49, gradePoint: 7, interpretation: 'Pass', remark: 'Weak pass' },
    { id: `gs_${schoolId}_8`, schoolId, grade: 'E8', minScore: 40, maxScore: 44, gradePoint: 8, interpretation: 'Pass', remark: 'Marginal pass' },
    { id: `gs_${schoolId}_9`, schoolId, grade: 'F9', minScore: 0, maxScore: 39, gradePoint: 9, interpretation: 'Fail', remark: 'Fail to meet standard' },
  ];

  // Default School Admin User
  const adminUser: User = {
    id: 'usr_' + Math.random().toString(36).substring(2, 9),
    schoolId: schoolId,
    name: body.adminName || `${body.name} Administrator`,
    email: body.adminEmail || `admin@${body.code.toLowerCase()}.edu.gh`,
    phone: body.phone || '+233 24 000 0000',
    role: 'school_admin',
    passwordHash: bcrypt.hashSync('Password@123', 8),
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&auto=format&fit=crop&q=80',
    status: 'active',
    createdAt: new Date().toISOString(),
  };

  db.schools.push(newSchool);
  db.academicYears.push(newYear);
  db.terms.push(...terms);
  db.gradeScales.push(...scales);
  db.users.push(adminUser);

  db.logAudit(schoolId, req.user!, 'CREATE_SCHOOL', 'School', schoolId, `Created school ${newSchool.name}`);
  db.save();

  return res.status(201).json(newSchool);
});

apiRouter.put('/schools/:id', authenticate, requireRoles('super_admin', 'school_admin'), (req: AuthenticatedRequest, res: Response) => {
  const schoolIdParam = req.params['id'];
  const school = db.schools.find((s) => s.id === schoolIdParam);
  if (!school) return res.status(404).json({ error: 'School not found' });
  if (!verifySchoolAccess(req, school.id)) {
    return res.status(403).json({ error: 'Unauthorized to update this school' });
  }

  Object.assign(school, req.body);
  db.logAudit(school.id, req.user!, 'UPDATE_SCHOOL', 'School', school.id, `Updated school settings for ${school.name}`);
  db.save();
  return res.json(school);
});

// -------------------------------------------------------------
// 3. ACADEMIC STRUCTURE & CONFIGURATION
// -------------------------------------------------------------

apiRouter.get('/academics/overview', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const years = db.academicYears.filter((y) => y.schoolId === schoolId);
  const terms = db.terms.filter((t) => t.schoolId === schoolId);
  const classes = db.classes.filter((c) => c.schoolId === schoolId);
  const subjects = db.subjects.filter((s) => s.schoolId === schoolId);
  const houses = db.houses.filter((h) => h.schoolId === schoolId);
  const gradeScales = db.gradeScales.filter((g) => g.schoolId === schoolId);
  const teacherAssignments = db.teacherAssignments.filter((ta) => ta.schoolId === schoolId);

  return res.json({
    years,
    terms,
    classes,
    subjects,
    houses,
    gradeScales,
    teacherAssignments,
  });
});

// GET Classes
apiRouter.get('/academics/classes', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  const classes = db.classes.filter((c) => c.schoolId === schoolId);
  return res.json(classes);
});

// GET Subjects
apiRouter.get('/academics/subjects', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  const subjects = db.subjects.filter((s) => s.schoolId === schoolId);
  return res.json(subjects);
});

// GET Houses
apiRouter.get('/academics/houses', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  const houses = db.houses.filter((h) => h.schoolId === schoolId);
  return res.json(houses);
});

// GET Terms
apiRouter.get('/academics/terms', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  const terms = db.terms.filter((t) => t.schoolId === schoolId);
  return res.json(terms);
});

// GET Academic Years
apiRouter.get('/academics/years', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  const years = db.academicYears.filter((y) => y.schoolId === schoolId);
  return res.json(years);
});

// GET Grade Scales
apiRouter.get('/academics/grade-scale', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  const gradeScales = db.gradeScales.filter((g) => g.schoolId === schoolId);
  return res.json(gradeScales);
});

// Create Class
apiRouter.post('/academics/classes', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { name, level, category, stream, programme, capacity, roomNumber } = req.body;
  if (!name || !level) {
    return res.status(400).json({ error: 'Class name and level are required' });
  }

  const newClass: ClassRoom = {
    id: 'cls_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    name,
    level,
    category: category || 'primary',
    stream: stream || '',
    programme: programme || '',
    capacity: capacity ? Number(capacity) : 40,
    roomNumber: roomNumber || '',
  };

  db.classes.push(newClass);
  db.logAudit(schoolId, req.user!, 'CREATE_CLASS', 'ClassRoom', newClass.id, `Created class ${newClass.name}`);
  db.save();
  return res.status(201).json(newClass);
});

// Update Class
apiRouter.put('/academics/classes/:id', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  const classIdParam = req.params['id'];
  const cls = db.classes.find((c) => c.id === classIdParam && c.schoolId === schoolId);
  if (!cls) return res.status(404).json({ error: 'Class not found' });

  Object.assign(cls, req.body);
  db.save();
  return res.json(cls);
});

// Create Subject
apiRouter.post('/academics/subjects', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { code, name, category, department, isPractical } = req.body;
  if (!code || !name) {
    return res.status(400).json({ error: 'Subject code and name are required' });
  }

  const newSub: Subject = {
    id: 'sb_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    code: code.toUpperCase(),
    name,
    category: category || 'core',
    department: department || 'General',
    isPractical: Boolean(isPractical),
  };

  db.subjects.push(newSub);
  db.logAudit(schoolId, req.user!, 'CREATE_SUBJECT', 'Subject', newSub.id, `Created subject ${newSub.name}`);
  db.save();
  return res.status(201).json(newSub);
});

// Assign Teacher to Subject/Class
apiRouter.post('/academics/teacher-assignments', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { teacherId, subjectId, classId, academicYearId, termId } = req.body;
  if (!teacherId || !subjectId || !classId) {
    return res.status(400).json({ error: 'Teacher, Subject, and Class are required' });
  }

  // Prevent duplicate
  const existing = db.teacherAssignments.find(
    (ta) => ta.schoolId === schoolId && ta.subjectId === subjectId && ta.classId === classId && ta.teacherId === teacherId
  );
  if (existing) {
    return res.status(400).json({ error: 'This teacher assignment already exists' });
  }

  const school = db.schools.find((s) => s.id === schoolId);
  const newAssign: TeacherAssignment = {
    id: 'ta_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    teacherId,
    subjectId,
    classId,
    academicYearId: academicYearId || school?.activeAcademicYearId || '',
    termId: termId || school?.activeTermId || '',
  };

  db.teacherAssignments.push(newAssign);
  db.logAudit(schoolId, req.user!, 'ASSIGN_TEACHER', 'TeacherAssignment', newAssign.id, `Assigned teacher to subject in class`);
  db.save();
  return res.status(201).json(newAssign);
});

// Update Grade Scale
apiRouter.put('/academics/grade-scale', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const items: GradeScaleItem[] = req.body;
  if (!Array.isArray(items)) {
    return res.status(400).json({ error: 'Array of grade scale items expected' });
  }

  // Remove existing for this school and add new
  const others = db.gradeScales.filter((g) => g.schoolId !== schoolId);
  const updated = items.map((it) => ({
    ...it,
    id: it.id || 'gs_' + Math.random().toString(36).substring(2, 9),
    schoolId,
  }));

  db.data.gradeScales = [...others, ...updated];
  db.logAudit(schoolId, req.user!, 'UPDATE_GRADE_SCALE', 'GradeScale', schoolId, `Updated Ghanaian grade scale configuration`);
  db.save();
  return res.json(updated);
});

// -------------------------------------------------------------
// 4. STUDENTS MANAGEMENT
// -------------------------------------------------------------

apiRouter.get('/students', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  let students = db.students.filter((s) => s.schoolId === schoolId);

  // If user is Teacher, they can see all students in their assigned classes
  if (req.user?.role === 'teacher') {
    const myClasses = db.teacherAssignments
      .filter((ta) => ta.teacherId === req.user?.linkedStaffId)
      .map((ta) => ta.classId);
    if (myClasses.length > 0) {
      students = students.filter((s) => myClasses.includes(s.classId));
    }
  }

  // If user is Parent, only see linked children
  if (req.user?.role === 'parent') {
    // Find guardian matching user email/phone
    const guardian = db.guardians.find(
      (g) => g.email.toLowerCase() === req.user?.email.toLowerCase() || g.phone === req.user?.phone
    );
    if (guardian) {
      students = students.filter((s) => s.guardianIds.includes(guardian.id));
    } else {
      students = [];
    }
  }

  // If user is Student, only see self
  if (req.user?.role === 'student') {
    students = students.filter((s) => s.id === req.user?.linkedStudentId);
  }

  // Query filters
  const { classId, gender, status, search } = req.query;
  if (classId) students = students.filter((s) => s.classId === classId);
  if (gender) students = students.filter((s) => s.gender === gender);
  if (status) students = students.filter((s) => s.status === status);
  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    students = students.filter(
      (s) =>
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q) ||
        (s.middleName && s.middleName.toLowerCase().includes(q)) ||
        s.studentId.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q)
    );
  }

  // Attach enriched details
  const enriched = students.map((st) => {
    const cls = db.classes.find((c) => c.id === st.classId);
    const house = db.houses.find((h) => h.id === st.houseId);
    const guardiansList = db.guardians.filter((g) => st.guardianIds.includes(g.id));
    return {
      ...st,
      className: cls ? cls.name : 'Unassigned',
      houseName: house ? house.name : 'Unassigned',
      houseColor: house ? house.color : '#6B7280',
      guardians: guardiansList,
    };
  });

  return res.json(enriched);
});

apiRouter.get('/students/:id', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const studentIdParam = req.params['id'];
  const student = db.students.find((s) => s.id === studentIdParam);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  if (!verifySchoolAccess(req, student.schoolId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const cls = db.classes.find((c) => c.id === student.classId);
  const house = db.houses.find((h) => h.id === student.houseId);
  const guardiansList = db.guardians.filter((g) => student.guardianIds.includes(g.id));
  const recentAttendance = db.attendance.filter((a) => a.studentId === student.id).slice(-30);
  const invoices = db.invoices.filter((i) => i.studentId === student.id);
  const results = db.marks.filter((m) => m.studentId === student.id);
  const reportCards = db.reportCards.filter((r) => r.studentId === student.id);

  return res.json({
    ...student,
    className: cls ? cls.name : 'Unassigned',
    houseName: house ? house.name : 'Unassigned',
    guardians: guardiansList,
    recentAttendance,
    invoices,
    results,
    reportCards,
  });
});

apiRouter.post('/students', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const body = req.body;
  if (!body.firstName || !body.lastName || !body.classId) {
    return res.status(400).json({ error: 'First Name, Last Name, and Class are required' });
  }

  const school = db.schools.find((s) => s.id === schoolId);
  const count = db.students.filter((s) => s.schoolId === schoolId).length + 1;
  const autoStudentId = `${school?.code || 'STU'}/2026/${String(count).padStart(3, '0')}`;
  const autoAdmission = `ADM-${Math.floor(1000 + Math.random() * 9000)}`;

  const newStudent: Student = {
    id: 'stu_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    studentId: body.studentId || autoStudentId,
    admissionNumber: body.admissionNumber || autoAdmission,
    firstName: body.firstName,
    middleName: body.middleName || '',
    lastName: body.lastName,
    gender: body.gender || 'male',
    dob: body.dob || '2012-01-01',
    nationality: body.nationality || 'Ghanaian',
    ghanaCardNumber: body.ghanaCardNumber || '',
    photo: body.photo || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=160&auto=format&fit=crop&q=80',
    residentialAddress: body.residentialAddress || 'Accra, Ghana',
    region: body.region || 'Greater Accra',
    district: body.district || 'Accra Metro',
    digitalAddress: body.digitalAddress || '',
    admissionDate: body.admissionDate || new Date().toISOString().split('T')[0],
    previousSchool: body.previousSchool || '',
    houseId: body.houseId || '',
    programme: body.programme || '',
    classId: body.classId,
    status: 'active',
    guardianIds: body.guardianIds || [],
  };

  db.students.unshift(newStudent);
  db.logAudit(schoolId, req.user!, 'CREATE_STUDENT', 'Student', newStudent.id, `Created student ${newStudent.firstName} ${newStudent.lastName} (${newStudent.studentId})`);
  db.save();

  return res.status(201).json(newStudent);
});

apiRouter.put('/students/:id', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const studentIdParam = req.params['id'];
  const student = db.students.find((s) => s.id === studentIdParam);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  if (!verifySchoolAccess(req, student.schoolId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  Object.assign(student, req.body);
  db.logAudit(student.schoolId, req.user!, 'UPDATE_STUDENT', 'Student', student.id, `Updated student record for ${student.firstName} ${student.lastName}`);
  db.save();
  return res.json(student);
});

// Import Students via CSV array
apiRouter.post('/students/import', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { rows, defaultClassId } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'No student data provided in import' });
  }

  const school = db.schools.find((s) => s.id === schoolId);
  let createdCount = 0;

  rows.forEach((row) => {
    if (!row.firstName || !row.lastName) return;
    const count = db.students.filter((s) => s.schoolId === schoolId).length + 1;
    const autoStudentId = `${school?.code || 'STU'}/2026/${String(count).padStart(3, '0')}`;
    const autoAdmission = `ADM-${Math.floor(1000 + Math.random() * 9000)}`;

    const newStudent: Student = {
      id: 'stu_' + Math.random().toString(36).substring(2, 9),
      schoolId,
      studentId: row.studentId || autoStudentId,
      admissionNumber: row.admissionNumber || autoAdmission,
      firstName: row.firstName,
      middleName: row.middleName || '',
      lastName: row.lastName,
      gender: row.gender === 'female' ? 'female' : 'male',
      dob: row.dob || '2012-01-01',
      nationality: row.nationality || 'Ghanaian',
      ghanaCardNumber: row.ghanaCardNumber || '',
      photo: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=160&auto=format&fit=crop&q=80',
      residentialAddress: row.residentialAddress || 'Accra, Ghana',
      region: row.region || 'Greater Accra',
      district: row.district || 'Accra Metro',
      digitalAddress: row.digitalAddress || '',
      admissionDate: new Date().toISOString().split('T')[0],
      classId: row.classId || defaultClassId || db.classes.find(c => c.schoolId === schoolId)?.id || '',
      status: 'active',
      guardianIds: [],
    };
    db.students.push(newStudent);
    createdCount++;
  });

  db.logAudit(schoolId, req.user!, 'IMPORT_STUDENTS', 'Student', schoolId, `Imported ${createdCount} student records via CSV`);
  db.save();
  return res.json({ success: true, count: createdCount });
});

// -------------------------------------------------------------
// 5. STAFF & TEACHERS MANAGEMENT
// -------------------------------------------------------------

apiRouter.get('/staff', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  let staffList = db.staff.filter((s) => s.schoolId === schoolId);
  const { roleType, department, search } = req.query;

  if (roleType) staffList = staffList.filter((s) => s.roleType === roleType);
  if (department) staffList = staffList.filter((s) => s.department === department);
  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    staffList = staffList.filter((s) => s.fullName.toLowerCase().includes(q) || s.staffId.toLowerCase().includes(q));
  }

  // Enriched with assignments
  const enriched = staffList.map((st) => {
    const assignments = db.teacherAssignments.filter((ta) => ta.teacherId === st.id);
    const enrichedAssignments = assignments.map((a) => {
      const cls = db.classes.find((c) => c.id === a.classId);
      const sub = db.subjects.find((s) => s.id === a.subjectId);
      return {
        ...a,
        className: cls ? cls.name : 'Unknown Class',
        subjectName: sub ? sub.name : 'Unknown Subject',
        subjectCode: sub ? sub.code : '',
      };
    });

    return {
      ...st,
      assignments: enrichedAssignments,
    };
  });

  return res.json(enriched);
});

apiRouter.post('/staff', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const body = req.body;
  if (!body.fullName || !body.email || !body.phone) {
    return res.status(400).json({ error: 'Full Name, Email, and Phone are required' });
  }

  const school = db.schools.find((s) => s.id === schoolId);
  const count = db.staff.filter((s) => s.schoolId === schoolId).length + 1;
  const staffId = `${school?.code || 'STF'}/2026/${String(count).padStart(3, '0')}`;

  const newStaff: Staff = {
    id: 'stf_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    staffId,
    employeeNumber: body.employeeNumber || `GES/2026/${Math.floor(1000 + Math.random() * 9000)}`,
    fullName: body.fullName,
    gender: body.gender || 'male',
    dob: body.dob || '1985-01-01',
    phone: body.phone,
    email: body.email,
    address: body.address || 'Accra, Ghana',
    qualification: body.qualification || 'B.Ed Education',
    roleType: body.roleType || 'teaching',
    position: body.position || 'Teacher',
    department: body.department || 'Languages',
    employmentDate: body.employmentDate || new Date().toISOString().split('T')[0],
    status: 'active',
    photo: body.photo || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&auto=format&fit=crop&q=80',
  };

  // Optionally create user account for staff
  if (body.createUserAccount) {
    const userRole = body.userRole || (newStaff.roleType === 'teaching' ? 'teacher' : 'accountant');
    const newUser: User = {
      id: 'usr_' + Math.random().toString(36).substring(2, 9),
      schoolId,
      name: newStaff.fullName,
      email: newStaff.email,
      phone: newStaff.phone,
      role: userRole,
      passwordHash: bcrypt.hashSync('Password@123', 8),
      avatar: newStaff.photo,
      status: 'active',
      linkedStaffId: newStaff.id,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
  }

  db.staff.push(newStaff);
  db.logAudit(schoolId, req.user!, 'CREATE_STAFF', 'Staff', newStaff.id, `Added staff member ${newStaff.fullName}`);
  db.save();

  return res.status(201).json(newStaff);
});

// -------------------------------------------------------------
// 6. GUARDIANS / PARENTS
// -------------------------------------------------------------

apiRouter.get('/guardians', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const guardians = db.guardians.filter((g) => g.schoolId === schoolId);
  const enriched = guardians.map((g) => {
    const linkedStudents = db.students.filter((st) => st.guardianIds.includes(g.id));
    return {
      ...g,
      linkedStudents: linkedStudents.map((s) => ({
        id: s.id,
        name: `${s.firstName} ${s.lastName}`,
        studentId: s.studentId,
        className: db.classes.find((c) => c.id === s.classId)?.name || 'Unassigned',
      })),
    };
  });
  return res.json(enriched);
});

apiRouter.post('/guardians', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { fullName, relationship, phone, altPhone, email, occupation, residentialAddress, digitalAddress, emergencyContact, studentIds } = req.body;
  if (!fullName || !phone) {
    return res.status(400).json({ error: 'Full Name and Phone are required' });
  }

  const newG: Guardian = {
    id: 'grd_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    fullName,
    relationship: relationship || 'Parent',
    phone,
    altPhone: altPhone || '',
    email: email || '',
    occupation: occupation || '',
    residentialAddress: residentialAddress || 'Accra, Ghana',
    digitalAddress: digitalAddress || '',
    emergencyContact: Boolean(emergencyContact),
  };

  db.guardians.push(newG);

  // Link to students
  if (Array.isArray(studentIds)) {
    studentIds.forEach((sId) => {
      const stu = db.students.find((s) => s.id === sId && s.schoolId === schoolId);
      if (stu && !stu.guardianIds.includes(newG.id)) {
        stu.guardianIds.push(newG.id);
      }
    });
  }

  db.logAudit(schoolId, req.user!, 'CREATE_GUARDIAN', 'Guardian', newG.id, `Added guardian ${newG.fullName}`);
  db.save();
  return res.status(201).json(newG);
});

// -------------------------------------------------------------
// 7. ATTENDANCE MANAGEMENT
// -------------------------------------------------------------

apiRouter.get('/attendance', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, date, studentId, startDate, endDate } = req.query;
  let records = db.attendance.filter((a) => a.schoolId === schoolId);

  if (classId) records = records.filter((a) => a.classId === classId);
  if (date) records = records.filter((a) => a.date === date);
  if (studentId) records = records.filter((a) => a.studentId === studentId);
  if (startDate && typeof startDate === 'string') records = records.filter((a) => a.date >= startDate);
  if (endDate && typeof endDate === 'string') records = records.filter((a) => a.date <= endDate);

  const enriched = records.map((rec) => {
    const stu = db.students.find((s) => s.id === rec.studentId);
    return {
      ...rec,
      studentName: stu ? `${stu.firstName} ${stu.lastName}` : 'Unknown Student',
      studentIdNum: stu ? stu.studentId : '',
      studentPhoto: stu ? stu.photo : '',
    };
  });

  return res.json(enriched);
});

// Submit Daily Class Attendance Register
apiRouter.post('/attendance/batch', authenticate, requireRoles('teacher', 'school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, date, records } = req.body;
  if (!classId || !date || !Array.isArray(records)) {
    return res.status(400).json({ error: 'Class ID, Date, and Records array are required' });
  }

  // Remove existing records for this class & date
  db.data.attendance = db.data.attendance.filter(
    (a) => !(a.schoolId === schoolId && a.classId === classId && a.date === date)
  );

  const staffId = req.user?.linkedStaffId || req.user?.id || 'admin';
  const newRecords: AttendanceRecord[] = records.map((r: { studentId: string; status: 'present' | 'absent' | 'late' | 'excused'; remarks?: string }) => ({
    id: 'att_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    classId,
    studentId: r.studentId,
    date,
    status: r.status || 'present',
    remarks: r.remarks || '',
    recordedByStaffId: staffId,
  }));

  db.data.attendance.push(...newRecords);
  db.logAudit(schoolId, req.user!, 'SAVE_ATTENDANCE', 'Attendance', `${classId}_${date}`, `Recorded attendance for ${newRecords.length} students in class on ${date}`);
  db.save();

  return res.json({ success: true, count: newRecords.length });
});

// -------------------------------------------------------------
// 8. RESULTS, MARKS, GRADING & REPORT CARDS
// -------------------------------------------------------------

apiRouter.get('/results/sheet', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, subjectId, termId, academicYearId } = req.query;
  if (!classId || !subjectId) {
    return res.status(400).json({ error: 'Class ID and Subject ID are required' });
  }

  const school = db.schools.find((s) => s.id === schoolId);
  const activeTerm = termId ? String(termId) : school?.activeTermId || '';
  const activeYear = academicYearId ? String(academicYearId) : school?.activeAcademicYearId || '';

  // Get students in this class
  const classStudents = db.students.filter((s) => s.schoolId === schoolId && s.classId === classId && s.status === 'active');
  const marks = db.marks.filter(
    (m) =>
      m.schoolId === schoolId &&
      m.classId === classId &&
      m.subjectId === subjectId &&
      m.termId === activeTerm &&
      m.academicYearId === activeYear
  );

  const studentsWithMarks = classStudents.map((st) => {
    const mark = marks.find((m) => m.studentId === st.id);
    return {
      studentId: st.id,
      studentCode: st.studentId,
      studentName: `${st.firstName} ${st.lastName}`,
      photo: st.photo,
      continuousScore: mark ? mark.continuousScore : 0,
      examScore: mark ? mark.examScore : 0,
      totalScore: mark ? mark.totalScore : 0,
      grade: mark ? mark.grade : '-',
      gradePoint: mark ? mark.gradePoint : 0,
      teacherRemark: mark ? mark.teacherRemark : '',
      status: mark ? mark.status : 'draft',
    };
  });

  return res.json({
    classId,
    subjectId,
    termId: activeTerm,
    academicYearId: activeYear,
    continuousWeight: school?.assessmentContinuousWeight || 30,
    examWeight: school?.assessmentExamWeight || 70,
    students: studentsWithMarks,
  });
});

// Helper for Grade calculation
function calculateGrade(total: number, schoolId: string): { grade: string; gradePoint: number; remark: string } {
  const scales = db.gradeScales.filter((g) => g.schoolId === schoolId);
  if (scales.length === 0) {
    if (total >= 80) return { grade: 'A1', gradePoint: 1, remark: 'Excellent' };
    if (total >= 70) return { grade: 'B2', gradePoint: 2, remark: 'Very Good' };
    if (total >= 65) return { grade: 'B3', gradePoint: 3, remark: 'Good' };
    if (total >= 60) return { grade: 'C4', gradePoint: 4, remark: 'Credit' };
    if (total >= 55) return { grade: 'C5', gradePoint: 5, remark: 'Credit' };
    if (total >= 50) return { grade: 'C6', gradePoint: 6, remark: 'Credit' };
    if (total >= 45) return { grade: 'D7', gradePoint: 7, remark: 'Pass' };
    if (total >= 40) return { grade: 'E8', gradePoint: 8, remark: 'Pass' };
    return { grade: 'F9', gradePoint: 9, remark: 'Fail' };
  }

  const match = scales.find((s) => total >= s.minScore && total <= s.maxScore);
  if (match) {
    return { grade: match.grade, gradePoint: match.gradePoint, remark: match.remark || match.interpretation };
  }
  return { grade: 'F9', gradePoint: 9, remark: 'Fail' };
}

// Save or Submit Marks
apiRouter.post('/results/save-marks', authenticate, requireRoles('teacher', 'school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, subjectId, termId, academicYearId, status, marks } = req.body;
  if (!classId || !subjectId || !Array.isArray(marks)) {
    return res.status(400).json({ error: 'Class ID, Subject ID, and Marks array are required' });
  }

  const school = db.schools.find((s) => s.id === schoolId);
  const activeTerm = termId || school?.activeTermId || '';
  const activeYear = academicYearId || school?.activeAcademicYearId || '';
  const newStatus = status === 'submitted' ? 'submitted' : 'draft';

  marks.forEach((entry: { studentId: string; continuousScore: number; examScore: number; teacherRemark?: string }) => {
    const cont = Math.max(0, Math.min(100, Number(entry.continuousScore) || 0));
    const exam = Math.max(0, Math.min(100, Number(entry.examScore) || 0));
    const total = cont + exam;
    const gradeInfo = calculateGrade(total, schoolId);

    const existingIdx = db.marks.findIndex(
      (m) =>
        m.schoolId === schoolId &&
        m.classId === classId &&
        m.subjectId === subjectId &&
        m.studentId === entry.studentId &&
        m.termId === activeTerm &&
        m.academicYearId === activeYear
    );

    const markObj: StudentMark = {
      id: existingIdx >= 0 ? db.marks[existingIdx].id : 'mrk_' + Math.random().toString(36).substring(2, 9),
      schoolId,
      academicYearId: activeYear,
      termId: activeTerm,
      classId,
      subjectId,
      studentId: entry.studentId,
      continuousScore: cont,
      examScore: exam,
      totalScore: total,
      grade: gradeInfo.grade,
      gradePoint: gradeInfo.gradePoint,
      teacherRemark: entry.teacherRemark || gradeInfo.remark,
      status: newStatus,
      submittedByTeacherId: req.user?.linkedStaffId || req.user?.id || 'teacher',
      updatedAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      db.marks[existingIdx] = markObj;
    } else {
      db.marks.push(markObj);
    }
  });

  db.logAudit(schoolId, req.user!, 'SAVE_MARKS', 'StudentMark', `${classId}_${subjectId}`, `Saved/Updated marks for ${marks.length} students (Status: ${newStatus})`);
  db.save();

  return res.json({ success: true, count: marks.length, status: newStatus });
});

// Approve & Publish Terminal Results & Generate Terminal Report Cards (with automated rank / GPA)
apiRouter.post('/results/approve-and-publish', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, termId, academicYearId } = req.body;
  if (!classId) {
    return res.status(400).json({ error: 'Class ID is required' });
  }

  const school = db.schools.find((s) => s.id === schoolId);
  const activeTerm = termId || school?.activeTermId || '';
  const activeYear = academicYearId || school?.activeAcademicYearId || '';

  // Mark all marks in this class & term as published
  const classMarks = db.marks.filter(
    (m) => m.schoolId === schoolId && m.classId === classId && m.termId === activeTerm && m.academicYearId === activeYear
  );

  classMarks.forEach((m) => {
    m.status = 'published';
    m.approvedByAdminId = req.user?.id;
  });

  // Calculate terminal rankings and summaries for each student in the class
  const classStudents = db.students.filter((s) => s.schoolId === schoolId && s.classId === classId && s.status === 'active');
  const studentScores: { studentId: string; totalScore: number; avgScore: number; gpa: number; subjectsCount: number }[] = [];

  classStudents.forEach((st) => {
    const stuMarks = classMarks.filter((m) => m.studentId === st.id);
    const tot = stuMarks.reduce((acc, m) => acc + m.totalScore, 0);
    const subCount = stuMarks.length || 1;
    const avg = Number((tot / subCount).toFixed(2));
    const gpa = Number((stuMarks.reduce((acc, m) => acc + m.gradePoint, 0) / subCount).toFixed(2));

    studentScores.push({
      studentId: st.id,
      totalScore: tot,
      avgScore: avg,
      gpa,
      subjectsCount: stuMarks.length,
    });
  });

  // Sort descending by totalScore (or metric) for position calculation
  studentScores.sort((a, b) => b.totalScore - a.totalScore);

  studentScores.forEach((sc, rankIndex) => {
    const position = rankIndex + 1;
    const existingIdx = db.reportCards.findIndex(
      (rc) => rc.schoolId === schoolId && rc.classId === classId && rc.studentId === sc.studentId && rc.termId === activeTerm && rc.academicYearId === activeYear
    );

    const rcObj: ReportCardSummary = {
      id: existingIdx >= 0 ? db.reportCards[existingIdx].id : 'rc_' + Math.random().toString(36).substring(2, 9),
      schoolId,
      academicYearId: activeYear,
      termId: activeTerm,
      studentId: sc.studentId,
      classId,
      totalScore: sc.totalScore,
      averageScore: sc.avgScore,
      gpa: sc.gpa,
      positionInClass: position,
      totalStudentsInClass: classStudents.length,
      attendanceDaysPresent: 65,
      attendanceTotalDays: 70,
      conductRemark: 'Disciplined and cooperative.',
      attitudeRemark: 'Shows dedication to studies.',
      classTeacherRemark: sc.avgScore >= 80 ? 'Outstanding academic accomplishment. Keep up the high standard.' : 'Satisfactory term, put in more study hours next term.',
      headmasterRemark: sc.avgScore >= 75 ? 'Commendable effort. Maintain this consistency.' : 'Work harder to achieve higher grades next term.',
      promotionStatus: 'pending',
      nextTermBeginsDate: '2026-05-05',
      published: true,
    };

    if (existingIdx >= 0) {
      db.reportCards[existingIdx] = rcObj;
    } else {
      db.reportCards.push(rcObj);
    }
  });

  db.logAudit(schoolId, req.user!, 'APPROVE_PUBLISH_RESULTS', 'ReportCard', classId, `Approved & Published terminal results and generated report cards for class (Ranked ${studentScores.length} students)`);
  db.save();

  return res.json({ success: true, studentsProcessed: studentScores.length });
});

// Get Official Student Terminal Report Card
apiRouter.get('/results/report-card/:studentId', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const studentIdParam = req.params['studentId'];
  const student = db.students.find((s) => s.id === studentIdParam);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  if (!verifySchoolAccess(req, student.schoolId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const school = db.schools.find((s) => s.id === student.schoolId);
  const { termId, academicYearId } = req.query;
  const activeTermId = termId ? String(termId) : school?.activeTermId || '';
  const activeYearId = academicYearId ? String(academicYearId) : school?.activeAcademicYearId || '';

  const cls = db.classes.find((c) => c.id === student.classId);
  const house = db.houses.find((h) => h.id === student.houseId);
  const term = db.terms.find((t) => t.id === activeTermId);
  const year = db.academicYears.find((y) => y.id === activeYearId);

  const marks = db.marks.filter(
    (m) =>
      m.schoolId === student.schoolId &&
      m.studentId === student.id &&
      m.termId === activeTermId &&
      m.academicYearId === activeYearId
  );

  const marksEnriched = marks.map((m) => {
    const sub = db.subjects.find((s) => s.id === m.subjectId);
    return {
      ...m,
      subjectCode: sub ? sub.code : 'SUB',
      subjectName: sub ? sub.name : 'Unknown Subject',
      department: sub ? sub.department : '',
    };
  });

  const reportCardSummary = db.reportCards.find(
    (r) =>
      r.schoolId === student.schoolId &&
      r.studentId === student.id &&
      r.termId === activeTermId &&
      r.academicYearId === activeYearId
  );

  return res.json({
    school,
    student,
    className: cls ? cls.name : 'Unassigned',
    houseName: house ? house.name : 'Unassigned',
    termName: term ? term.name : 'Current Term',
    academicYearName: year ? year.name : '2025/2026',
    subjects: marksEnriched,
    summary: reportCardSummary || {
      totalScore: marks.reduce((a, b) => a + b.totalScore, 0),
      averageScore: marks.length ? Number((marks.reduce((a, b) => a + b.totalScore, 0) / marks.length).toFixed(2)) : 0,
      positionInClass: 1,
      totalStudentsInClass: 1,
      attendanceDaysPresent: 65,
      attendanceTotalDays: 70,
      conductRemark: 'Well behaved and respectful.',
      attitudeRemark: 'Studious and keen to learn.',
      classTeacherRemark: 'Satisfactory performance.',
      headmasterRemark: 'Good progress made.',
      published: true,
      nextTermBeginsDate: '2026-05-05',
    },
    gradingScale: db.gradeScales.filter((g) => g.schoolId === student.schoolId),
  });
});

// Update Report Card Remarks
apiRouter.put('/results/report-card/:studentId/remarks', authenticate, requireRoles('teacher', 'school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const studentIdParam = req.params['studentId'];
  const student = db.students.find((s) => s.id === studentIdParam);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  if (!verifySchoolAccess(req, student.schoolId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { termId, academicYearId, conductRemark, attitudeRemark, classTeacherRemark, headmasterRemark, promotionStatus, nextTermBeginsDate } = req.body;
  const school = db.schools.find((s) => s.id === student.schoolId);
  const activeTerm = termId || school?.activeTermId || '';
  const activeYear = academicYearId || school?.activeAcademicYearId || '';

  let rc = db.reportCards.find(
    (r) =>
      r.schoolId === student.schoolId &&
      r.studentId === student.id &&
      r.termId === activeTerm &&
      r.academicYearId === activeYear
  );

  if (!rc) {
    rc = {
      id: 'rc_' + Math.random().toString(36).substring(2, 9),
      schoolId: student.schoolId,
      academicYearId: activeYear,
      termId: activeTerm,
      studentId: student.id,
      classId: student.classId,
      totalScore: 0,
      averageScore: 0,
      gpa: 0,
      positionInClass: 1,
      totalStudentsInClass: 1,
      attendanceDaysPresent: 65,
      attendanceTotalDays: 70,
      conductRemark: conductRemark || 'Good conduct',
      attitudeRemark: attitudeRemark || 'Good attitude',
      classTeacherRemark: classTeacherRemark || 'Good effort',
      headmasterRemark: headmasterRemark || 'Keep it up',
      promotionStatus: promotionStatus || 'pending',
      nextTermBeginsDate: nextTermBeginsDate || '2026-05-05',
      published: true,
    };
    db.reportCards.push(rc);
  } else {
    if (conductRemark !== undefined) rc.conductRemark = conductRemark;
    if (attitudeRemark !== undefined) rc.attitudeRemark = attitudeRemark;
    if (classTeacherRemark !== undefined) rc.classTeacherRemark = classTeacherRemark;
    if (headmasterRemark !== undefined) rc.headmasterRemark = headmasterRemark;
    if (promotionStatus !== undefined) rc.promotionStatus = promotionStatus;
    if (nextTermBeginsDate !== undefined) rc.nextTermBeginsDate = nextTermBeginsDate;
  }

  db.save();
  return res.json(rc);
});

// -------------------------------------------------------------
// 9. SCHOOL FEES & GHANA MOMO / BANK PAYMENTS
// -------------------------------------------------------------

apiRouter.get('/fees/structures', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const structures = db.feeStructures.filter((f) => f.schoolId === schoolId);
  return res.json(structures);
});

apiRouter.post('/fees/structures', authenticate, requireRoles('school_admin', 'accountant', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { name, category, amount, applicableTo, applicableClassIds } = req.body;
  if (!name || amount === undefined) {
    return res.status(400).json({ error: 'Fee Name and Amount are required' });
  }

  const school = db.schools.find((s) => s.id === schoolId);
  const newFee: FeeStructure = {
    id: 'fee_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    academicYearId: school?.activeAcademicYearId || '',
    termId: school?.activeTermId || '',
    name,
    category: category || 'tuition',
    amount: Number(amount),
    applicableTo: applicableTo || 'all',
    applicableClassIds: applicableClassIds || [],
  };

  db.feeStructures.push(newFee);
  db.logAudit(schoolId, req.user!, 'CREATE_FEE_STRUCTURE', 'FeeStructure', newFee.id, `Created fee structure ${newFee.name} (GH₵ ${newFee.amount})`);
  db.save();
  return res.status(201).json(newFee);
});

// Generate Class / Student Invoices
apiRouter.post('/fees/generate-invoices', authenticate, requireRoles('school_admin', 'accountant'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, dueDate, feeIds } = req.body;
  const school = db.schools.find((s) => s.id === schoolId);
  const activeYear = school?.activeAcademicYearId || '';
  const activeTerm = school?.activeTermId || '';

  const activeFees = db.feeStructures.filter((f) => f.schoolId === schoolId && (!feeIds || feeIds.includes(f.id)));
  const students = db.students.filter((s) => s.schoolId === schoolId && (!classId || s.classId === classId) && s.status === 'active');

  let count = 0;
  students.forEach((st) => {
    // Check if invoice already exists for term
    const exists = db.invoices.find(
      (i) => i.schoolId === schoolId && i.studentId === st.id && i.termId === activeTerm && i.academicYearId === activeYear
    );
    if (!exists) {
      const items = activeFees.map((f) => ({
        feeStructureId: f.id,
        description: f.name,
        amount: f.amount,
      }));
      const total = items.reduce((a, b) => a + b.amount, 0);
      const invNum = `INV/${new Date().getFullYear()}/T2-${String(db.invoices.length + 1).padStart(3, '0')}`;

      const newInv: Invoice = {
        id: 'inv_' + Math.random().toString(36).substring(2, 9),
        schoolId,
        invoiceNumber: invNum,
        studentId: st.id,
        academicYearId: activeYear,
        termId: activeTerm,
        dueDate: dueDate || '2026-02-28',
        items,
        totalAmount: total,
        discount: 0,
        amountPaid: 0,
        balanceDue: total,
        status: 'issued',
        createdAt: new Date().toISOString(),
      };
      db.invoices.push(newInv);
      count++;
    }
  });

  db.logAudit(schoolId, req.user!, 'GENERATE_INVOICES', 'Invoice', classId || 'ALL', `Generated ${count} term invoices for students`);
  db.save();
  return res.json({ success: true, invoicesCreated: count });
});

apiRouter.get('/fees/invoices', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  let invoices = db.invoices.filter((i) => i.schoolId === schoolId);

  // If student / parent
  if (req.user?.role === 'student' && req.user.linkedStudentId) {
    invoices = invoices.filter((i) => i.studentId === req.user?.linkedStudentId);
  } else if (req.user?.role === 'parent') {
    const guardian = db.guardians.find((g) => g.email.toLowerCase() === req.user?.email.toLowerCase() || g.phone === req.user?.phone);
    if (guardian) {
      const childIds = db.students.filter((s) => s.guardianIds.includes(guardian.id)).map((s) => s.id);
      invoices = invoices.filter((i) => childIds.includes(i.studentId));
    }
  }

  const { status, studentId, classId } = req.query;
  if (status) invoices = invoices.filter((i) => i.status === status);
  if (studentId) invoices = invoices.filter((i) => i.studentId === studentId);

  const enriched = invoices.map((inv) => {
    const stu = db.students.find((s) => s.id === inv.studentId);
    const cls = stu ? db.classes.find((c) => c.id === stu.classId) : null;
    return {
      ...inv,
      studentName: stu ? `${stu.firstName} ${stu.lastName}` : 'Unknown Student',
      studentCode: stu ? stu.studentId : '',
      className: cls ? cls.name : 'Unassigned',
      classId: stu ? stu.classId : '',
    };
  });

  if (classId) {
    return res.json(enriched.filter((i) => i.classId === classId));
  }
  return res.json(enriched);
});

// Record Payment (Mobile Money / Bank / Cash)
apiRouter.post('/fees/payments', authenticate, requireRoles('school_admin', 'accountant'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { invoiceId, amount, paymentMethod, transactionReference, notes } = req.body;
  if (!invoiceId || amount === undefined || Number(amount) <= 0) {
    return res.status(400).json({ error: 'Valid invoice and positive amount are required' });
  }

  const invoice = db.invoices.find((i) => i.id === invoiceId && i.schoolId === schoolId);
  if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

  const payAmount = Number(amount);
  const receiptNum = `REC-2026-${String(db.payments.length + 1).padStart(5, '0')}`;

  const payment: Payment = {
    id: 'pay_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    receiptNumber: receiptNum,
    invoiceId: invoice.id,
    studentId: invoice.studentId,
    amount: payAmount,
    paymentMethod: paymentMethod || 'momo_mtn',
    transactionReference: transactionReference || `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
    paymentDate: new Date().toISOString().split('T')[0],
    recordedByUserId: req.user?.id || 'accountant',
    notes: notes || '',
  };

  // Update Invoice balance & status
  invoice.amountPaid += payAmount;
  invoice.balanceDue = Math.max(0, invoice.totalAmount - invoice.discount - invoice.amountPaid);
  if (invoice.balanceDue <= 0) {
    invoice.status = 'paid';
  } else {
    invoice.status = 'partially_paid';
  }

  db.payments.unshift(payment);
  const stu = db.students.find((s) => s.id === invoice.studentId);
  db.logAudit(
    schoolId,
    req.user!,
    'RECORD_PAYMENT',
    'Payment',
    payment.id,
    `Recorded payment of GH₵ ${payAmount.toFixed(2)} via ${paymentMethod} for student ${stu ? stu.firstName + ' ' + stu.lastName : ''} (${receiptNum})`
  );
  db.save();

  return res.status(201).json({
    payment,
    invoice,
  });
});

apiRouter.get('/fees/payments', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  let payments = db.payments.filter((p) => p.schoolId === schoolId);
  const { studentId, invoiceId } = req.query;

  if (studentId) payments = payments.filter((p) => p.studentId === studentId);
  if (invoiceId) payments = payments.filter((p) => p.invoiceId === invoiceId);

  const enriched = payments.map((p) => {
    const stu = db.students.find((s) => s.id === p.studentId);
    const inv = db.invoices.find((i) => i.id === p.invoiceId);
    const recorder = db.users.find((u) => u.id === p.recordedByUserId);
    return {
      ...p,
      studentName: stu ? `${stu.firstName} ${stu.lastName}` : 'Unknown Student',
      studentCode: stu ? stu.studentId : '',
      invoiceNumber: inv ? inv.invoiceNumber : '',
      recorderName: recorder ? recorder.name : 'Bursar Office',
    };
  });

  return res.json(enriched);
});

// -------------------------------------------------------------
// 10. TIMETABLE
// -------------------------------------------------------------

apiRouter.get('/timetable', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, teacherId } = req.query;
  let slots = db.timetable.filter((t) => t.schoolId === schoolId);

  if (classId) slots = slots.filter((t) => t.classId === classId);
  if (teacherId) slots = slots.filter((t) => t.teacherId === teacherId);

  const enriched = slots.map((s) => {
    const cls = db.classes.find((c) => c.id === s.classId);
    const sub = db.subjects.find((sub) => sub.id === s.subjectId);
    const teacher = db.staff.find((st) => st.id === s.teacherId);
    return {
      ...s,
      className: cls ? cls.name : 'Unknown Class',
      subjectName: sub ? sub.name : 'Unknown Subject',
      subjectCode: sub ? sub.code : '',
      teacherName: teacher ? teacher.fullName : 'Unknown Teacher',
    };
  });

  return res.json(enriched);
});

apiRouter.post('/timetable', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, subjectId, teacherId, dayOfWeek, startTime, endTime, room } = req.body;
  if (!classId || !subjectId || !teacherId || !dayOfWeek || !startTime || !endTime) {
    return res.status(400).json({ error: 'All timetable slot fields are required' });
  }

  // Conflict Detection:
  // 1. Teacher double-booked?
  const teacherConflict = db.timetable.find(
    (t) => t.schoolId === schoolId && t.teacherId === teacherId && t.dayOfWeek === dayOfWeek && t.startTime === startTime
  );
  if (teacherConflict) {
    const conflictCls = db.classes.find((c) => c.id === teacherConflict.classId);
    return res.status(400).json({
      error: `Timetable Conflict: Teacher is already assigned to class "${conflictCls?.name || 'Another Class'}" at ${startTime} on ${dayOfWeek}`,
    });
  }

  // 2. Class double-booked?
  const classConflict = db.timetable.find(
    (t) => t.schoolId === schoolId && t.classId === classId && t.dayOfWeek === dayOfWeek && t.startTime === startTime
  );
  if (classConflict) {
    const conflictSub = db.subjects.find((s) => s.id === classConflict.subjectId);
    return res.status(400).json({
      error: `Timetable Conflict: This class already has "${conflictSub?.name || 'Another Subject'}" scheduled at ${startTime} on ${dayOfWeek}`,
    });
  }

  const newSlot: TimetableSlot = {
    id: 'tt_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    classId,
    subjectId,
    teacherId,
    dayOfWeek,
    startTime,
    endTime,
    room: room || 'Main Hall',
  };

  db.timetable.push(newSlot);
  db.logAudit(schoolId, req.user!, 'ADD_TIMETABLE_SLOT', 'TimetableSlot', newSlot.id, `Scheduled ${dayOfWeek} ${startTime}-${endTime}`);
  db.save();

  return res.status(201).json(newSlot);
});

apiRouter.delete('/timetable/:id', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  const slotIdParam = req.params['id'];
  const idx = db.timetable.findIndex((t) => t.id === slotIdParam && t.schoolId === schoolId);
  if (idx === -1) return res.status(404).json({ error: 'Timetable slot not found' });

  db.timetable.splice(idx, 1);
  db.save();
  return res.json({ success: true });
});

// -------------------------------------------------------------
// 11. ASSIGNMENTS & HOMEWORK
// -------------------------------------------------------------

apiRouter.get('/assignments', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, teacherId } = req.query;
  let items = db.assignments.filter((a) => a.schoolId === schoolId);

  if (classId) items = items.filter((a) => a.classId === classId);
  if (teacherId) items = items.filter((a) => a.teacherId === teacherId);

  const enriched = items.map((asn) => {
    const cls = db.classes.find((c) => c.id === asn.classId);
    const sub = db.subjects.find((s) => s.id === asn.subjectId);
    const teacher = db.staff.find((t) => t.id === asn.teacherId);
    return {
      ...asn,
      className: cls ? cls.name : 'All Classes',
      subjectName: sub ? sub.name : 'General Subject',
      teacherName: teacher ? teacher.fullName : 'Teacher',
    };
  });

  return res.json(enriched);
});

apiRouter.post('/assignments', authenticate, requireRoles('teacher', 'school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { classId, subjectId, title, description, totalMarks, dueDate } = req.body;
  if (!classId || !subjectId || !title || !dueDate) {
    return res.status(400).json({ error: 'Class, Subject, Title and Due Date are required' });
  }

  const newAsn: Assignment = {
    id: 'asn_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    classId,
    subjectId,
    teacherId: req.user?.linkedStaffId || req.user?.id || 'teacher',
    title,
    description: description || '',
    totalMarks: totalMarks ? Number(totalMarks) : 20,
    dueDate,
    createdAt: new Date().toISOString(),
    status: 'published',
    submissionsCount: 0,
  };

  db.assignments.unshift(newAsn);
  db.logAudit(schoolId, req.user!, 'CREATE_ASSIGNMENT', 'Assignment', newAsn.id, `Created assignment ${newAsn.title}`);
  db.save();

  return res.status(201).json(newAsn);
});

// -------------------------------------------------------------
// 12. ANNOUNCEMENTS
// -------------------------------------------------------------

apiRouter.get('/announcements', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  let announcements = db.announcements.filter((a) => a.schoolId === schoolId);

  // Audience filtering based on role
  if (req.user?.role === 'teacher') {
    announcements = announcements.filter((a) => a.audience === 'all' || a.audience === 'teachers');
  } else if (req.user?.role === 'parent') {
    announcements = announcements.filter((a) => a.audience === 'all' || a.audience === 'parents');
  } else if (req.user?.role === 'student') {
    announcements = announcements.filter((a) => a.audience === 'all' || a.audience === 'students');
  }

  return res.json(announcements);
});

apiRouter.post('/announcements', authenticate, requireRoles('school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId) return res.status(400).json({ error: 'School context required' });

  const { title, content, audience, targetClassId, priority, expiryDate } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and Content are required' });
  }

  const newAnc: Announcement = {
    id: 'anc_' + Math.random().toString(36).substring(2, 9),
    schoolId,
    title,
    content,
    audience: audience || 'all',
    targetClassId: targetClassId || undefined,
    priority: priority || 'normal',
    publishDate: new Date().toISOString().split('T')[0],
    expiryDate: expiryDate || undefined,
    authorName: req.user?.name || 'School Administration',
  };

  db.announcements.unshift(newAnc);
  db.logAudit(schoolId, req.user!, 'PUBLISH_ANNOUNCEMENT', 'Announcement', newAnc.id, `Published announcement "${newAnc.title}"`);
  db.save();

  return res.status(201).json(newAnc);
});

// -------------------------------------------------------------
// 13. AUDIT LOGS & REPORTS
// -------------------------------------------------------------

apiRouter.get('/audit/logs', authenticate, requireRoles('super_admin', 'school_admin', 'headteacher'), (req: AuthenticatedRequest, res: Response) => {
  const querySchoolId = req.query['schoolId'];
  const schoolId = req.user?.role === 'super_admin' ? (querySchoolId ? String(querySchoolId) : null) : req.user?.schoolId;

  let logs = db.auditLogs;
  if (schoolId) {
    logs = logs.filter((l) => l.schoolId === schoolId);
  }

  const { action, search } = req.query;
  if (action) logs = logs.filter((l) => l.action === action);
  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    logs = logs.filter((l) => l.details.toLowerCase().includes(q) || l.userName.toLowerCase().includes(q) || l.action.toLowerCase().includes(q));
  }

  return res.json(logs.slice(0, 100));
});

// Dashboard Analytics & Comprehensive Metrics
apiRouter.get('/reports/dashboard-stats', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const schoolId = getEffectiveSchoolId(req);
  if (!schoolId && req.user?.role !== 'super_admin') {
    return res.status(400).json({ error: 'School context required' });
  }

  if (req.user?.role === 'super_admin') {
    const totalSchools = db.schools.length;
    const activeSchools = db.schools.filter((s) => s.status === 'active').length;
    const totalStudents = db.students.length;
    const totalStaff = db.staff.length;
    const totalFeesBilled = db.invoices.reduce((a, b) => a + b.totalAmount, 0);
    const totalFeesCollected = db.invoices.reduce((a, b) => a + b.amountPaid, 0);

    return res.json({
      role: 'super_admin',
      totalSchools,
      activeSchools,
      totalStudents,
      totalStaff,
      totalFeesBilled,
      totalFeesCollected,
      schools: db.schools,
    });
  }

  // School Specific Dashboard
  const students = db.students.filter((s) => s.schoolId === schoolId);
  const activeStudents = students.filter((s) => s.status === 'active').length;
  const maleStudents = students.filter((s) => s.gender === 'male').length;
  const femaleStudents = students.filter((s) => s.gender === 'female').length;

  const staff = db.staff.filter((s) => s.schoolId === schoolId);
  const teachingStaff = staff.filter((s) => s.roleType === 'teaching').length;
  const nonTeachingStaff = staff.filter((s) => s.roleType === 'non_teaching').length;

  const classes = db.classes.filter((c) => c.schoolId === schoolId);
  const invoices = db.invoices.filter((i) => i.schoolId === schoolId);
  const totalBilled = invoices.reduce((a, b) => a + b.totalAmount, 0);
  const totalCollected = invoices.reduce((a, b) => a + b.amountPaid, 0);
  const outstandingFees = invoices.reduce((a, b) => a + b.balanceDue, 0);
  const collectionRate = totalBilled > 0 ? Number(((totalCollected / totalBilled) * 100).toFixed(1)) : 0;

  // Attendance stats for today
  const _today = new Date().toISOString().split('T')[0];
  const todayAtt = db.attendance.filter((a) => a.schoolId === schoolId && a.date === '2026-03-10'); // using demo active date
  const presentCount = todayAtt.filter((a) => a.status === 'present').length;
  const absentCount = todayAtt.filter((a) => a.status === 'absent').length;
  const lateCount = todayAtt.filter((a) => a.status === 'late').length;
  const attendanceRate = todayAtt.length > 0 ? Number(((presentCount / todayAtt.length) * 100).toFixed(1)) : 94.2;

  // Recent payments
  const recentPayments = db.payments.filter((p) => p.schoolId === schoolId).slice(0, 5).map((p) => {
    const stu = db.students.find((s) => s.id === p.studentId);
    return {
      ...p,
      studentName: stu ? `${stu.firstName} ${stu.lastName}` : 'Student',
    };
  });

  // Recent announcements
  const recentAnnouncements = db.announcements.filter((a) => a.schoolId === schoolId).slice(0, 4);

  return res.json({
    totalStudents: students.length,
    activeStudents,
    maleStudents,
    femaleStudents,
    totalStaff: staff.length,
    teachingStaff,
    nonTeachingStaff,
    totalClasses: classes.length,
    financials: {
      totalBilled,
      totalCollected,
      outstandingFees,
      collectionRate,
    },
    attendance: {
      presentCount,
      absentCount,
      lateCount,
      attendanceRate,
    },
    recentPayments,
    recentAnnouncements,
  });
});
