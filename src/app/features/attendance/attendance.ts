import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { ClassRoom } from '../../core/models';

@Component({
  selector: 'app-attendance',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-800 dark:text-white">Daily Attendance Register</h2>
          <p class="text-xs text-slate-500">Record roll call, track absenteeism, and monitor student punctuality</p>
        </div>

        <div class="flex items-center gap-2">
          <button
            (click)="markAll('present')"
            class="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs transition-colors"
          >
            Mark All Present
          </button>
          <button
            (click)="saveAttendance()"
            [disabled]="isSaving()"
            class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <mat-icon class="text-[16px]">{{ isSaving() ? 'autorenew' : 'save' }}</mat-icon>
            <span>{{ isSaving() ? 'Saving...' : 'Save Register' }}</span>
          </button>
        </div>
      </div>

      <!-- CONTROLS & DATE SELECTOR -->
      <div class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Class / Form</label>
          <select
            [formControl]="selectedClassControl"
            (change)="onClassChange()"
            class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            @for (c of classes(); track c.id) {
              <option [value]="c.id">{{ c.name }}</option>
            }
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Attendance Date</label>
          <input
            type="date"
            [formControl]="selectedDateControl"
            (change)="onDateChange()"
            class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <!-- STATS SUMMARY CARD -->
        <div class="flex items-center justify-around p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
          <div>
            <p class="text-[10px] uppercase font-bold text-slate-400">Total</p>
            <p class="text-base font-bold text-slate-800 dark:text-white">{{ rollCallList().length }}</p>
          </div>
          <div>
            <p class="text-[10px] uppercase font-bold text-emerald-500">Present</p>
            <p class="text-base font-bold text-emerald-600">{{ countStatus('present') }}</p>
          </div>
          <div>
            <p class="text-[10px] uppercase font-bold text-red-500">Absent</p>
            <p class="text-base font-bold text-red-600">{{ countStatus('absent') }}</p>
          </div>
          <div>
            <p class="text-[10px] uppercase font-bold text-amber-500">Late/Exc</p>
            <p class="text-base font-bold text-amber-600">{{ countStatus('late') + countStatus('excused') }}</p>
          </div>
        </div>
      </div>

      <!-- ROLL CALL TABLE -->
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th class="py-3 px-4">#</th>
                <th class="py-3 px-4">Student</th>
                <th class="py-3 px-4">ID Number</th>
                <th class="py-3 px-4 text-center">Attendance Status</th>
                <th class="py-3 px-4">Remarks / Excuse Reason</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (item of rollCallList(); track item.studentId; let idx = $index) {
                <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                  <td class="py-3 px-4 text-slate-400 font-mono">{{ idx + 1 }}</td>
                  <td class="py-3 px-4">
                    <div class="flex items-center gap-3">
                      <img
                        [src]="item.photo || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100&auto=format&fit=crop&q=80'"
                        alt="Photo"
                        class="w-9 h-9 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                      />
                      <span class="font-bold text-slate-800 dark:text-white">{{ item.name }}</span>
                    </div>
                  </td>
                  <td class="py-3 px-4 font-mono font-semibold text-indigo-600 dark:text-indigo-400">{{ item.studentCode }}</td>
                  <td class="py-3 px-4 text-center">
                    <div class="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <button
                        (click)="setStatus(item, 'present')"
                        type="button"
                        class="px-2.5 py-1 rounded text-xs font-medium transition-all"
                        [class.bg-emerald-600]="item.status === 'present'"
                        [class.text-white]="item.status === 'present'"
                        [class.text-slate-600]="item.status !== 'present'"
                        [class.dark:text-slate-300]="item.status !== 'present'"
                      >
                        Present
                      </button>
                      <button
                        (click)="setStatus(item, 'absent')"
                        type="button"
                        class="px-2.5 py-1 rounded text-xs font-medium transition-all"
                        [class.bg-red-600]="item.status === 'absent'"
                        [class.text-white]="item.status === 'absent'"
                        [class.text-slate-600]="item.status !== 'absent'"
                        [class.dark:text-slate-300]="item.status !== 'absent'"
                      >
                        Absent
                      </button>
                      <button
                        (click)="setStatus(item, 'late')"
                        type="button"
                        class="px-2.5 py-1 rounded text-xs font-medium transition-all"
                        [class.bg-amber-500]="item.status === 'late'"
                        [class.text-white]="item.status === 'late'"
                        [class.text-slate-600]="item.status !== 'late'"
                        [class.dark:text-slate-300]="item.status !== 'late'"
                      >
                        Late
                      </button>
                      <button
                        (click)="setStatus(item, 'excused')"
                        type="button"
                        class="px-2.5 py-1 rounded text-xs font-medium transition-all"
                        [class.bg-indigo-600]="item.status === 'excused'"
                        [class.text-white]="item.status === 'excused'"
                        [class.text-slate-600]="item.status !== 'excused'"
                        [class.dark:text-slate-300]="item.status !== 'excused'"
                      >
                        Excused
                      </button>
                    </div>
                  </td>
                  <td class="py-3 px-4">
                    <input
                      type="text"
                      [value]="item.remarks"
                      (input)="onRemarksChange(item, $event)"
                      placeholder="e.g. Clinic permit, Traffic"
                      class="w-full px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="py-8 text-center text-slate-400 text-xs">
                    No students enrolled in this class.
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
export class AttendanceComponent {
  private api = inject(ApiService);

  public classes = signal<ClassRoom[]>([]);
  public rollCallList = signal<any[]>([]);
  public isSaving = signal<boolean>(false);

  public selectedClassControl = new FormControl('');
  public selectedDateControl = new FormControl(new Date().toISOString().slice(0, 10));

  constructor() {
    this.init();
  }

  init() {
    this.api.getAcademicsOverview().subscribe((res) => {
      this.classes.set(res.classes);
      if (res.classes.length > 0) {
        this.selectedClassControl.setValue(res.classes[0].id);
        this.loadRollCall();
      }
    });
  }

  onClassChange() {
    this.loadRollCall();
  }

  onDateChange() {
    this.loadRollCall();
  }

  loadRollCall() {
    const classId = this.selectedClassControl.value;
    const date = this.selectedDateControl.value;
    if (!classId || !date) return;

    // Load students in class
    this.api.getStudents({ classId }).subscribe((students) => {
      // Also get existing attendance records for this date
      this.api.getAttendance({ classId, date }).subscribe((records) => {
        const recordMap = new Map(records.map((r) => [r.studentId, r]));

        const list = students.map((s) => {
          const rec = recordMap.get(s.id);
          return {
            studentId: s.id,
            name: `${s.firstName} ${s.lastName}`,
            studentCode: s.studentId,
            photo: s.photo,
            status: rec ? rec.status : 'present',
            remarks: rec ? rec.remarks || '' : '',
          };
        });

        this.rollCallList.set(list);
      });
    });
  }

  setStatus(item: any, status: string) {
    item.status = status;
  }

  onRemarksChange(item: any, event: Event) {
    item.remarks = (event.target as HTMLInputElement).value;
  }

  markAll(status: string) {
    this.rollCallList.update((list) =>
      list.map((item) => ({
        ...item,
        status,
      }))
    );
  }

  countStatus(status: string): number {
    return this.rollCallList().filter((i) => i.status === status).length;
  }

  saveAttendance() {
    const classId = this.selectedClassControl.value;
    const date = this.selectedDateControl.value;
    if (!classId || !date) return;

    this.isSaving.set(true);
    const records = this.rollCallList().map((item) => ({
      studentId: item.studentId,
      status: item.status,
      remarks: item.remarks,
    }));

    this.api.saveAttendanceBatch({ classId, date, records }).subscribe({
      next: () => {
        this.isSaving.set(false);
        alert('Attendance successfully recorded and saved!');
      },
      error: () => {
        this.isSaving.set(false);
        alert('Failed to save attendance.');
      },
    });
  }
}
