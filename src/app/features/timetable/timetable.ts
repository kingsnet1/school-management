import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { TimetableSlot, ClassRoom, Subject, Staff } from '../../core/models';

@Component({
  selector: 'app-timetable',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-heading font-extrabold text-slate-900 dark:text-white">Master Weekly Timetable</h2>
          <p class="text-xs text-slate-500">Period schedules, subject slots, assigned educators, and classroom allocation</p>
        </div>

        @if (canManageTimetable()) {
          <button
            (click)="isAddSlotModalOpen.set(true)"
            class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors self-start sm:self-center"
          >
            <mat-icon class="text-[16px]">add</mat-icon>
            <span>Schedule Slot</span>
          </button>
        }
      </div>

      <!-- CLASS SELECTOR -->
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
        <label class="text-xs font-semibold text-slate-700 dark:text-slate-300">View Schedule for:</label>
        <select
          [formControl]="classControl"
          (change)="loadTimetable()"
          class="w-64 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
        >
          @for (c of classes(); track c.id) {
            <option [value]="c.id">{{ c.name }}</option>
          }
        </select>
      </div>

      <!-- TIMETABLE WEEKLY GRID -->
      <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
        @for (day of daysOfWeek; track day) {
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col">
            <div class="pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 class="font-heading font-bold text-sm text-slate-900 dark:text-white">{{ day }}</h3>
              <span class="text-[10px] font-bold text-slate-400 font-mono">{{ getSlotsForDay(day).length }} Periods</span>
            </div>

            <div class="mt-3 space-y-3 flex-1">
              @for (slot of getSlotsForDay(day); track slot.id) {
                <div class="p-3 rounded-xl border border-emerald-200/60 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 relative group">
                  <div class="flex items-center justify-between text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    <span>{{ slot.startTime }} - {{ slot.endTime }}</span>
                    <span>{{ slot.room }}</span>
                  </div>
                  <h4 class="font-bold text-xs text-slate-900 dark:text-white mt-1">{{ slot.subjectName }}</h4>
                  <p class="text-[11px] text-slate-500 mt-0.5">{{ slot.teacherName }}</p>

                  @if (canManageTimetable()) {
                    <button
                      (click)="deleteSlot(slot.id)"
                      class="absolute top-2 right-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity p-0.5"
                      title="Remove Slot"
                    >
                      <mat-icon class="text-[14px]">delete</mat-icon>
                    </button>
                  }
                </div>
              } @empty {
                <div class="h-24 flex items-center justify-center text-center text-slate-400 text-xs italic">
                  No periods scheduled
                </div>
              }
            </div>
          </div>
        }
      </div>

      <!-- ================= ADD SLOT MODAL ================= -->
      @if (isAddSlotModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full p-6">
            <div class="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 class="text-base font-heading font-bold text-slate-900 dark:text-white">Add Period to Schedule</h3>
              <button (click)="isAddSlotModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form [formGroup]="slotForm" (ngSubmit)="saveSlot()" class="mt-4 space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Day of Week *</label>
                <select
                  formControlName="dayOfWeek"
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                >
                  @for (d of daysOfWeek; track d) {
                    <option [value]="d">{{ d }}</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject *</label>
                <select
                  formControlName="subjectId"
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                >
                  @for (s of subjects(); track s.id) {
                    <option [value]="s.id">{{ s.name }} ({{ s.code }})</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Teacher *</label>
                <select
                  formControlName="teacherId"
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                >
                  @for (t of teachers(); track t.id) {
                    <option [value]="t.id">{{ t.fullName }}</option>
                  }
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Time *</label>
                  <input
                    type="time"
                    formControlName="startTime"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">End Time *</label>
                  <input
                    type="time"
                    formControlName="endTime"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Room / Lab</label>
                <input
                  type="text"
                  formControlName="room"
                  placeholder="e.g. Science Lab 1"
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div class="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="isAddSlotModalOpen.set(false)"
                  class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="slotForm.invalid"
                  class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs shadow-md"
                >
                  Save Schedule Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class TimetableComponent {
  private api = inject(ApiService);

  public daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  public slots = signal<TimetableSlot[]>([]);
  public classes = signal<ClassRoom[]>([]);
  public subjects = signal<Subject[]>([]);
  public teachers = signal<Staff[]>([]);

  public isAddSlotModalOpen = signal<boolean>(false);
  public classControl = new FormControl('');

  public slotForm = new FormGroup({
    dayOfWeek: new FormControl('Monday', [Validators.required]),
    subjectId: new FormControl('', [Validators.required]),
    teacherId: new FormControl('', [Validators.required]),
    startTime: new FormControl('08:00', [Validators.required]),
    endTime: new FormControl('09:00', [Validators.required]),
    room: new FormControl('Room 1A'),
  });

  constructor() {
    this.init();
  }

  init() {
    this.api.getAcademicsOverview().subscribe((res) => {
      this.classes.set(res.classes);
      this.subjects.set(res.subjects);
      if (res.classes.length > 0) {
        this.classControl.setValue(res.classes[0].id);
        this.loadTimetable();
      }
      if (res.subjects.length > 0) {
        this.slotForm.patchValue({ subjectId: res.subjects[0].id });
      }
    });

    this.api.getStaff({ roleType: 'teaching' }).subscribe((res) => {
      this.teachers.set(res);
      if (res.length > 0) {
        this.slotForm.patchValue({ teacherId: res[0].id });
      }
    });
  }

  loadTimetable() {
    const classId = this.classControl.value;
    if (!classId) return;

    this.api.getTimetable({ classId }).subscribe((data) => {
      this.slots.set(data);
    });
  }

  getSlotsForDay(day: string): TimetableSlot[] {
    return this.slots().filter((s) => s.dayOfWeek === day);
  }

  saveSlot() {
    if (this.slotForm.invalid) return;

    const classId = this.classControl.value;
    if (!classId) return;

    const val = {
      ...this.slotForm.value,
      classId,
    };

    this.api.createTimetableSlot(val as any).subscribe(() => {
      this.isAddSlotModalOpen.set(false);
      this.loadTimetable();
    });
  }

  deleteSlot(id: string) {
    if (confirm('Delete this period from the timetable?')) {
      this.api.deleteTimetableSlot(id).subscribe(() => {
        this.loadTimetable();
      });
    }
  }

  canManageTimetable(): boolean {
    const role = this.api.currentUser()?.role;
    return role === 'super_admin' || role === 'school_admin' || role === 'headteacher';
  }
}
