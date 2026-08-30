import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { ClassRoom, Subject, GradeScaleItem } from '../../core/models';

@Component({
  selector: 'app-academics',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-heading font-extrabold text-slate-900 dark:text-white">Academic Curriculum & Classes</h2>
          <p class="text-xs text-slate-500">Configure classes, Ghanaian core & elective subjects, houses, and WASSCE/BECE grading scales</p>
        </div>

        <div class="flex items-center gap-2">
          <button
            (click)="activeTab.set('classes')"
            class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
            [class.bg-emerald-600]="activeTab() === 'classes'"
            [class.text-white]="activeTab() === 'classes'"
            [class.bg-white]="activeTab() !== 'classes'"
            [class.dark:bg-slate-900]="activeTab() !== 'classes'"
            [class.text-slate-700]="activeTab() !== 'classes'"
            [class.dark:text-slate-300]="activeTab() !== 'classes'"
          >
            Classes & Streams
          </button>

          <button
            (click)="activeTab.set('subjects')"
            class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
            [class.bg-emerald-600]="activeTab() === 'subjects'"
            [class.text-white]="activeTab() === 'subjects'"
            [class.bg-white]="activeTab() !== 'subjects'"
            [class.dark:bg-slate-900]="activeTab() !== 'subjects'"
            [class.text-slate-700]="activeTab() !== 'subjects'"
            [class.dark:text-slate-300]="activeTab() !== 'subjects'"
          >
            Subjects
          </button>

          <button
            (click)="activeTab.set('grading')"
            class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
            [class.bg-emerald-600]="activeTab() === 'grading'"
            [class.text-white]="activeTab() === 'grading'"
            [class.bg-white]="activeTab() !== 'grading'"
            [class.dark:bg-slate-900]="activeTab() !== 'grading'"
            [class.text-slate-700]="activeTab() !== 'grading'"
            [class.dark:text-slate-300]="activeTab() !== 'grading'"
          >
            National Grading Scale
          </button>
        </div>
      </div>

      <!-- ================= TAB 1: CLASSES & STREAMS ================= -->
      @if (activeTab() === 'classes') {
        <div class="space-y-4">
          <div class="flex justify-between items-center">
            <h3 class="font-heading font-bold text-sm text-slate-900 dark:text-white">Active School Classes</h3>
            <button
              (click)="isAddClassModalOpen.set(true)"
              class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <mat-icon class="text-[16px]">add</mat-icon>
              <span>Add Class</span>
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (c of classes(); track c.id) {
              <div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                <div>
                  <div class="flex items-center justify-between">
                    <h4 class="font-heading font-bold text-base text-slate-900 dark:text-white">{{ c.name }}</h4>
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                      {{ c.category }}
                    </span>
                  </div>
                  <p class="text-xs text-slate-500 mt-1">Level: {{ c.level }} • Stream: {{ c.stream || 'Main' }}</p>
                  @if (c.programme) {
                    <p class="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">Programme: {{ c.programme }}</p>
                  }
                </div>

                <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span class="flex items-center gap-1">
                    <mat-icon class="text-[16px] text-slate-400">groups</mat-icon>
                    <span>Cap: {{ c.capacity }} students</span>
                  </span>
                  <span>Room: {{ c.roomNumber || 'Room A' }}</span>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- ================= TAB 2: SUBJECTS ================= -->
      @if (activeTab() === 'subjects') {
        <div class="space-y-4">
          <div class="flex justify-between items-center">
            <h3 class="font-heading font-bold text-sm text-slate-900 dark:text-white">Curriculum Subjects</h3>
            <button
              (click)="isAddSubjectModalOpen.set(true)"
              class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <mat-icon class="text-[16px]">add</mat-icon>
              <span>Add Subject</span>
            </button>
          </div>

          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                  <th class="py-3 px-4">Subject Name</th>
                  <th class="py-3 px-4">Code</th>
                  <th class="py-3 px-4">Category</th>
                  <th class="py-3 px-4">Department</th>
                  <th class="py-3 px-4 text-center">Type</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (sub of subjects(); track sub.id) {
                  <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td class="py-3 px-4 font-bold text-slate-900 dark:text-white">{{ sub.name }}</td>
                    <td class="py-3 px-4 font-mono font-semibold text-emerald-600 dark:text-emerald-400">{{ sub.code }}</td>
                    <td class="py-3 px-4 capitalize">
                      <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" [class.bg-emerald-100]="sub.category === 'core'" [class.text-emerald-800]="sub.category === 'core'" [class.dark:bg-emerald-950]="sub.category === 'core'" [class.dark:text-emerald-300]="sub.category === 'core'" [class.bg-slate-100]="sub.category === 'elective'" [class.text-slate-700]="sub.category === 'elective'">
                        {{ sub.category }}
                      </span>
                    </td>
                    <td class="py-3 px-4 text-slate-600 dark:text-slate-300">{{ sub.department }}</td>
                    <td class="py-3 px-4 text-center text-slate-500">
                      {{ sub.isPractical ? 'Theory & Practical' : 'Theory' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ================= TAB 3: NATIONAL GRADING SCALE ================= -->
      @if (activeTab() === 'grading') {
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-heading font-bold text-sm text-slate-900 dark:text-white">Ghana Education Service / WAEC Grading Benchmark</h3>
              <p class="text-xs text-slate-500">Official standard numerical boundaries, grade points, and academic terminal remarks</p>
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                  <th class="py-3 px-4">Grade</th>
                  <th class="py-3 px-4 text-center">Score Range (%)</th>
                  <th class="py-3 px-4 text-center">Grade Point</th>
                  <th class="py-3 px-4">Interpretation</th>
                  <th class="py-3 px-4">Default Remark</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (g of gradeScales(); track g.id) {
                  <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td class="py-3 px-4 font-mono font-extrabold text-sm text-emerald-600 dark:text-emerald-400">{{ g.grade }}</td>
                    <td class="py-3 px-4 text-center font-bold text-slate-900 dark:text-white">{{ g.minScore }}% – {{ g.maxScore }}%</td>
                    <td class="py-3 px-4 text-center font-mono font-bold text-slate-800 dark:text-slate-200">{{ g.gradePoint }}</td>
                    <td class="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">{{ g.interpretation }}</td>
                    <td class="py-3 px-4 text-slate-600 dark:text-slate-400 italic">"{{ g.remark }}"</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ================= ADD CLASS MODAL ================= -->
      @if (isAddClassModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full p-6">
            <div class="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 class="text-base font-heading font-bold text-slate-900 dark:text-white">Add New Class Room</h3>
              <button (click)="isAddClassModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form [formGroup]="classForm" (ngSubmit)="saveClass()" class="mt-4 space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Class Name *</label>
                <input
                  type="text"
                  formControlName="name"
                  placeholder="e.g. JHS 3 Omega"
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category *</label>
                  <select
                    formControlName="category"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="primary">Primary School</option>
                    <option value="jhs">Junior High (JHS)</option>
                    <option value="shs">Senior High (SHS)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Level *</label>
                  <input
                    type="text"
                    formControlName="level"
                    placeholder="e.g. JHS 3"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Programme (Optional)</label>
                <input
                  type="text"
                  formControlName="programme"
                  placeholder="e.g. General Arts, Science, Business"
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div class="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="isAddClassModalOpen.set(false)"
                  class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="classForm.invalid"
                  class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs shadow-md"
                >
                  Save Class
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- ================= ADD SUBJECT MODAL ================= -->
      @if (isAddSubjectModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full p-6">
            <div class="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 class="text-base font-heading font-bold text-slate-900 dark:text-white">Add Curriculum Subject</h3>
              <button (click)="isAddSubjectModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form [formGroup]="subjectForm" (ngSubmit)="saveSubject()" class="mt-4 space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject Name *</label>
                <input
                  type="text"
                  formControlName="name"
                  placeholder="e.g. Ghanaian Language (Asante Twi)"
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject Code *</label>
                  <input
                    type="text"
                    formControlName="code"
                    placeholder="e.g. GHA-TWI"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category *</label>
                  <select
                    formControlName="category"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="core">Core Subject</option>
                    <option value="elective">Elective Subject</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Department</label>
                <input
                  type="text"
                  formControlName="department"
                  placeholder="e.g. Languages / Science / Humanities"
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div class="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="isAddSubjectModalOpen.set(false)"
                  class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="subjectForm.invalid"
                  class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs shadow-md"
                >
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class AcademicsComponent {
  private api = inject(ApiService);

  public activeTab = signal<'classes' | 'subjects' | 'grading'>('classes');
  public classes = signal<ClassRoom[]>([]);
  public subjects = signal<Subject[]>([]);
  public gradeScales = signal<GradeScaleItem[]>([]);

  public isAddClassModalOpen = signal<boolean>(false);
  public isAddSubjectModalOpen = signal<boolean>(false);

  public classForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    category: new FormControl('jhs', [Validators.required]),
    level: new FormControl('JHS 3', [Validators.required]),
    programme: new FormControl(''),
  });

  public subjectForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    code: new FormControl('', [Validators.required]),
    category: new FormControl('core', [Validators.required]),
    department: new FormControl('Languages'),
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.api.getAcademicsOverview().subscribe((res) => {
      this.classes.set(res.classes);
      this.subjects.set(res.subjects);
      this.gradeScales.set(res.gradeScales);
    });
  }

  saveClass() {
    if (this.classForm.invalid) return;
    this.api.createClass(this.classForm.value as any).subscribe(() => {
      this.isAddClassModalOpen.set(false);
      this.loadData();
    });
  }

  saveSubject() {
    if (this.subjectForm.invalid) return;
    this.api.createSubject(this.subjectForm.value as any).subscribe(() => {
      this.isAddSubjectModalOpen.set(false);
      this.loadData();
    });
  }
}
