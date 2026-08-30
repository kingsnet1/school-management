import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';

export type UserRole =
  | 'super_admin'
  | 'school_admin'
  | 'headteacher'
  | 'teacher'
  | 'accountant'
  | 'parent'
  | 'student';

export interface School {
  id: string;
  name: string;
  code: string;
  motto: string;
  logo: string;
  schoolType: 'basic' | 'shs' | 'combined';
  ownership: 'public' | 'private';
  residenceType: 'day' | 'boarding' | 'day_and_boarding';
  region: string;
  district: string;
  digitalAddress: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  principalName: string;
  activeAcademicYearId: string;
  activeTermId: string;
  assessmentContinuousWeight: number; // e.g. 30
  assessmentExamWeight: number; // e.g. 70
  rankingEnabled: boolean;
  rankingMetric: 'total' | 'average' | 'gpa';
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface User {
  id: string;
  schoolId: string | null; // null for super_admin
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  passwordHash: string;
  avatar: string;
  status: 'active' | 'inactive';
  linkedStudentId?: string; // for student/parent
  linkedStaffId?: string; // for teacher/accountant/headteacher
  createdAt: string;
}

export interface AcademicYear {
  id: string;
  schoolId: string;
  name: string; // e.g. "2025/2026"
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'upcoming';
}

export interface Term {
  id: string;
  schoolId: string;
  academicYearId: string;
  name: string; // e.g. "First Term", "Second Term", "Third Term" or "Semester 1"
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface GradeScaleItem {
  id: string;
  schoolId: string;
  grade: string; // e.g. "A1", "B2", "B3", "C4", "C5", "C6", "D7", "E8", "F9"
  minScore: number;
  maxScore: number;
  gradePoint: number;
  interpretation: string; // "Excellent", "Very Good", "Credit", "Pass", "Fail"
  remark: string;
}

export interface ClassRoom {
  id: string;
  schoolId: string;
  name: string; // e.g. "Basic 7 (JHS 1)", "SHS 1 General Science A"
  level: string; // "Basic 1", "JHS 2", "SHS 1", etc.
  category: 'primary' | 'jhs' | 'shs';
  stream?: string; // "A", "B", "Gold", "Green"
  programme?: string; // "General Science", "General Arts", "Business", "Home Economics", "Visual Arts"
  capacity: number;
  classTeacherId?: string; // Staff ID
  roomNumber?: string;
}

export interface House {
  id: string;
  schoolId: string;
  name: string; // e.g. "Aggrey House", "Guggisberg House", "Nkrumah House", "Yaa Asantewaa"
  color: string;
  houseMaster?: string;
}

export interface Subject {
  id: string;
  schoolId: string;
  code: string; // e.g. "ENG101", "MATH101", "INT-SCI"
  name: string; // "English Language", "Mathematics", "Integrated Science", "Social Studies"
  category: 'core' | 'elective';
  department: string;
  isPractical: boolean;
}

export interface TeacherAssignment {
  id: string;
  schoolId: string;
  teacherId: string;
  subjectId: string;
  classId: string;
  academicYearId: string;
  termId: string;
}

export interface Guardian {
  id: string;
  schoolId: string;
  fullName: string;
  relationship: string; // "Father", "Mother", "Guardian", "Uncle", "Aunt"
  phone: string;
  altPhone?: string;
  email: string;
  occupation: string;
  residentialAddress: string;
  digitalAddress?: string;
  emergencyContact: boolean;
}

export interface Student {
  id: string;
  schoolId: string;
  studentId: string; // e.g. "STU/2026/001"
  admissionNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  gender: 'male' | 'female';
  dob: string;
  nationality: string;
  ghanaCardNumber?: string;
  photo: string;
  phone?: string;
  email?: string;
  residentialAddress: string;
  region: string;
  district: string;
  digitalAddress?: string;
  admissionDate: string;
  previousSchool?: string;
  houseId?: string;
  programme?: string;
  classId: string;
  status: 'active' | 'graduated' | 'transferred' | 'suspended' | 'withdrawn';
  guardianIds: string[];
}

export interface Staff {
  id: string;
  schoolId: string;
  staffId: string; // e.g. "STF/2024/012"
  employeeNumber: string;
  fullName: string;
  gender: 'male' | 'female';
  dob: string;
  phone: string;
  email: string;
  address: string;
  qualification: string; // "B.Ed Mathematics", "M.Sc Physics", "Diploma in Basic Education"
  roleType: 'teaching' | 'non_teaching';
  position: string; // "Senior Tutor", "Head of Department", "Bursar", "Librarian"
  department: string;
  employmentDate: string;
  status: 'active' | 'on_leave' | 'resigned' | 'retired';
  photo: string;
}

export interface AttendanceRecord {
  id: string;
  schoolId: string;
  classId: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'late' | 'excused';
  remarks?: string;
  recordedByStaffId: string;
}

export interface StudentMark {
  id: string;
  schoolId: string;
  academicYearId: string;
  termId: string;
  classId: string;
  subjectId: string;
  studentId: string;
  continuousScore: number; // Max 30 or configured weight (Class tests, homework, projects)
  examScore: number; // Max 70 or configured weight
  totalScore: number; // Computed
  grade: string; // "A1", "B2", etc.
  gradePoint: number;
  teacherRemark: string;
  status: 'draft' | 'submitted' | 'approved' | 'published';
  submittedByTeacherId: string;
  approvedByAdminId?: string;
  updatedAt: string;
}

export interface ReportCardSummary {
  id: string;
  schoolId: string;
  academicYearId: string;
  termId: string;
  studentId: string;
  classId: string;
  totalScore: number;
  averageScore: number;
  gpa: number;
  positionInClass: number;
  totalStudentsInClass: number;
  attendanceDaysPresent: number;
  attendanceTotalDays: number;
  conductRemark: string;
  attitudeRemark: string;
  classTeacherRemark: string;
  headmasterRemark: string;
  promotionStatus?: 'promoted' | 'repeated' | 'advanced_on_probation' | 'pending';
  nextTermBeginsDate?: string;
  published: boolean;
}

export interface FeeStructure {
  id: string;
  schoolId: string;
  academicYearId: string;
  termId: string;
  name: string; // "Tuition", "PTA Levy", "ICT & Science Lab", "Boarding & Feeding", "Sports & Culture"
  category: 'tuition' | 'pta' | 'ict' | 'boarding' | 'feeding' | 'exam' | 'library' | 'other';
  amount: number;
  applicableTo: 'all' | 'class' | 'programme' | 'boarding_only' | 'day_only';
  applicableClassIds?: string[];
  applicableProgramme?: string;
}

export interface Invoice {
  id: string;
  schoolId: string;
  invoiceNumber: string; // "INV-2026-0001"
  studentId: string;
  academicYearId: string;
  termId: string;
  dueDate: string;
  items: {
    feeStructureId?: string;
    description: string;
    amount: number;
  }[];
  totalAmount: number;
  discount: number;
  amountPaid: number;
  balanceDue: number;
  status: 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled';
  createdAt: string;
}

export interface Payment {
  id: string;
  schoolId: string;
  receiptNumber: string; // "REC-2026-0001"
  invoiceId: string;
  studentId: string;
  amount: number;
  paymentMethod: 'momo_mtn' | 'momo_telecel' | 'momo_at' | 'bank_deposit' | 'cash' | 'card' | 'cheque';
  transactionReference: string; // e.g. MoMo Transaction ID or Bank Slip No
  paymentDate: string;
  recordedByUserId: string;
  notes?: string;
}

export interface TimetableSlot {
  id: string;
  schoolId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  startTime: string; // "08:00"
  endTime: string; // "09:00"
  room: string;
}

export interface Assignment {
  id: string;
  schoolId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  description: string;
  totalMarks: number;
  dueDate: string;
  createdAt: string;
  status: 'published' | 'closed';
  submissionsCount?: number;
}

export interface Announcement {
  id: string;
  schoolId: string;
  title: string;
  content: string;
  audience: 'all' | 'teachers' | 'students' | 'parents' | 'class';
  targetClassId?: string;
  priority: 'normal' | 'high' | 'urgent';
  publishDate: string;
  expiryDate?: string;
  authorName: string;
}

export interface AuditLog {
  id: string;
  schoolId: string | null;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  entity: string;
  entityId: string;
  details: string;
  ipAddress?: string;
  timestamp: string;
}

interface DatabaseSchema {
  schools: School[];
  users: User[];
  academicYears: AcademicYear[];
  terms: Term[];
  gradeScales: GradeScaleItem[];
  classes: ClassRoom[];
  houses: House[];
  subjects: Subject[];
  teacherAssignments: TeacherAssignment[];
  guardians: Guardian[];
  students: Student[];
  staff: Staff[];
  attendance: AttendanceRecord[];
  marks: StudentMark[];
  reportCards: ReportCardSummary[];
  feeStructures: FeeStructure[];
  invoices: Invoice[];
  payments: Payment[];
  timetable: TimetableSlot[];
  assignments: Assignment[];
  announcements: Announcement[];
  auditLogs: AuditLog[];
}

const DATA_FILE = path.join(process.cwd(), 'sms-data.json');

class SchoolDatabase {
  public data: DatabaseSchema = {
    schools: [],
    users: [],
    academicYears: [],
    terms: [],
    gradeScales: [],
    classes: [],
    houses: [],
    subjects: [],
    teacherAssignments: [],
    guardians: [],
    students: [],
    staff: [],
    attendance: [],
    marks: [],
    reportCards: [],
    feeStructures: [],
    invoices: [],
    payments: [],
    timetable: [],
    assignments: [],
    announcements: [],
    auditLogs: [],
  };

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        if (!this.data.schools || this.data.schools.length === 0) {
          this.seedInitialData();
        }
      } else {
        this.seedInitialData();
      }
    } catch (e) {
      console.error('Error loading SMS database, reseeding...', e);
      this.seedInitialData();
    }
  }

  public save() {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write database file', e);
    }
  }

  // Getters
  get schools() { return this.data.schools; }
  get users() { return this.data.users; }
  get academicYears() { return this.data.academicYears; }
  get terms() { return this.data.terms; }
  get gradeScales() { return this.data.gradeScales; }
  get classes() { return this.data.classes; }
  get houses() { return this.data.houses; }
  get subjects() { return this.data.subjects; }
  get teacherAssignments() { return this.data.teacherAssignments; }
  get guardians() { return this.data.guardians; }
  get students() { return this.data.students; }
  get staff() { return this.data.staff; }
  get attendance() { return this.data.attendance; }
  get marks() { return this.data.marks; }
  get reportCards() { return this.data.reportCards; }
  get feeStructures() { return this.data.feeStructures; }
  get invoices() { return this.data.invoices; }
  get payments() { return this.data.payments; }
  get timetable() { return this.data.timetable; }
  get assignments() { return this.data.assignments; }
  get announcements() { return this.data.announcements; }
  get auditLogs() { return this.data.auditLogs; }

  public logAudit(
    schoolId: string | null,
    user: { id: string; name: string; role: string },
    action: string,
    entity: string,
    entityId: string,
    details: string,
    ipAddress?: string
  ) {
    const log: AuditLog = {
      id: 'log_' + Math.random().toString(36).substring(2, 10),
      schoolId,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action,
      entity,
      entityId,
      details,
      ipAddress: ipAddress || '127.0.0.1',
      timestamp: new Date().toISOString(),
    };
    this.data.auditLogs.unshift(log);
    if (this.data.auditLogs.length > 500) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 500);
    }
    this.save();
  }

  public seedInitialData() {
    const defaultPasswordHash = bcrypt.hashSync('Password@123', 8);

    const school1Id = 'sch_ach_01';
    const school2Id = 'sch_prem_02';

    const year1Id = 'ay_2025_2026';
    const term1Id = 'term_01';
    const term2Id = 'term_02';
    const term3Id = 'term_03';

    // 1. Schools
    const schools: School[] = [
      {
        id: school1Id,
        name: 'Achimota Model Basic School',
        code: 'ACH-BSC',
        motto: 'Ut Omnes Unum Sint (That All May Be One)',
        logo: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=160&auto=format&fit=crop&q=80',
        schoolType: 'basic',
        ownership: 'public',
        residenceType: 'day',
        region: 'Greater Accra',
        district: 'Ayawaso West Municipal',
        digitalAddress: 'GA-183-9024',
        address: 'Achimota Forest Link, Accra',
        phone: '+233 24 412 3456',
        email: 'info@achimotabasic.edu.gh',
        website: 'https://achimotabasic.edu.gh',
        principalName: 'Dr. Evelyn Mensah-Bonsu',
        activeAcademicYearId: year1Id,
        activeTermId: term2Id,
        assessmentContinuousWeight: 30,
        assessmentExamWeight: 70,
        rankingEnabled: true,
        rankingMetric: 'total',
        status: 'active',
        createdAt: '2025-01-10T08:00:00.000Z',
      },
      {
        id: school2Id,
        name: 'Prempeh Senior High School',
        code: 'PREM-SHS',
        motto: 'Suban Ne Nimdeɛ (Character and Knowledge)',
        logo: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=160&auto=format&fit=crop&q=80',
        schoolType: 'shs',
        ownership: 'public',
        residenceType: 'day_and_boarding',
        region: 'Ashanti',
        district: 'Kumasi Metropolitan',
        digitalAddress: 'AK-045-8910',
        address: 'Sofoline, Kumasi',
        phone: '+233 32 202 5678',
        email: 'admin@prempeh.edu.gh',
        website: 'https://prempeh.edu.gh',
        principalName: 'Mr. Aaron Atta Owusu',
        activeAcademicYearId: year1Id,
        activeTermId: term2Id,
        assessmentContinuousWeight: 30,
        assessmentExamWeight: 70,
        rankingEnabled: true,
        rankingMetric: 'average',
        status: 'active',
        createdAt: '2025-01-10T08:00:00.000Z',
      },
    ];

    // 2. Academic Years & Terms
    const academicYears: AcademicYear[] = [
      {
        id: year1Id,
        schoolId: school1Id,
        name: '2025/2026 Academic Year',
        startDate: '2025-09-08',
        endDate: '2026-07-24',
        status: 'active',
      },
      {
        id: 'ay_prem_2025_2026',
        schoolId: school2Id,
        name: '2025/2026 Academic Year',
        startDate: '2025-09-08',
        endDate: '2026-07-24',
        status: 'active',
      },
    ];

    const terms: Term[] = [
      {
        id: term1Id,
        schoolId: school1Id,
        academicYearId: year1Id,
        name: 'First Term',
        startDate: '2025-09-08',
        endDate: '2025-12-18',
        isCurrent: false,
      },
      {
        id: term2Id,
        schoolId: school1Id,
        academicYearId: year1Id,
        name: 'Second Term',
        startDate: '2026-01-12',
        endDate: '2026-04-16',
        isCurrent: true,
      },
      {
        id: term3Id,
        schoolId: school1Id,
        academicYearId: year1Id,
        name: 'Third Term',
        startDate: '2026-05-05',
        endDate: '2026-07-24',
        isCurrent: false,
      },
      {
        id: 'term_shs_sem1',
        schoolId: school2Id,
        academicYearId: 'ay_prem_2025_2026',
        name: 'Semester 1',
        startDate: '2025-09-08',
        endDate: '2026-01-20',
        isCurrent: false,
      },
      {
        id: 'term_shs_sem2',
        schoolId: school2Id,
        academicYearId: 'ay_prem_2025_2026',
        name: 'Semester 2',
        startDate: '2026-02-02',
        endDate: '2026-07-20',
        isCurrent: true,
      },
    ];

    // 3. Ghanaian Grading Scale Defaults
    const makeGradingScale = (sId: string): GradeScaleItem[] => [
      { id: `gs_${sId}_1`, schoolId: sId, grade: 'A1', minScore: 80, maxScore: 100, gradePoint: 1, interpretation: 'Excellent', remark: 'Outstanding mastery of subject matter' },
      { id: `gs_${sId}_2`, schoolId: sId, grade: 'B2', minScore: 70, maxScore: 79, gradePoint: 2, interpretation: 'Very Good', remark: 'Very good grasp with commendable effort' },
      { id: `gs_${sId}_3`, schoolId: sId, grade: 'B3', minScore: 65, maxScore: 69, gradePoint: 3, interpretation: 'Good', remark: 'Good comprehension and standard work' },
      { id: `gs_${sId}_4`, schoolId: sId, grade: 'C4', minScore: 60, maxScore: 64, gradePoint: 4, interpretation: 'Credit', remark: 'Satisfactory performance, can improve' },
      { id: `gs_${sId}_5`, schoolId: sId, grade: 'C5', minScore: 55, maxScore: 59, gradePoint: 5, interpretation: 'Credit', remark: 'Fair performance, needs more attention' },
      { id: `gs_${sId}_6`, schoolId: sId, grade: 'C6', minScore: 50, maxScore: 54, gradePoint: 6, interpretation: 'Credit', remark: 'Average pass, consistent study needed' },
      { id: `gs_${sId}_7`, schoolId: sId, grade: 'D7', minScore: 45, maxScore: 49, gradePoint: 7, interpretation: 'Pass', remark: 'Weak pass, remedial assistance recommended' },
      { id: `gs_${sId}_8`, schoolId: sId, grade: 'E8', minScore: 40, maxScore: 44, gradePoint: 8, interpretation: 'Pass', remark: 'Marginal pass, urgent improvement needed' },
      { id: `gs_${sId}_9`, schoolId: sId, grade: 'F9', minScore: 0, maxScore: 39, gradePoint: 9, interpretation: 'Fail', remark: 'Unsatisfactory, failed to attain standard' },
    ];

    const gradeScales: GradeScaleItem[] = [
      ...makeGradingScale(school1Id),
      ...makeGradingScale(school2Id),
    ];

    // 4. Houses
    const houses: House[] = [
      { id: 'house_aggrey', schoolId: school1Id, name: 'Aggrey House', color: '#DC2626', houseMaster: 'Mr. Kwame Asante' },
      { id: 'house_guggisberg', schoolId: school1Id, name: 'Guggisberg House', color: '#2563EB', houseMaster: 'Mrs. Patience Osei' },
      { id: 'house_fraser', schoolId: school1Id, name: 'Fraser House', color: '#16A34A', houseMaster: 'Mr. Emmanuel Addo' },
      { id: 'house_livingstone', schoolId: school1Id, name: 'Livingstone House', color: '#D97706', houseMaster: 'Ms. Faustina Mensah' },
      { id: 'house_prempeh_otenfuo', schoolId: school2Id, name: 'Otumfuo House', color: '#EAB308', houseMaster: 'Mr. Kofi Boateng' },
      { id: 'house_prempeh_opoku', schoolId: school2Id, name: 'Opoku Ware House', color: '#7C3AED', houseMaster: 'Mr. Isaac Kwarteng' },
    ];

    // 5. Classes
    const classes: ClassRoom[] = [
      // Basic School
      { id: 'cls_bs1', schoolId: school1Id, name: 'Basic 1 Gold', level: 'Basic 1', category: 'primary', stream: 'Gold', capacity: 35, roomNumber: 'Block A, Room 1' },
      { id: 'cls_bs4', schoolId: school1Id, name: 'Basic 4 Green', level: 'Basic 4', category: 'primary', stream: 'Green', capacity: 35, roomNumber: 'Block B, Room 4' },
      { id: 'cls_jhs1a', schoolId: school1Id, name: 'JHS 1 Alpha', level: 'JHS 1 (Basic 7)', category: 'jhs', stream: 'Alpha', capacity: 40, roomNumber: 'JHS Complex 1A' },
      { id: 'cls_jhs2a', schoolId: school1Id, name: 'JHS 2 Alpha', level: 'JHS 2 (Basic 8)', category: 'jhs', stream: 'Alpha', capacity: 40, roomNumber: 'JHS Complex 2A' },
      { id: 'cls_jhs3a', schoolId: school1Id, name: 'JHS 3 Diamond (BECE Class)', level: 'JHS 3 (Basic 9)', category: 'jhs', stream: 'Diamond', capacity: 40, roomNumber: 'JHS Complex 3A' },
      // SHS School
      { id: 'cls_shs1_sci', schoolId: school2Id, name: 'SHS 1 Science A', level: 'SHS 1', category: 'shs', stream: 'A', programme: 'General Science', capacity: 45, roomNumber: 'Science Block 101' },
      { id: 'cls_shs2_arts', schoolId: school2Id, name: 'SHS 2 General Arts 1', level: 'SHS 2', category: 'shs', stream: '1', programme: 'General Arts', capacity: 45, roomNumber: 'Arts Hall 202' },
      { id: 'cls_shs3_bus', schoolId: school2Id, name: 'SHS 3 Business A (WASSCE)', level: 'SHS 3', category: 'shs', stream: 'A', programme: 'Business', capacity: 45, roomNumber: 'Commercial Block 301' },
    ];

    // 6. Subjects (Ghanaian Basic and SHS Curriculum)
    const subjects: Subject[] = [
      // Basic / JHS Subjects
      { id: 'sb_eng', schoolId: school1Id, code: 'ENG-JHS', name: 'English Language', category: 'core', department: 'Languages', isPractical: false },
      { id: 'sb_math', schoolId: school1Id, code: 'MTH-JHS', name: 'Mathematics', category: 'core', department: 'Mathematics', isPractical: false },
      { id: 'sb_sci', schoolId: school1Id, code: 'SCI-JHS', name: 'Integrated Science', category: 'core', department: 'Science', isPractical: true },
      { id: 'sb_soc', schoolId: school1Id, code: 'SOC-JHS', name: 'Social Studies', category: 'core', department: 'Social Sciences', isPractical: false },
      { id: 'sb_ict', schoolId: school1Id, code: 'ICT-JHS', name: 'Computing (ICT)', category: 'core', department: 'ICT', isPractical: true },
      { id: 'sb_rme', schoolId: school1Id, code: 'RME-JHS', name: 'Religious & Moral Education (RME)', category: 'core', department: 'Social Sciences', isPractical: false },
      { id: 'sb_twi', schoolId: school1Id, code: 'GHL-TWI', name: 'Ghanaian Language (Akuapem Twi)', category: 'core', department: 'Languages', isPractical: false },
      { id: 'sb_fre', schoolId: school1Id, code: 'FRE-JHS', name: 'French', category: 'elective', department: 'Languages', isPractical: false },
      { id: 'sb_cad', schoolId: school1Id, code: 'CAD-JHS', name: 'Creative Arts & Design', category: 'elective', department: 'Vocational', isPractical: true },
      // SHS Subjects
      { id: 'sb_shs_ceng', schoolId: school2Id, code: 'C-ENG', name: 'Core English', category: 'core', department: 'Languages', isPractical: false },
      { id: 'sb_shs_cmath', schoolId: school2Id, code: 'C-MTH', name: 'Core Mathematics', category: 'core', department: 'Mathematics', isPractical: false },
      { id: 'sb_shs_csci', schoolId: school2Id, code: 'C-SCI', name: 'Integrated Science', category: 'core', department: 'Science', isPractical: true },
      { id: 'sb_shs_csoc', schoolId: school2Id, code: 'C-SOC', name: 'Social Studies', category: 'core', department: 'Social Sciences', isPractical: false },
      { id: 'sb_shs_emath', schoolId: school2Id, code: 'E-MTH', name: 'Elective Mathematics', category: 'elective', department: 'Mathematics', isPractical: false },
      { id: 'sb_shs_phy', schoolId: school2Id, code: 'PHY-101', name: 'Physics', category: 'elective', department: 'Science', isPractical: true },
      { id: 'sb_shs_chem', schoolId: school2Id, code: 'CHM-101', name: 'Chemistry', category: 'elective', department: 'Science', isPractical: true },
      { id: 'sb_shs_bio', schoolId: school2Id, code: 'BIO-101', name: 'Biology', category: 'elective', department: 'Science', isPractical: true },
      { id: 'sb_shs_econ', schoolId: school2Id, code: 'ECN-101', name: 'Economics', category: 'elective', department: 'Social Sciences', isPractical: false },
    ];

    // 7. Staff & Teachers
    const staff: Staff[] = [
      {
        id: 'stf_head_achimota',
        schoolId: school1Id,
        staffId: 'STF/ACH/001',
        employeeNumber: 'GES/2012/8891',
        fullName: 'Dr. Evelyn Mensah-Bonsu',
        gender: 'female',
        dob: '1975-06-14',
        phone: '+233 24 412 3456',
        email: 'head@achimotabasic.edu.gh',
        address: 'Cantonments, Accra',
        qualification: 'Ph.D Educational Administration, M.Ed',
        roleType: 'teaching',
        position: 'Headmistress / Principal',
        department: 'Administration',
        employmentDate: '2015-09-01',
        status: 'active',
        photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=160&auto=format&fit=crop&q=80',
      },
      {
        id: 'stf_admin_achimota',
        schoolId: school1Id,
        staffId: 'STF/ACH/002',
        employeeNumber: 'GES/2018/4512',
        fullName: 'Mr. Kofi Daniel Annan',
        gender: 'male',
        dob: '1983-04-18',
        phone: '+233 24 555 1201',
        email: 'admin@achimotabasic.edu.gh',
        address: 'Dome Pillar 2, Accra',
        qualification: 'B.Sc Information Studies, Legon',
        roleType: 'non_teaching',
        position: 'School Systems Administrator',
        department: 'Administration & ICT',
        employmentDate: '2019-01-15',
        status: 'active',
        photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&auto=format&fit=crop&q=80',
      },
      {
        id: 'stf_teacher_kwame',
        schoolId: school1Id,
        staffId: 'STF/ACH/003',
        employeeNumber: 'GES/2019/3310',
        fullName: 'Mr. Kwame Asante Appiah',
        gender: 'male',
        dob: '1988-11-22',
        phone: '+233 20 811 4455',
        email: 'kwame.asante@achimotabasic.edu.gh',
        address: 'Haatso, Accra',
        qualification: 'B.Ed Mathematics, UEW Winneba',
        roleType: 'teaching',
        position: 'Senior Mathematics & Science Tutor',
        department: 'Mathematics',
        employmentDate: '2020-03-01',
        status: 'active',
        photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&auto=format&fit=crop&q=80',
      },
      {
        id: 'stf_teacher_abena',
        schoolId: school1Id,
        staffId: 'STF/ACH/004',
        employeeNumber: 'GES/2021/7721',
        fullName: 'Mrs. Abena Serwaa Boateng',
        gender: 'female',
        dob: '1992-03-10',
        phone: '+233 24 332 9900',
        email: 'abena.boateng@achimotabasic.edu.gh',
        address: 'Legon Gardens, Accra',
        qualification: 'B.A English & Linguistics, UCC',
        roleType: 'teaching',
        position: 'English Language Teacher & Class Tutor JHS 2',
        department: 'Languages',
        employmentDate: '2021-09-01',
        status: 'active',
        photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop&q=80',
      },
      {
        id: 'stf_bursar_achimota',
        schoolId: school1Id,
        staffId: 'STF/ACH/005',
        employeeNumber: 'GES/2016/9941',
        fullName: 'Mr. Samuel Gyasi-Nimako (CA)',
        gender: 'male',
        dob: '1980-08-05',
        phone: '+233 27 744 5566',
        email: 'bursar@achimotabasic.edu.gh',
        address: 'Achimota Mile 7, Accra',
        qualification: 'B.Sc Accounting, Chartered Accountant (ICAG)',
        roleType: 'non_teaching',
        position: 'Head of Accounts / School Bursar',
        department: 'Accounts & Finance',
        employmentDate: '2017-02-10',
        status: 'active',
        photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=160&auto=format&fit=crop&q=80',
      },
    ];

    // 8. Teacher Assignments
    const teacherAssignments: TeacherAssignment[] = [
      { id: 'ta_1', schoolId: school1Id, teacherId: 'stf_teacher_kwame', subjectId: 'sb_math', classId: 'cls_jhs2a', academicYearId: year1Id, termId: term2Id },
      { id: 'ta_2', schoolId: school1Id, teacherId: 'stf_teacher_kwame', subjectId: 'sb_sci', classId: 'cls_jhs2a', academicYearId: year1Id, termId: term2Id },
      { id: 'ta_3', schoolId: school1Id, teacherId: 'stf_teacher_kwame', subjectId: 'sb_math', classId: 'cls_jhs3a', academicYearId: year1Id, termId: term2Id },
      { id: 'ta_4', schoolId: school1Id, teacherId: 'stf_teacher_abena', subjectId: 'sb_eng', classId: 'cls_jhs2a', academicYearId: year1Id, termId: term2Id },
      { id: 'ta_5', schoolId: school1Id, teacherId: 'stf_teacher_abena', subjectId: 'sb_soc', classId: 'cls_jhs2a', academicYearId: year1Id, termId: term2Id },
      { id: 'ta_6', schoolId: school1Id, teacherId: 'stf_teacher_abena', subjectId: 'sb_twi', classId: 'cls_jhs2a', academicYearId: year1Id, termId: term2Id },
      { id: 'ta_7', schoolId: school1Id, teacherId: 'stf_teacher_kwame', subjectId: 'sb_ict', classId: 'cls_jhs2a', academicYearId: year1Id, termId: term2Id },
      { id: 'ta_8', schoolId: school1Id, teacherId: 'stf_teacher_abena', subjectId: 'sb_rme', classId: 'cls_jhs2a', academicYearId: year1Id, termId: term2Id },
    ];

    // 9. Guardians / Parents
    const guardians: Guardian[] = [
      {
        id: 'grd_kofi_mensah',
        schoolId: school1Id,
        fullName: 'Ing. Emmanuel Kofi Mensah',
        relationship: 'Father',
        phone: '+233 24 499 8811',
        altPhone: '+233 20 112 3344',
        email: 'ek.mensah@gmail.com',
        occupation: 'Civil Engineer, GHA',
        residentialAddress: 'House No. 14, Dzorwulu, Accra',
        digitalAddress: 'GA-092-4112',
        emergencyContact: true,
      },
      {
        id: 'grd_grace_mensah',
        schoolId: school1Id,
        fullName: 'Mrs. Grace Adobea Mensah',
        relationship: 'Mother',
        phone: '+233 24 331 4455',
        email: 'grace.mensah@ministry.gov.gh',
        occupation: 'Senior State Attorney',
        residentialAddress: 'House No. 14, Dzorwulu, Accra',
        digitalAddress: 'GA-092-4112',
        emergencyContact: true,
      },
      {
        id: 'grd_kwame_adjei',
        schoolId: school1Id,
        fullName: 'Mr. Patrick Kwame Adjei',
        relationship: 'Father',
        phone: '+233 27 788 1234',
        email: 'pk.adjei@telecel.com.gh',
        occupation: 'Telecommunications Director',
        residentialAddress: 'East Legon Hills, Accra',
        digitalAddress: 'GD-110-5621',
        emergencyContact: true,
      },
      {
        id: 'grd_akosua_frimpong',
        schoolId: school1Id,
        fullName: 'Madam Akosua Frimpong',
        relationship: 'Mother',
        phone: '+233 24 550 7890',
        email: 'akosua.frimpong@bizgh.com',
        occupation: 'Business Executive / Importer',
        residentialAddress: 'Airport Residential Area, Accra',
        digitalAddress: 'GA-019-3320',
        emergencyContact: true,
      },
    ];

    // 10. Students
    const students: Student[] = [
      {
        id: 'stu_kwame_jnr',
        schoolId: school1Id,
        studentId: 'ACH/2024/001',
        admissionNumber: 'ADM-8921',
        firstName: 'Kwame',
        middleName: 'Nana',
        lastName: 'Mensah',
        gender: 'male',
        dob: '2012-05-18',
        nationality: 'Ghanaian',
        ghanaCardNumber: 'GHA-712893019-4',
        photo: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=160&auto=format&fit=crop&q=80',
        residentialAddress: 'House No. 14, Dzorwulu, Accra',
        region: 'Greater Accra',
        district: 'Ayawaso West Municipal',
        digitalAddress: 'GA-092-4112',
        admissionDate: '2024-09-10',
        previousSchool: 'Morning Star School, Cantonments',
        houseId: 'house_aggrey',
        classId: 'cls_jhs2a',
        status: 'active',
        guardianIds: ['grd_kofi_mensah', 'grd_grace_mensah'],
      },
      {
        id: 'stu_efua_adjei',
        schoolId: school1Id,
        studentId: 'ACH/2024/002',
        admissionNumber: 'ADM-8922',
        firstName: 'Efua',
        middleName: 'Mansah',
        lastName: 'Adjei',
        gender: 'female',
        dob: '2012-08-24',
        nationality: 'Ghanaian',
        ghanaCardNumber: 'GHA-882194012-1',
        photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=160&auto=format&fit=crop&q=80',
        residentialAddress: 'East Legon Hills, Accra',
        region: 'Greater Accra',
        district: 'Kpone Katamanso Municipal',
        digitalAddress: 'GD-110-5621',
        admissionDate: '2024-09-10',
        previousSchool: 'SOS Hermann Gmeiner School, Tema',
        houseId: 'house_guggisberg',
        classId: 'cls_jhs2a',
        status: 'active',
        guardianIds: ['grd_kwame_adjei'],
      },
      {
        id: 'stu_kofi_frimpong',
        schoolId: school1Id,
        studentId: 'ACH/2024/003',
        admissionNumber: 'ADM-8923',
        firstName: 'Kofi',
        middleName: 'Osei',
        lastName: 'Frimpong',
        gender: 'male',
        dob: '2012-02-14',
        nationality: 'Ghanaian',
        ghanaCardNumber: 'GHA-661092834-9',
        photo: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=160&auto=format&fit=crop&q=80',
        residentialAddress: 'Airport Residential Area, Accra',
        region: 'Greater Accra',
        district: 'Ayawaso West Municipal',
        digitalAddress: 'GA-019-3320',
        admissionDate: '2024-09-10',
        houseId: 'house_fraser',
        classId: 'cls_jhs2a',
        status: 'active',
        guardianIds: ['grd_akosua_frimpong'],
      },
      {
        id: 'stu_yaa_asare',
        schoolId: school1Id,
        studentId: 'ACH/2024/004',
        admissionNumber: 'ADM-8924',
        firstName: 'Yaa',
        middleName: 'Konadu',
        lastName: 'Asare',
        gender: 'female',
        dob: '2011-12-03',
        nationality: 'Ghanaian',
        photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=160&auto=format&fit=crop&q=80',
        residentialAddress: 'Achimota Mile 7, Accra',
        region: 'Greater Accra',
        district: 'Okaikwei North',
        admissionDate: '2024-09-10',
        houseId: 'house_livingstone',
        classId: 'cls_jhs2a',
        status: 'active',
        guardianIds: ['grd_kofi_mensah'],
      },
      {
        id: 'stu_yaw_boateng',
        schoolId: school1Id,
        studentId: 'ACH/2024/005',
        admissionNumber: 'ADM-8925',
        firstName: 'Yaw',
        middleName: 'Amponsah',
        lastName: 'Boateng',
        gender: 'male',
        dob: '2012-09-19',
        nationality: 'Ghanaian',
        photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&auto=format&fit=crop&q=80',
        residentialAddress: 'Abelemkpe, Accra',
        region: 'Greater Accra',
        district: 'Ayawaso West',
        admissionDate: '2024-09-10',
        houseId: 'house_aggrey',
        classId: 'cls_jhs2a',
        status: 'active',
        guardianIds: ['grd_akosua_frimpong'],
      },
      {
        id: 'stu_akosua_darteh',
        schoolId: school1Id,
        studentId: 'ACH/2024/006',
        admissionNumber: 'ADM-8926',
        firstName: 'Akosua',
        middleName: 'Pokuaa',
        lastName: 'Darteh',
        gender: 'female',
        dob: '2011-10-15',
        nationality: 'Ghanaian',
        photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop&q=80',
        residentialAddress: 'West Legon, Accra',
        region: 'Greater Accra',
        district: 'Ga East',
        admissionDate: '2024-09-10',
        houseId: 'house_guggisberg',
        classId: 'cls_jhs3a',
        status: 'active',
        guardianIds: ['grd_kwame_adjei'],
      },
    ];

    // 11. System Users (with explicit demo accounts)
    const users: User[] = [
      // Super Admin
      {
        id: 'usr_super_admin',
        schoolId: null,
        name: 'Chief Inspector Kwesi Obeng',
        email: 'superadmin@ges.gov.gh',
        phone: '+233 24 000 0001',
        role: 'super_admin',
        passwordHash: defaultPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop&q=80',
        status: 'active',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
      // Achimota School Admin
      {
        id: 'usr_achimota_admin',
        schoolId: school1Id,
        name: 'Mr. Kofi Daniel Annan',
        email: 'admin@achimotabasic.edu.gh',
        phone: '+233 24 555 1201',
        role: 'school_admin',
        passwordHash: defaultPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&auto=format&fit=crop&q=80',
        status: 'active',
        linkedStaffId: 'stf_admin_achimota',
        createdAt: '2025-01-10T00:00:00.000Z',
      },
      // Achimota Headmistress
      {
        id: 'usr_achimota_head',
        schoolId: school1Id,
        name: 'Dr. Evelyn Mensah-Bonsu',
        email: 'head@achimotabasic.edu.gh',
        phone: '+233 24 412 3456',
        role: 'headteacher',
        passwordHash: defaultPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=160&auto=format&fit=crop&q=80',
        status: 'active',
        linkedStaffId: 'stf_head_achimota',
        createdAt: '2025-01-10T00:00:00.000Z',
      },
      // Achimota Teacher (Mr. Kwame Asante)
      {
        id: 'usr_achimota_teacher',
        schoolId: school1Id,
        name: 'Mr. Kwame Asante Appiah',
        email: 'kwame.asante@achimotabasic.edu.gh',
        phone: '+233 20 811 4455',
        role: 'teacher',
        passwordHash: defaultPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&auto=format&fit=crop&q=80',
        status: 'active',
        linkedStaffId: 'stf_teacher_kwame',
        createdAt: '2025-01-10T00:00:00.000Z',
      },
      // Achimota Accountant / Bursar
      {
        id: 'usr_achimota_bursar',
        schoolId: school1Id,
        name: 'Mr. Samuel Gyasi-Nimako',
        email: 'bursar@achimotabasic.edu.gh',
        phone: '+233 27 744 5566',
        role: 'accountant',
        passwordHash: defaultPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=160&auto=format&fit=crop&q=80',
        status: 'active',
        linkedStaffId: 'stf_bursar_achimota',
        createdAt: '2025-01-10T00:00:00.000Z',
      },
      // Parent (Ing. Emmanuel Kofi Mensah)
      {
        id: 'usr_parent_mensah',
        schoolId: school1Id,
        name: 'Ing. Emmanuel Kofi Mensah',
        email: 'ek.mensah@gmail.com',
        phone: '+233 24 499 8811',
        role: 'parent',
        passwordHash: defaultPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&auto=format&fit=crop&q=80',
        status: 'active',
        createdAt: '2025-01-10T00:00:00.000Z',
      },
      // Student (Kwame Nana Mensah)
      {
        id: 'usr_student_kwame',
        schoolId: school1Id,
        name: 'Kwame Nana Mensah',
        email: 'kwame.mensah@student.achimotabasic.edu.gh',
        phone: '+233 24 499 8811',
        role: 'student',
        passwordHash: defaultPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=160&auto=format&fit=crop&q=80',
        status: 'active',
        linkedStudentId: 'stu_kwame_jnr',
        createdAt: '2025-01-10T00:00:00.000Z',
      },
      // Prempeh SHS Admin
      {
        id: 'usr_prempeh_admin',
        schoolId: school2Id,
        name: 'Mr. Aaron Atta Owusu',
        email: 'admin@prempeh.edu.gh',
        phone: '+233 32 202 5678',
        role: 'school_admin',
        passwordHash: defaultPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=160&auto=format&fit=crop&q=80',
        status: 'active',
        createdAt: '2025-01-10T00:00:00.000Z',
      },
    ];

    // 12. Attendance Records (Sample past 7 school days)
    const dates = ['2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-09', '2026-03-10'];
    const attendance: AttendanceRecord[] = [];
    dates.forEach((d) => {
      students.forEach((st) => {
        if (st.classId === 'cls_jhs2a') {
          // Add attendance
          const rand = Math.random();
          let stt: 'present' | 'absent' | 'late' | 'excused' = 'present';
          if (rand > 0.95) stt = 'absent';
          else if (rand > 0.88) stt = 'late';
          else if (rand > 0.85) stt = 'excused';

          attendance.push({
            id: `att_${d}_${st.id}`,
            schoolId: school1Id,
            classId: 'cls_jhs2a',
            studentId: st.id,
            date: d,
            status: stt,
            remarks: stt === 'late' ? 'Arrived at 8:20 AM' : stt === 'excused' ? 'Hospital appointment' : undefined,
            recordedByStaffId: 'stf_teacher_kwame',
          });
        }
      });
    });

    // 13. Marks & Academic Results
    // Subjects for JHS 2: English, Maths, Science, Social, ICT, Twi, RME, CAD
    const jhsSubjects = [
      { id: 'sb_eng', c: 26, e: 62 },
      { id: 'sb_math', c: 28, e: 65 },
      { id: 'sb_sci', c: 27, e: 60 },
      { id: 'sb_soc', c: 25, e: 58 },
      { id: 'sb_ict', c: 29, e: 66 },
      { id: 'sb_twi', c: 24, e: 55 },
      { id: 'sb_rme', c: 26, e: 61 },
      { id: 'sb_cad', c: 25, e: 59 },
    ];

    const marks: StudentMark[] = [];
    const getGradeInfo = (total: number) => {
      if (total >= 80) return { grade: 'A1', gp: 1, rem: 'Excellent performance' };
      if (total >= 70) return { grade: 'B2', gp: 2, rem: 'Very good grasp of concepts' };
      if (total >= 65) return { grade: 'B3', gp: 3, rem: 'Good understanding shown' };
      if (total >= 60) return { grade: 'C4', gp: 4, rem: 'Satisfactory work' };
      if (total >= 55) return { grade: 'C5', gp: 5, rem: 'Fair, needs more practice' };
      if (total >= 50) return { grade: 'C6', gp: 6, rem: 'Average, put in more effort' };
      if (total >= 45) return { grade: 'D7', gp: 7, rem: 'Pass, needs attention' };
      if (total >= 40) return { grade: 'E8', gp: 8, rem: 'Weak pass' };
      return { grade: 'F9', gp: 9, rem: 'Unsatisfactory result' };
    };

    students.filter(s => s.classId === 'cls_jhs2a').forEach((s, idx) => {
      jhsSubjects.forEach(sb => {
        // Vary slightly
        const delta = (idx % 2 === 0 ? 1 : -1) * (idx * 2);
        const cont = Math.min(30, Math.max(12, sb.c + delta));
        const exam = Math.min(70, Math.max(25, sb.e + delta));
        const tot = cont + exam;
        const gInfo = getGradeInfo(tot);

        marks.push({
          id: `mrk_${term2Id}_${s.id}_${sb.id}`,
          schoolId: school1Id,
          academicYearId: year1Id,
          termId: term2Id,
          classId: 'cls_jhs2a',
          subjectId: sb.id,
          studentId: s.id,
          continuousScore: cont,
          examScore: exam,
          totalScore: tot,
          grade: gInfo.grade,
          gradePoint: gInfo.gp,
          teacherRemark: gInfo.rem,
          status: 'published',
          submittedByTeacherId: 'stf_teacher_kwame',
          approvedByAdminId: 'stf_head_achimota',
          updatedAt: '2026-03-01T14:30:00.000Z',
        });
      });
    });

    // 14. Report Cards Summary
    const reportCards: ReportCardSummary[] = [
      {
        id: 'rc_term2_kwame',
        schoolId: school1Id,
        academicYearId: year1Id,
        termId: term2Id,
        studentId: 'stu_kwame_jnr',
        classId: 'cls_jhs2a',
        totalScore: 687,
        averageScore: 85.88,
        gpa: 1.25,
        positionInClass: 1,
        totalStudentsInClass: 5,
        attendanceDaysPresent: 68,
        attendanceTotalDays: 70,
        conductRemark: 'Well disciplined, obedient, and shows high leadership potential.',
        attitudeRemark: 'Extremely studious, attentive in class, and participates enthusiastically.',
        classTeacherRemark: 'An exceptional term performance. Kwame is diligent and leads by example.',
        headmasterRemark: 'Splendid results. Maintain this high academic rigor for the upcoming BECE.',
        promotionStatus: 'pending',
        nextTermBeginsDate: '2026-05-05',
        published: true,
      },
      {
        id: 'rc_term2_efua',
        schoolId: school1Id,
        academicYearId: year1Id,
        termId: term2Id,
        studentId: 'stu_efua_adjei',
        classId: 'cls_jhs2a',
        totalScore: 642,
        averageScore: 80.25,
        gpa: 1.88,
        positionInClass: 2,
        totalStudentsInClass: 5,
        attendanceDaysPresent: 65,
        attendanceTotalDays: 70,
        conductRemark: 'Polite, respectful, and cooperative with teachers and peers.',
        attitudeRemark: 'Hardworking with great analytical problem solving skills.',
        classTeacherRemark: 'Excellent work this term. Keep aiming for the top position.',
        headmasterRemark: 'Very commendable achievement. Keep up the high standard.',
        promotionStatus: 'pending',
        nextTermBeginsDate: '2026-05-05',
        published: true,
      },
      {
        id: 'rc_term2_kofi',
        schoolId: school1Id,
        academicYearId: year1Id,
        termId: term2Id,
        studentId: 'stu_kofi_frimpong',
        classId: 'cls_jhs2a',
        totalScore: 608,
        averageScore: 76.0,
        gpa: 2.25,
        positionInClass: 3,
        totalStudentsInClass: 5,
        attendanceDaysPresent: 66,
        attendanceTotalDays: 70,
        conductRemark: 'Quiet and courteous in and out of class.',
        attitudeRemark: 'Shows keen interest in Science and ICT.',
        classTeacherRemark: 'Good progress made. Put extra time into French and Ghanaian Language.',
        headmasterRemark: 'Satisfactory term. Greater effort will yield even better scores.',
        promotionStatus: 'pending',
        nextTermBeginsDate: '2026-05-05',
        published: true,
      },
      {
        id: 'rc_term2_yaa',
        schoolId: school1Id,
        academicYearId: year1Id,
        termId: term2Id,
        studentId: 'stu_yaa_asare',
        classId: 'cls_jhs2a',
        totalScore: 576,
        averageScore: 72.0,
        gpa: 2.63,
        positionInClass: 4,
        totalStudentsInClass: 5,
        attendanceDaysPresent: 62,
        attendanceTotalDays: 70,
        conductRemark: 'Good behavior, friendly and reliable.',
        attitudeRemark: 'Active in group tasks and class discussions.',
        classTeacherRemark: 'Fairly good performance. Focus more on Mathematics calculations.',
        headmasterRemark: 'Good effort shown. Work harder next term.',
        promotionStatus: 'pending',
        nextTermBeginsDate: '2026-05-05',
        published: true,
      },
      {
        id: 'rc_term2_yaw',
        schoolId: school1Id,
        academicYearId: year1Id,
        termId: term2Id,
        studentId: 'stu_yaw_boateng',
        classId: 'cls_jhs2a',
        totalScore: 544,
        averageScore: 68.0,
        gpa: 3.12,
        positionInClass: 5,
        totalStudentsInClass: 5,
        attendanceDaysPresent: 60,
        attendanceTotalDays: 70,
        conductRemark: 'Generally well behaved, can be playful during breaks.',
        attitudeRemark: 'Has the capacity to excel if distractions are minimized.',
        classTeacherRemark: 'Satisfactory performance. Revise thoroughly for exams.',
        headmasterRemark: 'Can do much better with focused determination.',
        promotionStatus: 'pending',
        nextTermBeginsDate: '2026-05-05',
        published: true,
      },
    ];

    // 15. Fee Structures (in Ghana Cedis GH₵)
    const feeStructures: FeeStructure[] = [
      { id: 'fee_tui_jhs', schoolId: school1Id, academicYearId: year1Id, termId: term2Id, name: 'Academic Tuition & Exam Levy', category: 'tuition', amount: 850.00, applicableTo: 'all' },
      { id: 'fee_pta_jhs', schoolId: school1Id, academicYearId: year1Id, termId: term2Id, name: 'PTA Development Dues', category: 'pta', amount: 150.00, applicableTo: 'all' },
      { id: 'fee_ict_jhs', schoolId: school1Id, academicYearId: year1Id, termId: term2Id, name: 'ICT Lab & Smart School Portal Fee', category: 'ict', amount: 120.00, applicableTo: 'all' },
      { id: 'fee_lib_jhs', schoolId: school1Id, academicYearId: year1Id, termId: term2Id, name: 'Library & Learning Resource Materials', category: 'library', amount: 80.00, applicableTo: 'all' },
      { id: 'fee_sprt_jhs', schoolId: school1Id, academicYearId: year1Id, termId: term2Id, name: 'Sports, Culture & First Aid Levy', category: 'other', amount: 60.00, applicableTo: 'all' },
      // SHS Boarding Fees
      { id: 'fee_prem_board', schoolId: school2Id, academicYearId: 'ay_prem_2025_2026', termId: 'term_shs_sem2', name: 'Boarding House Utilities & Feeding Subsidy', category: 'boarding', amount: 1450.00, applicableTo: 'boarding_only' },
      { id: 'fee_prem_pta', schoolId: school2Id, academicYearId: 'ay_prem_2025_2026', termId: 'term_shs_sem2', name: 'PTA Welfare Fund', category: 'pta', amount: 200.00, applicableTo: 'all' },
    ];

    // 16. Invoices
    const invoices: Invoice[] = [
      {
        id: 'inv_2026_001',
        schoolId: school1Id,
        invoiceNumber: 'INV/2026/T2-001',
        studentId: 'stu_kwame_jnr',
        academicYearId: year1Id,
        termId: term2Id,
        dueDate: '2026-02-15',
        items: [
          { feeStructureId: 'fee_tui_jhs', description: 'Academic Tuition & Exam Levy', amount: 850 },
          { feeStructureId: 'fee_pta_jhs', description: 'PTA Development Dues', amount: 150 },
          { feeStructureId: 'fee_ict_jhs', description: 'ICT Lab & Smart School Portal Fee', amount: 120 },
          { feeStructureId: 'fee_lib_jhs', description: 'Library & Learning Resource Materials', amount: 80 },
          { feeStructureId: 'fee_sprt_jhs', description: 'Sports, Culture & First Aid Levy', amount: 60 },
        ],
        totalAmount: 1260.00,
        discount: 0,
        amountPaid: 1260.00,
        balanceDue: 0.00,
        status: 'paid',
        createdAt: '2026-01-12T09:00:00.000Z',
      },
      {
        id: 'inv_2026_002',
        schoolId: school1Id,
        invoiceNumber: 'INV/2026/T2-002',
        studentId: 'stu_efua_adjei',
        academicYearId: year1Id,
        termId: term2Id,
        dueDate: '2026-02-15',
        items: [
          { feeStructureId: 'fee_tui_jhs', description: 'Academic Tuition & Exam Levy', amount: 850 },
          { feeStructureId: 'fee_pta_jhs', description: 'PTA Development Dues', amount: 150 },
          { feeStructureId: 'fee_ict_jhs', description: 'ICT Lab & Smart School Portal Fee', amount: 120 },
          { feeStructureId: 'fee_lib_jhs', description: 'Library & Learning Resource Materials', amount: 80 },
          { feeStructureId: 'fee_sprt_jhs', description: 'Sports, Culture & First Aid Levy', amount: 60 },
        ],
        totalAmount: 1260.00,
        discount: 0,
        amountPaid: 800.00,
        balanceDue: 460.00,
        status: 'partially_paid',
        createdAt: '2026-01-12T09:00:00.000Z',
      },
      {
        id: 'inv_2026_003',
        schoolId: school1Id,
        invoiceNumber: 'INV/2026/T2-003',
        studentId: 'stu_kofi_frimpong',
        academicYearId: year1Id,
        termId: term2Id,
        dueDate: '2026-02-15',
        items: [
          { feeStructureId: 'fee_tui_jhs', description: 'Academic Tuition & Exam Levy', amount: 850 },
          { feeStructureId: 'fee_pta_jhs', description: 'PTA Development Dues', amount: 150 },
          { feeStructureId: 'fee_ict_jhs', description: 'ICT Lab & Smart School Portal Fee', amount: 120 },
          { feeStructureId: 'fee_lib_jhs', description: 'Library & Learning Resource Materials', amount: 80 },
          { feeStructureId: 'fee_sprt_jhs', description: 'Sports, Culture & First Aid Levy', amount: 60 },
        ],
        totalAmount: 1260.00,
        discount: 0,
        amountPaid: 0.00,
        balanceDue: 1260.00,
        status: 'overdue',
        createdAt: '2026-01-12T09:00:00.000Z',
      },
      {
        id: 'inv_2026_004',
        schoolId: school1Id,
        invoiceNumber: 'INV/2026/T2-004',
        studentId: 'stu_yaa_asare',
        academicYearId: year1Id,
        termId: term2Id,
        dueDate: '2026-02-15',
        items: [
          { feeStructureId: 'fee_tui_jhs', description: 'Academic Tuition & Exam Levy', amount: 850 },
          { feeStructureId: 'fee_pta_jhs', description: 'PTA Development Dues', amount: 150 },
          { feeStructureId: 'fee_ict_jhs', description: 'ICT Lab & Smart School Portal Fee', amount: 120 },
          { feeStructureId: 'fee_lib_jhs', description: 'Library & Learning Resource Materials', amount: 80 },
          { feeStructureId: 'fee_sprt_jhs', description: 'Sports, Culture & First Aid Levy', amount: 60 },
        ],
        totalAmount: 1260.00,
        discount: 0,
        amountPaid: 1260.00,
        balanceDue: 0.00,
        status: 'paid',
        createdAt: '2026-01-12T09:00:00.000Z',
      },
    ];

    // 17. Payments (Mobile Money MTN / Telecel & Bank)
    const payments: Payment[] = [
      {
        id: 'pay_001',
        schoolId: school1Id,
        receiptNumber: 'REC-2026-00084',
        invoiceId: 'inv_2026_001',
        studentId: 'stu_kwame_jnr',
        amount: 1260.00,
        paymentMethod: 'momo_mtn',
        transactionReference: 'MTN-MM-89421890',
        paymentDate: '2026-01-15',
        recordedByUserId: 'usr_achimota_bursar',
        notes: 'Full Term 2 fees paid via MTN Mobile Money prompt by father Ing. Emmanuel Mensah',
      },
      {
        id: 'pay_002',
        schoolId: school1Id,
        receiptNumber: 'REC-2026-00085',
        invoiceId: 'inv_2026_002',
        studentId: 'stu_efua_adjei',
        amount: 800.00,
        paymentMethod: 'momo_telecel',
        transactionReference: 'VOD-TC-3320199',
        paymentDate: '2026-01-20',
        recordedByUserId: 'usr_achimota_bursar',
        notes: 'Part payment of GH₵800 via Telecel Cash. Remaining GH₵460 due end of month.',
      },
      {
        id: 'pay_003',
        schoolId: school1Id,
        receiptNumber: 'REC-2026-00086',
        invoiceId: 'inv_2026_004',
        studentId: 'stu_yaa_asare',
        amount: 1260.00,
        paymentMethod: 'bank_deposit',
        transactionReference: 'GCB-ACC-0199410',
        paymentDate: '2026-01-18',
        recordedByUserId: 'usr_achimota_bursar',
        notes: 'GCB Bank Kwame Nkrumah Circle branch pay-in slip verified.',
      },
    ];

    // 18. Timetable
    const timetable: TimetableSlot[] = [
      { id: 'tt_1', schoolId: school1Id, classId: 'cls_jhs2a', subjectId: 'sb_math', teacherId: 'stf_teacher_kwame', dayOfWeek: 'Monday', startTime: '08:00', endTime: '09:15', room: 'JHS 2A' },
      { id: 'tt_2', schoolId: school1Id, classId: 'cls_jhs2a', subjectId: 'sb_eng', teacherId: 'stf_teacher_abena', dayOfWeek: 'Monday', startTime: '09:15', endTime: '10:30', room: 'JHS 2A' },
      { id: 'tt_3', schoolId: school1Id, classId: 'cls_jhs2a', subjectId: 'sb_sci', teacherId: 'stf_teacher_kwame', dayOfWeek: 'Monday', startTime: '11:00', endTime: '12:15', room: 'Science Lab 1' },
      { id: 'tt_4', schoolId: school1Id, classId: 'cls_jhs2a', subjectId: 'sb_ict', teacherId: 'stf_teacher_kwame', dayOfWeek: 'Tuesday', startTime: '08:00', endTime: '09:15', room: 'ICT Lab A' },
      { id: 'tt_5', schoolId: school1Id, classId: 'cls_jhs2a', subjectId: 'sb_soc', teacherId: 'stf_teacher_abena', dayOfWeek: 'Tuesday', startTime: '09:15', endTime: '10:30', room: 'JHS 2A' },
      { id: 'tt_6', schoolId: school1Id, classId: 'cls_jhs2a', subjectId: 'sb_twi', teacherId: 'stf_teacher_abena', dayOfWeek: 'Wednesday', startTime: '08:00', endTime: '09:15', room: 'JHS 2A' },
      { id: 'tt_7', schoolId: school1Id, classId: 'cls_jhs2a', subjectId: 'sb_rme', teacherId: 'stf_teacher_abena', dayOfWeek: 'Thursday', startTime: '08:00', endTime: '09:15', room: 'JHS 2A' },
      { id: 'tt_8', schoolId: school1Id, classId: 'cls_jhs2a', subjectId: 'sb_cad', teacherId: 'stf_teacher_kwame', dayOfWeek: 'Friday', startTime: '08:00', endTime: '09:15', room: 'Creative Arts Studio' },
    ];

    // 19. Assignments
    const assignments: Assignment[] = [
      {
        id: 'asn_001',
        schoolId: school1Id,
        classId: 'cls_jhs2a',
        subjectId: 'sb_math',
        teacherId: 'stf_teacher_kwame',
        title: 'Linear Algebraic Equations & Inequalities',
        description: 'Complete questions 1 to 15 on Page 84 of the GES Mathematics for JHS Book 2 textbook. Show all workings clearly.',
        totalMarks: 20,
        dueDate: '2026-03-20',
        createdAt: '2026-03-10T10:00:00.000Z',
        status: 'published',
        submissionsCount: 4,
      },
      {
        id: 'asn_002',
        schoolId: school1Id,
        classId: 'cls_jhs2a',
        subjectId: 'sb_sci',
        teacherId: 'stf_teacher_kwame',
        title: 'Photosynthesis Experiment & Plant Transpiration Report',
        description: 'Write a 2-page lab report on the starch test in variegated leaves conducted during Monday practical session.',
        totalMarks: 25,
        dueDate: '2026-03-24',
        createdAt: '2026-03-11T11:00:00.000Z',
        status: 'published',
        submissionsCount: 5,
      },
      {
        id: 'asn_003',
        schoolId: school1Id,
        classId: 'cls_jhs2a',
        subjectId: 'sb_eng',
        teacherId: 'stf_teacher_abena',
        title: 'Essay: The Impact of Galamsey on Ghana Water Bodies',
        description: 'Write a persuasive article for publication in the National Youth Graphic, not less than 350 words, suggesting 3 practical solutions to illegal mining.',
        totalMarks: 30,
        dueDate: '2026-03-25',
        createdAt: '2026-03-12T08:30:00.000Z',
        status: 'published',
        submissionsCount: 3,
      },
    ];

    // 20. Announcements
    const announcements: Announcement[] = [
      {
        id: 'anc_001',
        schoolId: school1Id,
        title: 'Mid-Term Break & Parent-Teacher Association (PTA) General Meeting',
        content: 'Notice is hereby given that the School Mid-Term Open Day and PTA General Assembly will take place on Saturday, 28th March 2026 at 9:00 AM prompt at the School Assembly Hall. All parents/guardians are cordially invited to review terminal progress.',
        audience: 'all',
        priority: 'high',
        publishDate: '2026-03-01',
        expiryDate: '2026-03-31',
        authorName: 'Dr. Evelyn Mensah-Bonsu (Headmistress)',
      },
      {
        id: 'anc_002',
        schoolId: school1Id,
        title: 'BECE Registration & Verification of Bio-Data for JHS 3 Students',
        content: 'WAEC BECE Registration portal verification commences next week. All final year candidates and parents must cross-check their Ghana Card details and spelling of names with the school examination officer.',
        audience: 'class',
        targetClassId: 'cls_jhs3a',
        priority: 'urgent',
        publishDate: '2026-03-05',
        expiryDate: '2026-04-10',
        authorName: 'Mr. Kofi Daniel Annan (Systems Admin)',
      },
      {
        id: 'anc_003',
        schoolId: school1Id,
        title: 'Inter-Houses Athletics & Cultural Festival 2026',
        content: 'The 2026 Annual Inter-Houses Sports Competition will be hosted at the University of Ghana Stadium on Friday, 17th April 2026. Aggrey, Guggisberg, Fraser and Livingstone houses are to conclude rehearsals.',
        audience: 'students',
        priority: 'normal',
        publishDate: '2026-03-08',
        expiryDate: '2026-04-20',
        authorName: 'Sports & Culture Committee',
      },
    ];

    // 21. Audit Logs
    const auditLogs: AuditLog[] = [
      {
        id: 'log_001',
        schoolId: school1Id,
        userId: 'usr_achimota_admin',
        userName: 'Mr. Kofi Daniel Annan',
        userRole: 'school_admin',
        action: 'USER_LOGIN',
        entity: 'User',
        entityId: 'usr_achimota_admin',
        details: 'Admin user logged in successfully from 197.251.134.82',
        ipAddress: '197.251.134.82',
        timestamp: '2026-03-10T08:01:22.000Z',
      },
      {
        id: 'log_002',
        schoolId: school1Id,
        userId: 'usr_achimota_bursar',
        userName: 'Mr. Samuel Gyasi-Nimako',
        userRole: 'accountant',
        action: 'PAYMENT_RECORDED',
        entity: 'Payment',
        entityId: 'pay_001',
        details: 'Recorded payment of GH₵1,260.00 via MTN Mobile Money for Student Kwame Nana Mensah (INV/2026/T2-001)',
        ipAddress: '197.251.134.85',
        timestamp: '2026-01-15T10:14:00.000Z',
      },
      {
        id: 'log_003',
        schoolId: school1Id,
        userId: 'usr_achimota_teacher',
        userName: 'Mr. Kwame Asante Appiah',
        userRole: 'teacher',
        action: 'MARKS_SUBMITTED',
        entity: 'StudentMark',
        entityId: 'cls_jhs2a_math',
        details: 'Submitted Continuous Assessment and Exam marks for JHS 2 Alpha Mathematics (5 students)',
        ipAddress: '154.160.22.10',
        timestamp: '2026-02-28T16:45:10.000Z',
      },
      {
        id: 'log_004',
        schoolId: school1Id,
        userId: 'usr_achimota_head',
        userName: 'Dr. Evelyn Mensah-Bonsu',
        userRole: 'headteacher',
        action: 'RESULTS_APPROVED_PUBLISHED',
        entity: 'ReportCard',
        entityId: 'cls_jhs2a_term2',
        details: 'Approved and published Term 2 terminal results & report cards for Class JHS 2 Alpha',
        ipAddress: '197.251.134.80',
        timestamp: '2026-03-01T14:30:00.000Z',
      },
    ];

    this.data = {
      schools,
      users,
      academicYears,
      terms,
      gradeScales,
      classes,
      houses,
      subjects,
      teacherAssignments,
      guardians,
      students,
      staff,
      attendance,
      marks,
      reportCards,
      feeStructures,
      invoices,
      payments,
      timetable,
      assignments,
      announcements,
      auditLogs,
    };

    this.save();
    console.log('Database initialized with Ghanaian School demo data.');
  }
}

export const db = new SchoolDatabase();
