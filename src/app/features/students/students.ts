import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { ExportService } from '../../core/services/export.service';
import { Student, ClassRoom, GHANA_REGIONS } from '../../core/models';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-students',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER & CONTROLS -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-800 dark:text-white">Student Directory</h2>
          <p class="text-xs text-slate-500">Comprehensive student bio data, class allocations, and guardian records</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Excel Export -->
          <button
            (click)="exportStudentsExcel()"
            class="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <mat-icon class="text-[16px]">file_download</mat-icon>
            <span>Export Excel</span>
          </button>

          <!-- CSV Import -->
          <label
            class="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
          >
            <mat-icon class="text-[16px]">file_upload</mat-icon>
            <span>Import CSV</span>
            <input type="file" (change)="onFileSelected($event)" accept=".csv, .xlsx, .xls" class="hidden" />
          </label>

          <!-- Add Student Button -->
          <button
            (click)="openAddModal()"
            class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <mat-icon class="text-[16px]">person_add</mat-icon>
            <span>Enroll Student</span>
          </button>
        </div>
      </div>

      <!-- FILTER & SEARCH BAR -->
      <div class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3">
        <!-- Search Input -->
        <div class="relative sm:col-span-2">
          <mat-icon class="absolute left-3 top-2.5 text-[18px] text-slate-400">search</mat-icon>
          <input
            type="text"
            [formControl]="searchControl"
            placeholder="Search by name, student ID, or Ghana Card..."
            class="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <!-- Class Filter -->
        <div>
          <select
            [formControl]="classFilterControl"
            class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Classes</option>
            @for (c of classes(); track c.id) {
              <option [value]="c.id">{{ c.name }}</option>
            }
          </select>
        </div>

        <!-- Gender Filter -->
        <div>
          <select
            [formControl]="genderFilterControl"
            class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Genders</option>
            <option value="male">Male (Boys)</option>
            <option value="female">Female (Girls)</option>
          </select>
        </div>
      </div>

      <!-- STUDENTS DATA TABLE -->
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th class="py-3 px-4">Student</th>
                <th class="py-3 px-4">Student ID / Adm</th>
                <th class="py-3 px-4">Class</th>
                <th class="py-3 px-4">House & Residence</th>
                <th class="py-3 px-4">Guardian / Tel</th>
                <th class="py-3 px-4 text-center">Status</th>
                <th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (student of filteredStudents(); track student.id) {
                <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                  <!-- Photo & Name -->
                  <td class="py-3 px-4">
                    <div class="flex items-center gap-3">
                      <img
                        [src]="student.photo || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100&auto=format&fit=crop&q=80'"
                        alt="Photo"
                        class="w-10 h-10 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                      />
                      <div>
                        <p class="font-bold text-slate-800 dark:text-white">
                          {{ student.firstName }} {{ student.middleName || '' }} {{ student.lastName }}
                        </p>
                        <p class="text-[11px] text-slate-400 capitalize">{{ student.gender }} • DOB: {{ student.dob }}</p>
                      </div>
                    </div>
                  </td>

                  <!-- Student ID & Admission No -->
                  <td class="py-3 px-4">
                    <span class="font-mono font-bold text-indigo-600 dark:text-indigo-400">{{ student.studentId }}</span>
                    <span class="block text-[11px] text-slate-400">Adm: {{ student.admissionNumber }}</span>
                  </td>

                  <!-- Class -->
                  <td class="py-3 px-4">
                    <span class="px-2 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700">
                      {{ student.className || 'Unassigned' }}
                    </span>
                  </td>

                  <!-- House -->
                  <td class="py-3 px-4">
                    <p class="font-medium text-slate-800 dark:text-slate-200">{{ student.houseName || 'Day Scholar' }}</p>
                    <p class="text-[11px] text-slate-400">{{ student.region }} • {{ student.digitalAddress || 'GH-GPS' }}</p>
                  </td>

                  <!-- Guardian -->
                  <td class="py-3 px-4">
                    @if (student.guardians && student.guardians.length > 0) {
                      <p class="font-medium text-slate-800 dark:text-slate-200">{{ student.guardians[0].fullName }}</p>
                      <p class="text-[11px] text-slate-400 font-mono">{{ student.guardians[0].phone }}</p>
                    } @else {
                      <span class="text-slate-400 italic">Not Linked</span>
                    }
                  </td>

                  <!-- Status -->
                  <td class="py-3 px-4 text-center">
                    <span
                      class="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase"
                      [class.bg-emerald-100]="student.status === 'active'"
                      [class.text-emerald-800]="student.status === 'active'"
                      [class.dark:bg-emerald-950]="student.status === 'active'"
                      [class.dark:text-emerald-300]="student.status === 'active'"
                    >
                      {{ student.status }}
                    </span>
                  </td>

                  <!-- Actions -->
                  <td class="py-3 px-4 text-right">
                    <div class="flex items-center justify-end gap-1">
                      <button
                        (click)="viewStudentDetails(student)"
                        title="View Profile"
                        class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <mat-icon class="text-[18px]">visibility</mat-icon>
                      </button>
                      <button
                        (click)="editStudent(student)"
                        title="Edit Student"
                        class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <mat-icon class="text-[18px]">edit</mat-icon>
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="py-8 text-center text-slate-400 text-xs">
                    No student records matching your filters.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- ================= ENROLL / EDIT STUDENT MODAL ================= -->
      @if (isAddModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 class="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <mat-icon class="text-indigo-600">school</mat-icon>
                <span>{{ editingStudentId() ? 'Update Student Information' : 'Enroll New Student (Ghanaian Curriculum)' }}</span>
              </h3>
              <button (click)="isAddModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form [formGroup]="studentForm" (ngSubmit)="saveStudent()" class="mt-5 space-y-4">
              <!-- Names -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">First Name *</label>
                  <input
                    type="text"
                    formControlName="firstName"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Middle Name</label>
                  <input
                    type="text"
                    formControlName="middleName"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Surname / Last Name *</label>
                  <input
                    type="text"
                    formControlName="lastName"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <!-- Gender, DOB, Ghana Card -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Gender *</label>
                  <select
                    formControlName="gender"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    formControlName="dob"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Ghana Card PIN</label>
                  <input
                    type="text"
                    formControlName="ghanaCardNumber"
                    placeholder="GHA-000000000-0"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <!-- Class, House, Region -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Class / Form *</label>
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
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Ghana Region</label>
                  <select
                    formControlName="region"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    @for (reg of ghanaRegions; track reg) {
                      <option [value]="reg">{{ reg }} Region</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">GPS Digital Address</label>
                  <input
                    type="text"
                    formControlName="digitalAddress"
                    placeholder="GA-183-4920"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <!-- Address & Guardian Details -->
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Residential Address</label>
                <input
                  type="text"
                  formControlName="residentialAddress"
                  placeholder="e.g. Achimota Forest Road, Accra"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div class="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="isAddModalOpen.set(false)"
                  class="px-4 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="studentForm.invalid"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium text-xs shadow-xs"
                >
                  {{ editingStudentId() ? 'Save Changes' : 'Enroll Student' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- ================= STUDENT DETAILS SLIDEOVER / MODAL ================= -->
      @if (selectedStudent()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div class="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div class="flex items-center gap-4">
                <img
                  [src]="selectedStudent()?.photo || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=160&auto=format&fit=crop&q=80'"
                  alt="Avatar"
                  class="w-16 h-16 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                />
                <div>
                  <h3 class="text-lg font-bold text-slate-800 dark:text-white">
                    {{ selectedStudent()?.firstName }} {{ selectedStudent()?.middleName || '' }} {{ selectedStudent()?.lastName }}
                  </h3>
                  <p class="text-xs text-indigo-600 dark:text-indigo-400 font-mono font-bold">
                    ID: {{ selectedStudent()?.studentId }} • Class: {{ selectedStudent()?.className }}
                  </p>
                  <p class="text-[11px] text-slate-500 mt-0.5">
                    Ghana Card: {{ selectedStudent()?.ghanaCardNumber || 'N/A' }} • {{ selectedStudent()?.digitalAddress }}
                  </p>
                </div>
              </div>
              <button (click)="selectedStudent.set(null)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <!-- Details Tabs / Grid -->
            <div class="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- Guardian Info Card -->
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                  <mat-icon class="text-[16px] text-emerald-600">supervisor_account</mat-icon>
                  <span>Primary Guardian</span>
                </h4>
                @if (selectedStudent()?.guardians && selectedStudent()!.guardians!.length > 0) {
                  <p class="text-sm font-bold text-slate-900 dark:text-white">{{ selectedStudent()!.guardians![0].fullName }}</p>
                  <p class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Relation: {{ selectedStudent()!.guardians![0].relationship }}</p>
                  <p class="text-xs font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">Tel: {{ selectedStudent()!.guardians![0].phone }}</p>
                  <p class="text-xs text-slate-500 mt-0.5">{{ selectedStudent()!.guardians![0].residentialAddress }}</p>
                } @else {
                  <p class="text-xs text-slate-400 italic">No guardian linked.</p>
                }
              </div>

              <!-- Academic & Residence -->
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                  <mat-icon class="text-[16px] text-emerald-600">home</mat-icon>
                  <span>House & Allocation</span>
                </h4>
                <p class="text-sm font-bold text-slate-900 dark:text-white">{{ selectedStudent()?.houseName || 'Day Scholar' }}</p>
                <p class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Region: {{ selectedStudent()?.region }} Region</p>
                <p class="text-xs text-slate-500 mt-0.5">Enrolled: {{ selectedStudent()?.admissionDate }}</p>
              </div>
            </div>

            <div class="mt-6 flex justify-end">
              <button
                (click)="selectedStudent.set(null)"
                class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class StudentsComponent {
  private api = inject(ApiService);
  private export = inject(ExportService);

  public ghanaRegions = GHANA_REGIONS;
  public students = signal<Student[]>([]);
  public classes = signal<ClassRoom[]>([]);
  public selectedStudent = signal<Student | null>(null);
  public isAddModalOpen = signal<boolean>(false);
  public editingStudentId = signal<string | null>(null);

  public searchControl = new FormControl('');
  public classFilterControl = new FormControl('');
  public genderFilterControl = new FormControl('');

  public studentForm = new FormGroup({
    firstName: new FormControl('', [Validators.required]),
    middleName: new FormControl(''),
    lastName: new FormControl('', [Validators.required]),
    gender: new FormControl('male', [Validators.required]),
    dob: new FormControl('2011-04-12', [Validators.required]),
    ghanaCardNumber: new FormControl(''),
    classId: new FormControl('', [Validators.required]),
    region: new FormControl('Greater Accra'),
    digitalAddress: new FormControl('GA-183-4920'),
    residentialAddress: new FormControl('Achimota, Accra'),
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.api.getStudents().subscribe((res) => this.students.set(res));
    this.api.getAcademicsOverview().subscribe((res) => {
      this.classes.set(res.classes);
      if (res.classes.length > 0 && !this.studentForm.value.classId) {
        this.studentForm.patchValue({ classId: res.classes[0].id });
      }
    });
  }

  filteredStudents(): Student[] {
    const search = (this.searchControl.value || '').toLowerCase();
    const classId = this.classFilterControl.value;
    const gender = this.genderFilterControl.value;

    return this.students().filter((s) => {
      const matchSearch =
        !search ||
        s.firstName.toLowerCase().includes(search) ||
        s.lastName.toLowerCase().includes(search) ||
        s.studentId.toLowerCase().includes(search) ||
        (s.ghanaCardNumber && s.ghanaCardNumber.toLowerCase().includes(search));

      const matchClass = !classId || s.classId === classId;
      const matchGender = !gender || s.gender === gender;

      return matchSearch && matchClass && matchGender;
    });
  }

  openAddModal() {
    this.editingStudentId.set(null);
    this.studentForm.reset({
      gender: 'male',
      dob: '2011-04-12',
      region: 'Greater Accra',
      digitalAddress: 'GA-183-4920',
      residentialAddress: 'Achimota, Accra',
      classId: this.classes()[0]?.id || '',
    });
    this.isAddModalOpen.set(true);
  }

  editStudent(student: Student) {
    this.editingStudentId.set(student.id);
    this.studentForm.patchValue({
      firstName: student.firstName,
      middleName: student.middleName || '',
      lastName: student.lastName,
      gender: student.gender,
      dob: student.dob,
      ghanaCardNumber: student.ghanaCardNumber || '',
      classId: student.classId,
      region: student.region,
      digitalAddress: student.digitalAddress || '',
      residentialAddress: student.residentialAddress,
    });
    this.isAddModalOpen.set(true);
  }

  saveStudent() {
    if (this.studentForm.invalid) return;

    const val = this.studentForm.value as any;
    if (this.editingStudentId()) {
      this.api.updateStudent(this.editingStudentId()!, val).subscribe(() => {
        this.isAddModalOpen.set(false);
        this.loadData();
      });
    } else {
      this.api.createStudent(val).subscribe(() => {
        this.isAddModalOpen.set(false);
        this.loadData();
      });
    }
  }

  viewStudentDetails(student: Student) {
    this.selectedStudent.set(student);
  }

  exportStudentsExcel() {
    const data = this.students().map((s) => ({
      'Student ID': s.studentId,
      'Admission No': s.admissionNumber,
      'First Name': s.firstName,
      'Middle Name': s.middleName || '',
      'Last Name': s.lastName,
      Gender: s.gender,
      'Date of Birth': s.dob,
      Class: s.className,
      House: s.houseName || 'Day Scholar',
      Region: s.region,
      'Digital Address': s.digitalAddress || '',
      'Residential Address': s.residentialAddress,
      'Ghana Card': s.ghanaCardNumber || '',
      Status: s.status,
    }));
    this.export.exportToExcel(data, `Students_Register_${new Date().toISOString().slice(0, 10)}`);
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet);

      if (rows && rows.length > 0) {
        this.api.importStudents(rows, this.classes()[0]?.id).subscribe({
          next: (res) => {
            alert(`Successfully imported ${res.count} students!`);
            this.loadData();
          },
          error: (err) => alert(`Import failed: ${err.error?.error || err.message}`),
        });
      }
    };
    reader.readAsArrayBuffer(file);
  }
}
