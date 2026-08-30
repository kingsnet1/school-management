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
  assessmentContinuousWeight: number;
  assessmentExamWeight: number;
  rankingEnabled: boolean;
  rankingMetric: 'total' | 'average' | 'gpa';
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface User {
  id: string;
  schoolId: string | null;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar: string;
  status: 'active' | 'inactive';
  linkedStudentId?: string;
  linkedStaffId?: string;
  createdAt: string;
}

export interface AcademicYear {
  id: string;
  schoolId: string;
  name: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'upcoming';
}

export interface Term {
  id: string;
  schoolId: string;
  academicYearId: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface GradeScaleItem {
  id: string;
  schoolId: string;
  grade: string;
  minScore: number;
  maxScore: number;
  gradePoint: number;
  interpretation: string;
  remark: string;
}

export interface ClassRoom {
  id: string;
  schoolId: string;
  name: string;
  level: string;
  category: 'primary' | 'jhs' | 'shs';
  stream?: string;
  programme?: string;
  capacity: number;
  classTeacherId?: string;
  roomNumber?: string;
}

export interface House {
  id: string;
  schoolId: string;
  name: string;
  color: string;
  houseMaster?: string;
}

export interface Subject {
  id: string;
  schoolId: string;
  code: string;
  name: string;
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
  className?: string;
  subjectName?: string;
  subjectCode?: string;
}

export interface Guardian {
  id: string;
  schoolId: string;
  fullName: string;
  relationship: string;
  phone: string;
  altPhone?: string;
  email: string;
  occupation: string;
  residentialAddress: string;
  digitalAddress?: string;
  emergencyContact: boolean;
  linkedStudents?: { id: string; name: string; studentId: string; className: string }[];
}

export interface Student {
  id: string;
  schoolId: string;
  studentId: string;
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
  className?: string;
  houseName?: string;
  houseColor?: string;
  status: 'active' | 'graduated' | 'transferred' | 'suspended' | 'withdrawn';
  guardianIds: string[];
  guardians?: Guardian[];
}

export interface Staff {
  id: string;
  schoolId: string;
  staffId: string;
  employeeNumber: string;
  fullName: string;
  gender: 'male' | 'female';
  dob: string;
  phone: string;
  email: string;
  address: string;
  qualification: string;
  roleType: 'teaching' | 'non_teaching';
  position: string;
  department: string;
  employmentDate: string;
  status: 'active' | 'on_leave' | 'resigned' | 'retired';
  photo: string;
  assignments?: TeacherAssignment[];
}

export interface AttendanceRecord {
  id: string;
  schoolId: string;
  classId: string;
  studentId: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  remarks?: string;
  recordedByStaffId: string;
  studentName?: string;
  studentIdNum?: string;
  studentPhoto?: string;
}

export interface StudentMark {
  id: string;
  schoolId: string;
  academicYearId: string;
  termId: string;
  classId: string;
  subjectId: string;
  studentId: string;
  continuousScore: number;
  examScore: number;
  totalScore: number;
  grade: string;
  gradePoint: number;
  teacherRemark: string;
  status: 'draft' | 'submitted' | 'approved' | 'published';
  submittedByTeacherId: string;
  approvedByAdminId?: string;
  updatedAt: string;
  subjectCode?: string;
  subjectName?: string;
  department?: string;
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
  name: string;
  category: 'tuition' | 'pta' | 'ict' | 'boarding' | 'feeding' | 'exam' | 'library' | 'other';
  amount: number;
  applicableTo: 'all' | 'class' | 'programme' | 'boarding_only' | 'day_only';
  applicableClassIds?: string[];
  applicableProgramme?: string;
}

export interface Invoice {
  id: string;
  schoolId: string;
  invoiceNumber: string;
  studentId: string;
  studentName?: string;
  studentCode?: string;
  className?: string;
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
  receiptNumber: string;
  invoiceId: string;
  studentId: string;
  studentName?: string;
  studentCode?: string;
  invoiceNumber?: string;
  amount: number;
  paymentMethod: 'momo_mtn' | 'momo_telecel' | 'momo_at' | 'bank_deposit' | 'cash' | 'card' | 'cheque';
  transactionReference: string;
  paymentDate: string;
  recordedByUserId: string;
  recorderName?: string;
  notes?: string;
}

export interface TimetableSlot {
  id: string;
  schoolId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  startTime: string;
  endTime: string;
  room: string;
  className?: string;
  subjectName?: string;
  subjectCode?: string;
  teacherName?: string;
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
  className?: string;
  subjectName?: string;
  teacherName?: string;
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

export const GHANA_REGIONS = [
  'Ahafo',
  'Ashanti',
  'Bono',
  'Bono East',
  'Central',
  'Eastern',
  'Greater Accra',
  'North East',
  'Northern',
  'Oti',
  'Savannah',
  'Upper East',
  'Upper West',
  'Volta',
  'Western',
  'Western North',
];
