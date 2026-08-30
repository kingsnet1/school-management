import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { ClassRoom, Subject, GradeScaleItem } from '../../core/models';

@Component({
  selector: 'app-results',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-800 dark:text-white">Terminal Marks & Assessment Sheet</h2>
          <p class="text-xs text-slate-500">
            Ghana Standard Weighting: 30% Continuous Assessment (Class Tests & Projects) + 70% Terminal Examination
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          @if (canApprove()) {
            <button
              (click)="approveAndPublish()"
              [disabled]="isPublishing()"
              class="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <mat-icon class="text-[16px]">{{ isPublishing() ? 'autorenew' : 'verified' }}</mat-icon>
              <span>{{ isPublishing() ? 'Processing...' : 'Approve & Rank Class' }}</span>
            </button>
          }

          <button
            (click)="saveMarks('draft')"
            [disabled]="isSaving()"
            class="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <mat-icon class="text-[16px]">save</mat-icon>
            <span>Save Draft</span>
          </button>

          <button
            (click)="saveMarks('submitted')"
            [disabled]="isSaving()"
            class="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <mat-icon class="text-[16px]">send</mat-icon>
            <span>Submit to Headteacher</span>
          </button>
        </div>
      </div>

      <!-- SELECTORS BAR -->
      <div class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Class / Form</label>
          <select
            [formControl]="classControl"
            (change)="loadSheet()"
            class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            @for (c of classes(); track c.id) {
              <option [value]="c.id">{{ c.name }}</option>
            }
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject</label>
          <select
            [formControl]="subjectControl"
            (change)="loadSheet()"
            class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            @for (s of subjects(); track s.id) {
              <option [value]="s.id">{{ s.name }} ({{ s.code }})</option>
            }
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Term</label>
          <div class="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 font-semibold">
            Second Term (2025/2026)
          </div>
        </div>

        <!-- SUMMARY BADGE -->
        <div class="flex items-center justify-between p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800">
          <div>
            <p class="text-[10px] uppercase font-bold text-indigo-800 dark:text-indigo-300">Continuous Assessment</p>
            <p class="text-xs font-bold text-indigo-700 dark:text-indigo-200">30% Class + 70% Exam</p>
          </div>
          <mat-icon class="text-indigo-600">calculate</mat-icon>
        </div>
      </div>

      <!-- MARKS SHEET TABLE -->
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th class="py-3 px-4">#</th>
                <th class="py-3 px-4">Student</th>
                <th class="py-3 px-4">ID Number</th>
                <th class="py-3 px-4 text-center">Class Mark (30%)</th>
                <th class="py-3 px-4 text-center">Exam Mark (70%)</th>
                <th class="py-3 px-4 text-center">Total (100%)</th>
                <th class="py-3 px-4 text-center">Grade</th>
                <th class="py-3 px-4 text-center">GP</th>
                <th class="py-3 px-4">Teacher Remark</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (row of marksRows(); track row.studentId; let idx = $index) {
                <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                  <td class="py-3 px-4 text-slate-400 font-mono">{{ idx + 1 }}</td>
                  <td class="py-3 px-4">
                    <div class="flex items-center gap-3">
                      <img
                        [src]="row.photo || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100&auto=format&fit=crop&q=80'"
                        alt="Photo"
                        class="w-8 h-8 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                      />
                      <span class="font-bold text-slate-800 dark:text-white">{{ row.studentName }}</span>
                    </div>
                  </td>
                  <td class="py-3 px-4 font-mono font-semibold text-slate-600 dark:text-slate-300">{{ row.studentCode }}</td>

                  <!-- Class Score (30%) -->
                  <td class="py-3 px-4 text-center">
                    <input
                      type="number"
                      min="0"
                      max="30"
                      [value]="row.continuousScore"
                      (input)="onContinuousChange(row, $event)"
                      class="w-16 px-2 py-1 text-center font-mono font-bold rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </td>

                  <!-- Exam Score (70%) -->
                  <td class="py-3 px-4 text-center">
                    <input
                      type="number"
                      min="0"
                      max="70"
                      [value]="row.examScore"
                      (input)="onExamChange(row, $event)"
                      class="w-16 px-2 py-1 text-center font-mono font-bold rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </td>

                  <!-- Total -->
                  <td class="py-3 px-4 text-center font-mono font-bold text-sm text-slate-800 dark:text-white">
                    {{ row.totalScore }}%
                  </td>

                  <!-- Grade -->
                  <td class="py-3 px-4 text-center">
                    <span
                      class="px-2.5 py-0.5 rounded font-mono font-bold text-xs"
                      [class.bg-emerald-100]="['A1', 'B2', 'B3'].includes(row.grade)"
                      [class.text-emerald-800]="['A1', 'B2', 'B3'].includes(row.grade)"
                      [class.dark:bg-emerald-950]="['A1', 'B2', 'B3'].includes(row.grade)"
                      [class.dark:text-emerald-300]="['A1', 'B2', 'B3'].includes(row.grade)"
                      [class.bg-amber-100]="['C4', 'C5', 'C6'].includes(row.grade)"
                      [class.text-amber-800]="['C4', 'C5', 'C6'].includes(row.grade)"
                      [class.bg-red-100]="['D7', 'E8', 'F9'].includes(row.grade)"
                      [class.text-red-800]="['D7', 'E8', 'F9'].includes(row.grade)"
                    >
                      {{ row.grade }}
                    </span>
                  </td>

                  <!-- GP -->
                  <td class="py-3 px-4 text-center font-mono font-semibold text-slate-700 dark:text-slate-300">
                    {{ row.gradePoint }}
                  </td>

                  <!-- Remark -->
                  <td class="py-3 px-4">
                    <input
                      type="text"
                      [value]="row.teacherRemark"
                      (input)="onTeacherRemarkChange(row, $event)"
                      placeholder="Remark..."
                      class="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="9" class="py-8 text-center text-slate-400 text-xs">
                    Please select a class and subject to display the marks sheet.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ResultsComponent {
  private api = inject(ApiService);

  public classes = signal<ClassRoom[]>([]);
  public subjects = signal<Subject[]>([]);
  public gradeScales = signal<GradeScaleItem[]>([]);
  public marksRows = signal<any[]>([]);

  public isSaving = signal<boolean>(false);
  public isPublishing = signal<boolean>(false);

  public classControl = new FormControl('');
  public subjectControl = new FormControl('');

  constructor() {
    this.init();
  }

  init() {
    this.api.getAcademicsOverview().subscribe((res) => {
      this.classes.set(res.classes);
      this.subjects.set(res.subjects);
      this.gradeScales.set(res.gradeScales);

      if (res.classes.length > 0) this.classControl.setValue(res.classes[0].id);
      if (res.subjects.length > 0) this.subjectControl.setValue(res.subjects[0].id);

      this.loadSheet();
    });
  }

  loadSheet() {
    const classId = this.classControl.value;
    const subjectId = this.subjectControl.value;
    if (!classId || !subjectId) return;

    this.api.getMarksSheet({ classId, subjectId }).subscribe((sheet) => {
      this.marksRows.set(sheet.students);
    });
  }

  onContinuousChange(row: any, event: Event) {
    row.continuousScore = Number((event.target as HTMLInputElement).value) || 0;
    this.calculateRow(row);
  }

  onExamChange(row: any, event: Event) {
    row.examScore = Number((event.target as HTMLInputElement).value) || 0;
    this.calculateRow(row);
  }

  onTeacherRemarkChange(row: any, event: Event) {
    row.teacherRemark = (event.target as HTMLInputElement).value;
  }

  calculateRow(row: any) {
    const cont = Math.min(30, Math.max(0, Number(row.continuousScore) || 0));
    const exam = Math.min(70, Math.max(0, Number(row.examScore) || 0));
    const total = Math.round(cont + exam);

    row.continuousScore = cont;
    row.examScore = exam;
    row.totalScore = total;

    // Calculate Grade from scale
    const scale = this.gradeScales();
    const matched = scale.find((s) => total >= s.minScore && total <= s.maxScore) || {
      grade: 'F9',
      gradePoint: 9,
      remark: 'Fail',
    };

    row.grade = matched.grade;
    row.gradePoint = matched.gradePoint;
    if (!row.teacherRemark) {
      row.teacherRemark = matched.remark;
    }
  }

  saveMarks(status: 'draft' | 'submitted') {
    const classId = this.classControl.value;
    const subjectId = this.subjectControl.value;
    if (!classId || !subjectId) return;

    this.isSaving.set(true);
    const marks = this.marksRows().map((r) => ({
      studentId: r.studentId,
      continuousScore: r.continuousScore,
      examScore: r.examScore,
      teacherRemark: r.teacherRemark,
    }));

    this.api.saveMarks({ classId, subjectId, status, marks }).subscribe({
      next: () => {
        this.isSaving.set(false);
        alert(status === 'submitted' ? 'Marks successfully submitted to Headteacher for approval!' : 'Draft marks saved!');
      },
      error: () => {
        this.isSaving.set(false);
        alert('Failed to save marks.');
      },
    });
  }

  approveAndPublish() {
    const classId = this.classControl.value;
    if (!classId) return;

    this.isPublishing.set(true);
    this.api.approveAndPublishResults({ classId }).subscribe({
      next: (res) => {
        this.isPublishing.set(false);
        alert(`Success! Calculated terminal positions, GPAs, and published report cards for ${res.studentsProcessed} students!`);
        this.loadSheet();
      },
      error: () => {
        this.isPublishing.set(false);
        alert('Failed to publish results.');
      },
    });
  }

  canApprove(): boolean {
    const role = this.api.currentUser()?.role;
    return role === 'super_admin' || role === 'school_admin' || role === 'headteacher';
  }
}
