import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { ExportService } from '../../core/services/export.service';
import { Student } from '../../core/models';

@Component({
  selector: 'app-report-cards',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 class="text-xl font-bold text-slate-800 dark:text-white">Terminal Report Cards</h2>
          <p class="text-xs text-slate-500">Official Ghanaian Basic & Senior High School terminal assessment sheets & transcripts</p>
        </div>

        <div class="flex items-center gap-2">
          @if (reportData()) {
            @if (canEditRemarks()) {
              <button
                (click)="openRemarksModal()"
                class="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <mat-icon class="text-[16px]">edit_note</mat-icon>
                <span>Edit Remarks</span>
              </button>
            }

            <button
              (click)="printReport()"
              class="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <mat-icon class="text-[16px]">print</mat-icon>
              <span>Print</span>
            </button>

            <button
              (click)="downloadPDF()"
              class="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <mat-icon class="text-[16px]">picture_as_pdf</mat-icon>
              <span>Download PDF</span>
            </button>
          }
        </div>
      </div>

      <!-- STUDENT SELECTOR (Hidden on Print) -->
      <div class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Select Student to View Terminal Report</label>
        <select
          [formControl]="studentSelectControl"
          (change)="loadStudentReport()"
          class="w-full sm:max-w-md px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        >
          @for (s of students(); track s.id) {
            <option [value]="s.id">
              {{ s.firstName }} {{ s.lastName }} ({{ s.studentId }}) — {{ s.className }}
            </option>
          }
        </select>
      </div>

      <!-- ================= OFFICIAL REPORT CARD SHEET PREVIEW ================= -->
      @if (reportData(); as r) {
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm p-6 sm:p-8 max-w-4xl mx-auto print:border-none print:shadow-none print:p-0">
          <!-- 1. School Header with Crest -->
          <div class="border-b-2 border-slate-900 dark:border-slate-700 pb-5">
            <div class="flex items-center justify-between gap-4">
              <img [src]="r.school.logo" alt="School Crest" class="w-20 h-20 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700" />
              <div class="text-center flex-1">
                <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight uppercase">
                  {{ r.school.name }}
                </h1>
                <p class="text-xs font-serif italic text-indigo-700 dark:text-indigo-400 font-semibold mt-0.5">
                  "{{ r.school.motto }}"
                </p>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {{ r.school.address }} • Digital Address: {{ r.school.digitalAddress }} • Tel: {{ r.school.phone }}
                </p>
                <div class="inline-block mt-2 px-3 py-0.5 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[11px] font-bold uppercase tracking-wider">
                  Terminal Assessment Report Card
                </div>
              </div>
              <div class="w-20 flex justify-end">
                <img
                  [src]="r.student.photo || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100&auto=format&fit=crop&q=80'"
                  alt="Student Photo"
                  class="w-18 h-20 rounded-lg object-cover ring-1 ring-slate-300 dark:ring-slate-700"
                />
              </div>
            </div>
          </div>

          <!-- 2. Student Bio & Metadata Grid -->
          <div class="my-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span class="text-slate-400 block text-[10px] uppercase font-semibold">Student Name</span>
              <span class="font-bold text-slate-800 dark:text-white">{{ r.student.firstName }} {{ r.student.middleName || '' }} {{ r.student.lastName }}</span>
            </div>
            <div>
              <span class="text-slate-400 block text-[10px] uppercase font-semibold">Student ID / Adm</span>
              <span class="font-mono font-bold text-indigo-600 dark:text-indigo-400">{{ r.student.studentId }}</span>
            </div>
            <div>
              <span class="text-slate-400 block text-[10px] uppercase font-semibold">Class / Stream</span>
              <span class="font-bold text-slate-800 dark:text-white">{{ r.className }}</span>
            </div>
            <div>
              <span class="text-slate-400 block text-[10px] uppercase font-semibold">Academic Term</span>
              <span class="font-bold text-slate-800 dark:text-white">{{ r.termName }} ({{ r.academicYearName }})</span>
            </div>
            <div>
              <span class="text-slate-400 block text-[10px] uppercase font-semibold">House of Residence</span>
              <span class="font-bold text-slate-800 dark:text-white">{{ r.houseName }}</span>
            </div>
            <div>
              <span class="text-slate-400 block text-[10px] uppercase font-semibold">Term Attendance</span>
              <span class="font-bold text-slate-800 dark:text-white">{{ r.summary.attendanceDaysPresent }} / {{ r.summary.attendanceTotalDays }} Days</span>
            </div>
            <div>
              <span class="text-slate-400 block text-[10px] uppercase font-semibold">Position in Class</span>
              <span class="font-extrabold text-indigo-600 dark:text-indigo-400">
                {{ r.summary.positionInClass }} out of {{ r.summary.totalStudentsInClass }}
              </span>
            </div>
            <div>
              <span class="text-slate-400 block text-[10px] uppercase font-semibold">Terminal Average / GPA</span>
              <span class="font-bold text-slate-800 dark:text-white">{{ r.summary.averageScore }}% (GPA: {{ r.summary.gpa }})</span>
            </div>
          </div>

          <!-- 3. Academic Marks Table -->
          <div class="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="bg-slate-900 text-white dark:bg-slate-800 text-[11px] font-bold uppercase tracking-wider">
                  <th class="py-2.5 px-3">#</th>
                  <th class="py-2.5 px-3">Subject</th>
                  <th class="py-2.5 px-3 text-center">Class Score (30%)</th>
                  <th class="py-2.5 px-3 text-center">Exam Score (70%)</th>
                  <th class="py-2.5 px-3 text-center">Total (100%)</th>
                  <th class="py-2.5 px-3 text-center">Grade</th>
                  <th class="py-2.5 px-3 text-center">GP</th>
                  <th class="py-2.5 px-3">Teacher's Remark</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                @for (sub of r.subjects; track sub.id; let idx = $index) {
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td class="py-2.5 px-3 font-mono text-slate-400">{{ idx + 1 }}</td>
                    <td class="py-2.5 px-3 font-bold text-slate-800 dark:text-white">{{ sub.subjectName }}</td>
                    <td class="py-2.5 px-3 text-center font-mono text-slate-700 dark:text-slate-300">{{ sub.continuousScore }}</td>
                    <td class="py-2.5 px-3 text-center font-mono text-slate-700 dark:text-slate-300">{{ sub.examScore }}</td>
                    <td class="py-2.5 px-3 text-center font-mono font-bold text-slate-800 dark:text-white">{{ sub.totalScore }}%</td>
                    <td class="py-2.5 px-3 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">{{ sub.grade }}</td>
                    <td class="py-2.5 px-3 text-center font-mono text-slate-700 dark:text-slate-300">{{ sub.gradePoint }}</td>
                    <td class="py-2.5 px-3 text-slate-600 dark:text-slate-300 italic">{{ sub.teacherRemark }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- 4. Remarks & Signatures Section -->
          <div class="my-5 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 space-y-3 text-xs">
            <div class="flex items-start gap-2">
              <span class="font-bold text-slate-800 dark:text-white min-w-36">Conduct / Discipline:</span>
              <span class="text-slate-700 dark:text-slate-300">{{ r.summary.conductRemark || 'Well mannered, polite, and law abiding.' }}</span>
            </div>
            <div class="flex items-start gap-2">
              <span class="font-bold text-slate-800 dark:text-white min-w-36">Attitude to Work:</span>
              <span class="text-slate-700 dark:text-slate-300">{{ r.summary.attitudeRemark || 'Demonstrates exceptional dedication and consistency.' }}</span>
            </div>
            <div class="flex items-start gap-2">
              <span class="font-bold text-slate-800 dark:text-white min-w-36">Class Teacher's Remark:</span>
              <span class="text-slate-700 dark:text-slate-300">{{ r.summary.classTeacherRemark || 'An impressive terminal performance. Keep up the high standard.' }}</span>
            </div>
            <div class="flex items-start gap-2">
              <span class="font-bold text-slate-800 dark:text-white min-w-36">Headmaster's Remark:</span>
              <span class="text-slate-700 dark:text-slate-300 font-medium">{{ r.summary.headmasterRemark || 'Very satisfactory result. Promoted to next stage.' }}</span>
            </div>
            <div class="flex items-start gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <span class="font-bold text-indigo-700 dark:text-indigo-400 min-w-36">Next Term Begins:</span>
              <span class="font-bold text-slate-800 dark:text-white">{{ r.summary.nextTermBeginsDate || '05 May 2026' }}</span>
            </div>
          </div>

          <!-- 5. Stamp / Signatures Row -->
          <div class="mt-8 pt-4 flex items-end justify-between text-center text-xs text-slate-600 dark:text-slate-400">
            <div class="w-48">
              <div class="border-b border-slate-400 dark:border-slate-600 mb-1 h-8"></div>
              <p class="font-bold text-slate-800 dark:text-white">Class Teacher's Signature</p>
            </div>
            <div class="w-48">
              <div class="border-b border-slate-400 dark:border-slate-600 mb-1 h-8"></div>
              <p class="font-bold text-slate-800 dark:text-white">Principal's Signature & Stamp</p>
            </div>
          </div>
        </div>
      }

      <!-- ================= EDIT REMARKS MODAL ================= -->
      @if (isRemarksModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl max-w-xl w-full p-6">
            <div class="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 class="text-base font-bold text-slate-800 dark:text-white">Edit Terminal Remarks</h3>
              <button (click)="isRemarksModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form [formGroup]="remarksForm" (ngSubmit)="saveRemarks()" class="mt-4 space-y-3.5">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Conduct & Discipline</label>
                <input
                  type="text"
                  formControlName="conductRemark"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Attitude to Studies</label>
                <input
                  type="text"
                  formControlName="attitudeRemark"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Class Teacher's Remark</label>
                <input
                  type="text"
                  formControlName="classTeacherRemark"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Headmaster's Remark</label>
                <input
                  type="text"
                  formControlName="headmasterRemark"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Next Term Begins</label>
                <input
                  type="text"
                  formControlName="nextTermBeginsDate"
                  placeholder="05 May 2026"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div class="pt-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="isRemarksModalOpen.set(false)"
                  class="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs shadow-xs"
                >
                  Save Remarks
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class ReportCardsComponent {
  private api = inject(ApiService);
  private export = inject(ExportService);

  public students = signal<Student[]>([]);
  public reportData = signal<any>(null);
  public isRemarksModalOpen = signal<boolean>(false);

  public studentSelectControl = new FormControl('');

  public remarksForm = new FormGroup({
    conductRemark: new FormControl(''),
    attitudeRemark: new FormControl(''),
    classTeacherRemark: new FormControl(''),
    headmasterRemark: new FormControl(''),
    nextTermBeginsDate: new FormControl('05 May 2026'),
  });

  constructor() {
    this.init();
  }

  init() {
    this.api.getStudents().subscribe((res) => {
      this.students.set(res);
      if (res.length > 0) {
        this.studentSelectControl.setValue(res[0].id);
        this.loadStudentReport();
      }
    });
  }

  loadStudentReport() {
    const studentId = this.studentSelectControl.value;
    if (!studentId) return;

    this.api.getStudentReportCard(studentId).subscribe((data) => {
      this.reportData.set(data);
    });
  }

  printReport() {
    window.print();
  }

  downloadPDF() {
    const data = this.reportData();
    if (!data) return;
    this.export.generateReportCardPDF(data);
  }

  openRemarksModal() {
    const r = this.reportData();
    if (!r) return;

    this.remarksForm.patchValue({
      conductRemark: r.summary?.conductRemark || 'Well behaved and respectful student.',
      attitudeRemark: r.summary?.attitudeRemark || 'Shows keen interest and active participation.',
      classTeacherRemark: r.summary?.classTeacherRemark || 'A commendable term performance.',
      headmasterRemark: r.summary?.headmasterRemark || 'Very satisfactory result. Promoted.',
      nextTermBeginsDate: r.summary?.nextTermBeginsDate || '05 May 2026',
    });
    this.isRemarksModalOpen.set(true);
  }

  saveRemarks() {
    const studentId = this.studentSelectControl.value;
    if (!studentId) return;

    this.api.updateReportCardRemarks(studentId, this.remarksForm.value as any).subscribe(() => {
      this.isRemarksModalOpen.set(false);
      this.loadStudentReport();
    });
  }

  canEditRemarks(): boolean {
    const role = this.api.currentUser()?.role;
    return role === 'super_admin' || role === 'school_admin' || role === 'headteacher' || role === 'teacher';
  }
}
