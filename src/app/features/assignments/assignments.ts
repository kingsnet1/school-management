import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { Assignment, ClassRoom, Subject } from '../../core/models';

@Component({
  selector: 'app-assignments',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-800 dark:text-white">Homework & Assignments</h2>
          <p class="text-xs text-slate-500">Post continuous assessment projects, track student deadlines, and view class submissions</p>
        </div>

        @if (canPostAssignment()) {
          <button
            (click)="isAddModalOpen.set(true)"
            class="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors self-start sm:self-center"
          >
            <mat-icon class="text-[16px]">add_task</mat-icon>
            <span>Create Assignment</span>
          </button>
        }
      </div>

      <!-- ASSIGNMENTS GRID -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        @for (assignItem of assignments(); track assignItem.id) {
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col justify-between hover:border-indigo-300 dark:hover:border-indigo-700/60 transition-all">
            <div>
              <div class="flex items-center justify-between">
                <span class="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
                  {{ assignItem.className }}
                </span>
                <span class="text-xs font-mono font-bold text-slate-500">Max: {{ assignItem.totalMarks }} Marks</span>
              </div>

              <h3 class="font-bold text-base text-slate-800 dark:text-white mt-2.5">{{ assignItem.title }}</h3>
              <p class="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{{ assignItem.subjectName }}</p>
              <p class="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-3 leading-relaxed">{{ assignItem.description }}</p>
            </div>

            <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <span class="flex items-center gap-1">
                <mat-icon class="text-[16px] text-red-500">alarm</mat-icon>
                <span>Due: {{ assignItem.dueDate }}</span>
              </span>
              <span class="font-medium text-slate-700 dark:text-slate-300">By {{ assignItem.teacherName }}</span>
            </div>
          </div>
        } @empty {
          <div class="col-span-full py-12 text-center text-slate-400 text-xs">
            No assignments currently posted for this academic period.
          </div>
        }
      </div>

      <!-- ================= CREATE ASSIGNMENT MODAL ================= -->
      @if (isAddModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <div class="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 class="text-base font-bold text-slate-800 dark:text-white">Create New Homework Task</h3>
              <button (click)="isAddModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form [formGroup]="assignmentForm" (ngSubmit)="saveAssignment()" class="mt-4 space-y-3.5">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Class *</label>
                <select
                  formControlName="classId"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  @for (c of classes(); track c.id) {
                    <option [value]="c.id">{{ c.name }}</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject *</label>
                <select
                  formControlName="subjectId"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  @for (s of subjects(); track s.id) {
                    <option [value]="s.id">{{ s.name }} ({{ s.code }})</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Assignment Title *</label>
                <input
                  type="text"
                  formControlName="title"
                  placeholder="e.g. Quadratic Equations & Word Problems"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Task Instructions *</label>
                <textarea
                  rows="3"
                  formControlName="description"
                  placeholder="Provide problem questions or references..."
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                ></textarea>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Max Score</label>
                  <input
                    type="number"
                    formControlName="totalMarks"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Due Date *</label>
                  <input
                    type="date"
                    formControlName="dueDate"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div class="pt-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="isAddModalOpen.set(false)"
                  class="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="assignmentForm.invalid"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium text-xs shadow-xs"
                >
                  Publish Homework
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class AssignmentsComponent {
  private api = inject(ApiService);

  public assignments = signal<Assignment[]>([]);
  public classes = signal<ClassRoom[]>([]);
  public subjects = signal<Subject[]>([]);
  public isAddModalOpen = signal<boolean>(false);

  public assignmentForm = new FormGroup({
    classId: new FormControl('', [Validators.required]),
    subjectId: new FormControl('', [Validators.required]),
    title: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
    totalMarks: new FormControl(20, [Validators.required]),
    dueDate: new FormControl('2026-03-30', [Validators.required]),
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.api.getAssignments().subscribe((res) => this.assignments.set(res));
    this.api.getAcademicsOverview().subscribe((res) => {
      this.classes.set(res.classes);
      this.subjects.set(res.subjects);
      if (res.classes.length > 0 && !this.assignmentForm.value.classId) {
        this.assignmentForm.patchValue({ classId: res.classes[0].id });
      }
      if (res.subjects.length > 0 && !this.assignmentForm.value.subjectId) {
        this.assignmentForm.patchValue({ subjectId: res.subjects[0].id });
      }
    });
  }

  saveAssignment() {
    if (this.assignmentForm.invalid) return;

    this.api.createAssignment(this.assignmentForm.value as any).subscribe(() => {
      this.isAddModalOpen.set(false);
      this.loadData();
    });
  }

  canPostAssignment(): boolean {
    const role = this.api.currentUser()?.role;
    return role === 'super_admin' || role === 'school_admin' || role === 'headteacher' || role === 'teacher';
  }
}
