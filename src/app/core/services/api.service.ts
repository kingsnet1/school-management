import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import {
  User,
  School,
  Student,
  Staff,
  Guardian,
  ClassRoom,
  Subject,
  TeacherAssignment,
  AttendanceRecord,
  StudentMark,
  ReportCardSummary,
  FeeStructure,
  Invoice,
  Payment,
  TimetableSlot,
  Assignment,
  Announcement,
  AuditLog,
  GradeScaleItem,
} from '../models';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private http = inject(HttpClient);

  // Authentication State
  public currentUser = signal<User | null>(null);
  public currentSchool = signal<School | null>(null);
  public token = signal<string | null>(null);

  constructor() {
    if (typeof window !== 'undefined') {
      const savedToken = localStorage.getItem('ghsms_token');
      const savedUser = localStorage.getItem('ghsms_user');
      const savedSchool = localStorage.getItem('ghsms_school');

      if (savedUser) {
        try {
          if (savedToken) this.token.set(savedToken);
          this.currentUser.set(JSON.parse(savedUser));
          if (savedSchool) {
            this.currentSchool.set(JSON.parse(savedSchool));
          } else {
            this.currentSchool.set(this.getDefaultSchool());
          }
        } catch {
          this.initDefaultSession();
        }
      } else {
        this.initDefaultSession();
      }
    }
  }

  public getDefaultSchool(): School {
    return {
      id: 'sch_achimota_basic',
      name: 'Achimota Basic School',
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
      activeAcademicYearId: 'ay_2025_2026',
      activeTermId: 'term_2025_2026_2',
      assessmentContinuousWeight: 30,
      assessmentExamWeight: 70,
      rankingEnabled: true,
      rankingMetric: 'total',
      status: 'active',
      createdAt: '2025-01-10T08:00:00.000Z',
    };
  }

  private initDefaultSession(): void {
    const defaultUser: User = {
      id: 'usr_head_achimota',
      schoolId: 'sch_achimota_basic',
      name: 'Dr. Evelyn Mensah-Bonsu',
      email: 'head@achimotabasic.edu.gh',
      phone: '+233 24 412 3456',
      role: 'headteacher',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=160&auto=format&fit=crop&q=80',
      status: 'active',
      createdAt: '2025-01-10T00:00:00.000Z',
    };
    const defaultSchool = this.getDefaultSchool();
    this.currentUser.set(defaultUser);
    this.currentSchool.set(defaultSchool);
    if (typeof window !== 'undefined') {
      localStorage.setItem('ghsms_user', JSON.stringify(defaultUser));
      localStorage.setItem('ghsms_school', JSON.stringify(defaultSchool));
    }
  }

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders();
    const t = this.token();
    if (t) {
      headers = headers.set('Authorization', `Bearer ${t}`);
    }
    const s = this.currentSchool();
    if (s && s.id) {
      headers = headers.set('x-school-id', s.id);
    } else {
      headers = headers.set('x-school-id', 'sch_achimota_basic');
    }
    const u = this.currentUser();
    if (u && u.id) {
      headers = headers.set('x-user-id', u.id);
    }
    return headers;
  }

  // Auth APIs
  login(credentials: { email: string; password: string }): Observable<{ token: string; user: User; school: School | null }> {
    return this.http.post<{ token: string; user: User; school: School | null }>('/api/auth/login', credentials).pipe(
      tap((res) => {
        this.token.set(res.token);
        this.currentUser.set(res.user);
        this.currentSchool.set(res.school);
        if (typeof window !== 'undefined') {
          localStorage.setItem('ghsms_token', res.token);
          localStorage.setItem('ghsms_user', JSON.stringify(res.user));
          if (res.school) localStorage.setItem('ghsms_school', JSON.stringify(res.school));
        }
      })
    );
  }

  switchAccount(userId: string): Observable<{ token: string; user: User; school: School | null }> {
    return this.http.post<{ token: string; user: User; school: School | null }>('/api/auth/switch-account', { userId }).pipe(
      tap((res) => {
        this.token.set(res.token);
        this.currentUser.set(res.user);
        this.currentSchool.set(res.school);
        if (typeof window !== 'undefined') {
          localStorage.setItem('ghsms_token', res.token);
          localStorage.setItem('ghsms_user', JSON.stringify(res.user));
          if (res.school) localStorage.setItem('ghsms_school', JSON.stringify(res.school));
        }
      })
    );
  }

  getDemoAccounts(): Observable<{ id: string; name: string; email: string; role: string; schoolName: string; avatar: string }[]> {
    return this.http.get<{ id: string; name: string; email: string; role: string; schoolName: string; avatar: string }[]>('/api/auth/demo-accounts');
  }

  logout(): void {
    if (this.token()) {
      this.http.post('/api/auth/logout', {}, { headers: this.getHeaders() }).subscribe({
        next: () => {
          // Token invalidated on server
        },
        error: (err) => {
          console.warn('Logout notification error', err);
        },
      });
    }
    this.token.set(null);
    this.currentUser.set(null);
    this.currentSchool.set(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ghsms_token');
      localStorage.removeItem('ghsms_user');
      localStorage.removeItem('ghsms_school');
    }
  }

  getMe(): Observable<{ user: User; school: School | null; linkedStudent?: Student }> {
    return this.http.get<{ user: User; school: School | null; linkedStudent?: Student }>('/api/auth/me', { headers: this.getHeaders() });
  }

  // Schools
  getSchools(): Observable<School[]> {
    return this.http.get<School[]>('/api/schools', { headers: this.getHeaders() });
  }

  getSchool(id: string): Observable<School> {
    return this.http.get<School>(`/api/schools/${id}`, { headers: this.getHeaders() });
  }

  createSchool(data: Partial<School> & { adminName?: string; adminEmail?: string }): Observable<School> {
    return this.http.post<School>('/api/schools', data, { headers: this.getHeaders() });
  }

  updateSchool(id: string, data: Partial<School>): Observable<School> {
    return this.http.put<School>(`/api/schools/${id}`, data, { headers: this.getHeaders() });
  }

  // Academics
  getAcademicsOverview(): Observable<{
    years: any[];
    terms: any[];
    classes: ClassRoom[];
    subjects: Subject[];
    houses: any[];
    gradeScales: GradeScaleItem[];
    teacherAssignments: TeacherAssignment[];
  }> {
    return this.http.get<any>('/api/academics/overview', { headers: this.getHeaders() });
  }

  getClasses(): Observable<ClassRoom[]> {
    return this.http.get<ClassRoom[]>('/api/academics/classes', { headers: this.getHeaders() });
  }

  getSubjects(): Observable<Subject[]> {
    return this.http.get<Subject[]>('/api/academics/subjects', { headers: this.getHeaders() });
  }

  getHouses(): Observable<any[]> {
    return this.http.get<any[]>('/api/academics/houses', { headers: this.getHeaders() });
  }

  getTerms(): Observable<any[]> {
    return this.http.get<any[]>('/api/academics/terms', { headers: this.getHeaders() });
  }

  getAcademicYears(): Observable<any[]> {
    return this.http.get<any[]>('/api/academics/years', { headers: this.getHeaders() });
  }

  createClass(data: Partial<ClassRoom>): Observable<ClassRoom> {
    return this.http.post<ClassRoom>('/api/academics/classes', data, { headers: this.getHeaders() });
  }

  updateClass(id: string, data: Partial<ClassRoom>): Observable<ClassRoom> {
    return this.http.put<ClassRoom>(`/api/academics/classes/${id}`, data, { headers: this.getHeaders() });
  }

  createSubject(data: Partial<Subject>): Observable<Subject> {
    return this.http.post<Subject>('/api/academics/subjects', data, { headers: this.getHeaders() });
  }

  assignTeacher(data: { teacherId: string; subjectId: string; classId: string; academicYearId?: string; termId?: string }): Observable<TeacherAssignment> {
    return this.http.post<TeacherAssignment>('/api/academics/teacher-assignments', data, { headers: this.getHeaders() });
  }

  updateGradeScale(items: GradeScaleItem[]): Observable<GradeScaleItem[]> {
    return this.http.put<GradeScaleItem[]>('/api/academics/grade-scale', items, { headers: this.getHeaders() });
  }

  // Students
  getStudents(params?: { classId?: string; gender?: string; status?: string; search?: string }): Observable<Student[]> {
    let httpParams = new HttpParams();
    if (params?.classId) httpParams = httpParams.set('classId', params.classId);
    if (params?.gender) httpParams = httpParams.set('gender', params.gender);
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.search) httpParams = httpParams.set('search', params.search);

    return this.http.get<Student[]>('/api/students', { headers: this.getHeaders(), params: httpParams });
  }

  getStudent(id: string): Observable<Student & { recentAttendance: any[]; invoices: any[]; results: any[]; reportCards: any[] }> {
    return this.http.get<any>(`/api/students/${id}`, { headers: this.getHeaders() });
  }

  createStudent(data: Partial<Student>): Observable<Student> {
    return this.http.post<Student>('/api/students', data, { headers: this.getHeaders() });
  }

  updateStudent(id: string, data: Partial<Student>): Observable<Student> {
    return this.http.put<Student>(`/api/students/${id}`, data, { headers: this.getHeaders() });
  }

  importStudents(rows: any[], defaultClassId?: string): Observable<{ success: boolean; count: number }> {
    return this.http.post<{ success: boolean; count: number }>('/api/students/import', { rows, defaultClassId }, { headers: this.getHeaders() });
  }

  // Staff
  getStaff(params?: { roleType?: string; department?: string; search?: string }): Observable<Staff[]> {
    let httpParams = new HttpParams();
    if (params?.roleType) httpParams = httpParams.set('roleType', params.roleType);
    if (params?.department) httpParams = httpParams.set('department', params.department);
    if (params?.search) httpParams = httpParams.set('search', params.search);

    return this.http.get<Staff[]>('/api/staff', { headers: this.getHeaders(), params: httpParams });
  }

  createStaff(data: Partial<Staff> & { createUserAccount?: boolean; userRole?: string }): Observable<Staff> {
    return this.http.post<Staff>('/api/staff', data, { headers: this.getHeaders() });
  }

  // Guardians
  getGuardians(): Observable<Guardian[]> {
    return this.http.get<Guardian[]>('/api/guardians', { headers: this.getHeaders() });
  }

  createGuardian(data: Partial<Guardian> & { studentIds?: string[] }): Observable<Guardian> {
    return this.http.post<Guardian>('/api/guardians', data, { headers: this.getHeaders() });
  }

  // Attendance
  getAttendance(params?: { classId?: string; date?: string; studentId?: string; startDate?: string; endDate?: string }): Observable<AttendanceRecord[]> {
    let httpParams = new HttpParams();
    if (params?.classId) httpParams = httpParams.set('classId', params.classId);
    if (params?.date) httpParams = httpParams.set('date', params.date);
    if (params?.studentId) httpParams = httpParams.set('studentId', params.studentId);
    if (params?.startDate) httpParams = httpParams.set('startDate', params.startDate);
    if (params?.endDate) httpParams = httpParams.set('endDate', params.endDate);

    return this.http.get<AttendanceRecord[]>('/api/attendance', { headers: this.getHeaders(), params: httpParams });
  }

  saveAttendanceBatch(data: { classId: string; date: string; records: { studentId: string; status: string; remarks?: string }[] }): Observable<any> {
    return this.http.post('/api/attendance/batch', data, { headers: this.getHeaders() });
  }

  // Results & Marks
  getMarksSheet(params: { classId: string; subjectId: string; termId?: string; academicYearId?: string }): Observable<{
    classId: string;
    subjectId: string;
    termId: string;
    academicYearId: string;
    continuousWeight: number;
    examWeight: number;
    students: {
      studentId: string;
      studentCode: string;
      studentName: string;
      photo: string;
      continuousScore: number;
      examScore: number;
      totalScore: number;
      grade: string;
      gradePoint: number;
      teacherRemark: string;
      status: string;
    }[];
  }> {
    let httpParams = new HttpParams().set('classId', params.classId).set('subjectId', params.subjectId);
    if (params.termId) httpParams = httpParams.set('termId', params.termId);
    if (params.academicYearId) httpParams = httpParams.set('academicYearId', params.academicYearId);

    return this.http.get<any>('/api/results/sheet', { headers: this.getHeaders(), params: httpParams });
  }

  saveMarks(data: {
    classId: string;
    subjectId: string;
    termId?: string;
    academicYearId?: string;
    status: 'draft' | 'submitted';
    marks: { studentId: string; continuousScore: number; examScore: number; teacherRemark?: string }[];
  }): Observable<{ success: boolean; count: number; status: string }> {
    return this.http.post<any>('/api/results/save-marks', data, { headers: this.getHeaders() });
  }

  approveAndPublishResults(data: { classId: string; termId?: string; academicYearId?: string }): Observable<{ success: boolean; studentsProcessed: number }> {
    return this.http.post<any>('/api/results/approve-and-publish', data, { headers: this.getHeaders() });
  }

  getStudentReportCard(studentId: string, params?: { termId?: string; academicYearId?: string }): Observable<{
    school: School;
    student: Student;
    className: string;
    houseName: string;
    termName: string;
    academicYearName: string;
    subjects: (StudentMark & { subjectCode: string; subjectName: string; department: string })[];
    summary: ReportCardSummary;
    gradingScale: GradeScaleItem[];
  }> {
    let httpParams = new HttpParams();
    if (params?.termId) httpParams = httpParams.set('termId', params.termId);
    if (params?.academicYearId) httpParams = httpParams.set('academicYearId', params.academicYearId);

    return this.http.get<any>(`/api/results/report-card/${studentId}`, { headers: this.getHeaders(), params: httpParams });
  }

  updateReportCardRemarks(studentId: string, data: Partial<ReportCardSummary>): Observable<ReportCardSummary> {
    return this.http.put<ReportCardSummary>(`/api/results/report-card/${studentId}/remarks`, data, { headers: this.getHeaders() });
  }

  // Fees & Payments
  getFeeStructures(): Observable<FeeStructure[]> {
    return this.http.get<FeeStructure[]>('/api/fees/structures', { headers: this.getHeaders() });
  }

  createFeeStructure(data: Partial<FeeStructure>): Observable<FeeStructure> {
    return this.http.post<FeeStructure>('/api/fees/structures', data, { headers: this.getHeaders() });
  }

  generateInvoices(data: { classId?: string; dueDate?: string; feeIds?: string[] }): Observable<{ success: boolean; invoicesCreated: number }> {
    return this.http.post<{ success: boolean; invoicesCreated: number }>('/api/fees/generate-invoices', data, { headers: this.getHeaders() });
  }

  getInvoices(params?: { status?: string; studentId?: string; classId?: string }): Observable<Invoice[]> {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.studentId) httpParams = httpParams.set('studentId', params.studentId);
    if (params?.classId) httpParams = httpParams.set('classId', params.classId);

    return this.http.get<Invoice[]>('/api/fees/invoices', { headers: this.getHeaders(), params: httpParams });
  }

  recordPayment(data: {
    invoiceId: string;
    amount: number;
    paymentMethod: string;
    transactionReference?: string;
    notes?: string;
  }): Observable<{ payment: Payment; invoice: Invoice }> {
    return this.http.post<{ payment: Payment; invoice: Invoice }>('/api/fees/payments', data, { headers: this.getHeaders() });
  }

  getPayments(params?: { studentId?: string; invoiceId?: string }): Observable<Payment[]> {
    let httpParams = new HttpParams();
    if (params?.studentId) httpParams = httpParams.set('studentId', params.studentId);
    if (params?.invoiceId) httpParams = httpParams.set('invoiceId', params.invoiceId);

    return this.http.get<Payment[]>('/api/fees/payments', { headers: this.getHeaders(), params: httpParams });
  }

  // Timetable
  getTimetable(params?: { classId?: string; teacherId?: string }): Observable<TimetableSlot[]> {
    let httpParams = new HttpParams();
    if (params?.classId) httpParams = httpParams.set('classId', params.classId);
    if (params?.teacherId) httpParams = httpParams.set('teacherId', params.teacherId);

    return this.http.get<TimetableSlot[]>('/api/timetable', { headers: this.getHeaders(), params: httpParams });
  }

  createTimetableSlot(data: Partial<TimetableSlot>): Observable<TimetableSlot> {
    return this.http.post<TimetableSlot>('/api/timetable', data, { headers: this.getHeaders() });
  }

  deleteTimetableSlot(id: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`/api/timetable/${id}`, { headers: this.getHeaders() });
  }

  // Assignments
  getAssignments(params?: { classId?: string; teacherId?: string }): Observable<Assignment[]> {
    let httpParams = new HttpParams();
    if (params?.classId) httpParams = httpParams.set('classId', params.classId);
    if (params?.teacherId) httpParams = httpParams.set('teacherId', params.teacherId);

    return this.http.get<Assignment[]>('/api/assignments', { headers: this.getHeaders(), params: httpParams });
  }

  createAssignment(data: Partial<Assignment>): Observable<Assignment> {
    return this.http.post<Assignment>('/api/assignments', data, { headers: this.getHeaders() });
  }

  // Announcements
  getAnnouncements(): Observable<Announcement[]> {
    return this.http.get<Announcement[]>('/api/announcements', { headers: this.getHeaders() });
  }

  createAnnouncement(data: Partial<Announcement>): Observable<Announcement> {
    return this.http.post<Announcement>('/api/announcements', data, { headers: this.getHeaders() });
  }

  // Audit Logs & Reports
  getAuditLogs(params?: { action?: string; search?: string; schoolId?: string }): Observable<AuditLog[]> {
    let httpParams = new HttpParams();
    if (params?.action) httpParams = httpParams.set('action', params.action);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.schoolId) httpParams = httpParams.set('schoolId', params.schoolId);

    return this.http.get<AuditLog[]>('/api/audit/logs', { headers: this.getHeaders(), params: httpParams });
  }

  getDashboardStats(): Observable<any> {
    return this.http.get<any>('/api/reports/dashboard-stats', { headers: this.getHeaders() });
  }
}
