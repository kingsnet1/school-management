import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { Staff, ClassRoom, Subject } from '../../core/models';

@Component({
  selector: 'app-staff',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-800 dark:text-white">Staff & Teacher Directory</h2>
          <p class="text-xs text-slate-500">Manage academic faculty, class teachers, subject specialists, and admin staff</p>
        </div>

        <button
          (click)="openAddModal()"
          class="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors self-start sm:self-center"
        >
          <mat-icon class="text-[16px]">person_add</mat-icon>
          <span>Add Staff Member</span>
        </button>
      </div>

      <!-- FILTER BAR -->
      <div class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <!-- Search -->
        <div class="relative sm:col-span-2">
          <mat-icon class="absolute left-3 top-2.5 text-[18px] text-slate-400">search</mat-icon>
          <input
            type="text"
            [formControl]="searchControl"
            placeholder="Search by staff name, employee ID, or department..."
            class="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <!-- Role Filter -->
        <div>
          <select
            [formControl]="roleFilterControl"
            class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Staff Roles</option>
            <option value="teaching">Teaching Staff</option>
            <option value="non_teaching">Non-Teaching Staff</option>
          </select>
        </div>
      </div>

      <!-- STAFF CARDS / TABLE -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        @for (member of filteredStaff(); track member.id) {
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col justify-between hover:border-indigo-300 dark:hover:border-indigo-700/60 transition-all">
            <div>
              <div class="flex items-start gap-3.5">
                <img
                  [src]="member.photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'"
                  alt="Staff"
                  class="w-12 h-12 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                />
                <div class="flex-1 min-w-0">
                  <h3 class="font-bold text-sm text-slate-800 dark:text-white truncate">{{ member.fullName }}</h3>
                  <p class="text-xs text-indigo-600 dark:text-indigo-400 font-semibold truncate">{{ member.position }}</p>
                  <p class="text-[11px] text-slate-500 font-mono">{{ member.staffId }} • {{ member.department }}</p>
                </div>
              </div>

              <!-- Contact & Qualification -->
              <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                <div class="flex items-center gap-2">
                  <mat-icon class="text-[15px] text-slate-400">phone</mat-icon>
                  <span>{{ member.phone }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <mat-icon class="text-[15px] text-slate-400">email</mat-icon>
                  <span class="truncate">{{ member.email }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <mat-icon class="text-[15px] text-slate-400">school</mat-icon>
                  <span class="truncate">{{ member.qualification }}</span>
                </div>
              </div>

              <!-- Assigned Teaching Load -->
              @if (member.assignments && member.assignments.length > 0) {
                <div class="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Subject Assignments</p>
                  <div class="flex flex-wrap gap-1.5">
                    @for (assignLoad of member.assignments; track assignLoad.id) {
                      <span class="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-[10px] font-medium border border-indigo-100 dark:border-indigo-800">
                        {{ assignLoad.className }} — {{ assignLoad.subjectName }}
                      </span>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Action footer -->
            <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span class="px-2.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800">
                {{ member.status }}
              </span>
              <button
                (click)="openAssignSubjectModal(member)"
                class="px-2.5 py-1 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors flex items-center gap-1"
              >
                <mat-icon class="text-[14px]">assignment_ind</mat-icon>
                <span>Assign Class</span>
              </button>
            </div>
          </div>
        }
      </div>

      <!-- ================= ADD STAFF MODAL ================= -->
      @if (isAddModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 class="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <mat-icon class="text-indigo-600">badge</mat-icon>
                <span>Add Staff Member</span>
              </h3>
              <button (click)="isAddModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form [formGroup]="staffForm" (ngSubmit)="saveStaff()" class="mt-4 space-y-3.5">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name (with title) *</label>
                <input
                  type="text"
                  formControlName="fullName"
                  placeholder="e.g. Mr. Emmanuel Mensah"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Position / Title *</label>
                  <input
                    type="text"
                    formControlName="position"
                    placeholder="e.g. Mathematics Specialist / Class Teacher"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Role Type *</label>
                  <select
                    formControlName="roleType"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="teaching">Teaching Staff</option>
                    <option value="non_teaching">Non-Teaching Staff</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Department</label>
                  <input
                    type="text"
                    formControlName="department"
                    placeholder="e.g. Science & Mathematics"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Academic Qualification</label>
                  <input
                    type="text"
                    formControlName="qualification"
                    placeholder="e.g. B.Ed Mathematics (UCC)"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    formControlName="phone"
                    placeholder="0244123456"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address *</label>
                  <input
                    type="email"
                    formControlName="email"
                    placeholder="staff@school.edu.gh"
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
                  [disabled]="staffForm.invalid"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium text-xs shadow-xs"
                >
                  Save Staff Member
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- ================= ASSIGN SUBJECT & CLASS MODAL ================= -->
      @if (selectedStaffForAssign()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <div class="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 class="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <mat-icon class="text-indigo-600">assignment_ind</mat-icon>
                <span>Assign Class & Subject</span>
              </h3>
              <button (click)="selectedStaffForAssign.set(null)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="mt-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <p class="text-xs font-bold text-slate-800 dark:text-white">{{ selectedStaffForAssign()?.fullName }}</p>
              <p class="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">{{ selectedStaffForAssign()?.position }}</p>
            </div>

            <form [formGroup]="assignForm" (ngSubmit)="saveAssignment()" class="mt-4 space-y-3.5">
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

              <div class="pt-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="selectedStaffForAssign.set(null)"
                  class="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="assignForm.invalid"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium text-xs shadow-xs"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class StaffComponent {
  private api = inject(ApiService);

  public staffList = signal<Staff[]>([]);
  public classes = signal<ClassRoom[]>([]);
  public subjects = signal<Subject[]>([]);
  public isAddModalOpen = signal<boolean>(false);
  public selectedStaffForAssign = signal<Staff | null>(null);

  public searchControl = new FormControl('');
  public roleFilterControl = new FormControl('');

  public staffForm = new FormGroup({
    fullName: new FormControl('', [Validators.required]),
    position: new FormControl('', [Validators.required]),
    roleType: new FormControl('teaching', [Validators.required]),
    department: new FormControl('Mathematics & ICT'),
    qualification: new FormControl('B.Ed (University of Cape Coast)'),
    phone: new FormControl('0244001122', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email]),
  });

  public assignForm = new FormGroup({
    classId: new FormControl('', [Validators.required]),
    subjectId: new FormControl('', [Validators.required]),
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.api.getStaff().subscribe((res) => this.staffList.set(res));
    this.api.getAcademicsOverview().subscribe((res) => {
      this.classes.set(res.classes);
      this.subjects.set(res.subjects);
      if (res.classes.length > 0 && !this.assignForm.value.classId) {
        this.assignForm.patchValue({ classId: res.classes[0].id });
      }
      if (res.subjects.length > 0 && !this.assignForm.value.subjectId) {
        this.assignForm.patchValue({ subjectId: res.subjects[0].id });
      }
    });
  }

  filteredStaff(): Staff[] {
    const search = (this.searchControl.value || '').toLowerCase();
    const role = this.roleFilterControl.value;

    return this.staffList().filter((s) => {
      const matchSearch =
        !search ||
        s.fullName.toLowerCase().includes(search) ||
        s.staffId.toLowerCase().includes(search) ||
        s.department.toLowerCase().includes(search);

      const matchRole = !role || s.roleType === role;
      return matchSearch && matchRole;
    });
  }

  openAddModal() {
    this.staffForm.reset({
      roleType: 'teaching',
      department: 'Science & Mathematics',
      qualification: 'B.Ed (UCC / UEW)',
    });
    this.isAddModalOpen.set(true);
  }

  saveStaff() {
    if (this.staffForm.invalid) return;

    this.api.createStaff(this.staffForm.value as any).subscribe(() => {
      this.isAddModalOpen.set(false);
      this.loadData();
    });
  }

  openAssignSubjectModal(staff: Staff) {
    this.selectedStaffForAssign.set(staff);
  }

  saveAssignment() {
    if (this.assignForm.invalid || !this.selectedStaffForAssign()) return;

    this.api
      .assignTeacher({
        teacherId: this.selectedStaffForAssign()!.id,
        classId: this.assignForm.value.classId!,
        subjectId: this.assignForm.value.subjectId!,
      })
      .subscribe(() => {
        this.selectedStaffForAssign.set(null);
        this.loadData();
      });
  }
}
