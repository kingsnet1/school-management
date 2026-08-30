import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { GHANA_REGIONS } from '../../core/models';

@Component({
  selector: 'app-settings',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-heading font-extrabold text-slate-900 dark:text-white">Institution Profile & Assessment Rules</h2>
          <p class="text-xs text-slate-500">Configure Ghanaian school branding, GhanaPost GPS coordinates, terminal weights, and class ranking rules</p>
        </div>

        <button
          (click)="saveSettings()"
          [disabled]="settingsForm.invalid || isSaving()"
          class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors self-start sm:self-center"
        >
          <mat-icon class="text-[16px]">{{ isSaving() ? 'autorenew' : 'save' }}</mat-icon>
          <span>{{ isSaving() ? 'Saving...' : 'Save Configuration' }}</span>
        </button>
      </div>

      <form [formGroup]="settingsForm" class="space-y-6">
        <!-- 1. School Information Card -->
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 class="font-heading font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <mat-icon class="text-emerald-600">domain</mat-icon>
            <span>General Institutional Bio</span>
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">School Full Name *</label>
              <input
                type="text"
                formControlName="name"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">School Motto / Slogan</label>
              <input
                type="text"
                formControlName="motto"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">GhanaPost GPS Digital Address *</label>
              <input
                type="text"
                formControlName="digitalAddress"
                placeholder="GA-183-4920"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Region *</label>
              <select
                formControlName="region"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              >
                @for (r of regions; track r) {
                  <option [value]="r">{{ r }} Region</option>
                }
              </select>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Postal Address</label>
              <input
                type="text"
                formControlName="address"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Official Telephone</label>
              <input
                type="text"
                formControlName="phone"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Official Email</label>
              <input
                type="email"
                formControlName="email"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Principal / Headmaster Name</label>
              <input
                type="text"
                formControlName="principalName"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <!-- 2. Academic Assessment & Grading Configuration -->
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 class="font-heading font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <mat-icon class="text-emerald-600">assessment</mat-icon>
            <span>Continuous Assessment & Ranking Rules</span>
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Continuous Assessment Weight (%)</label>
              <input
                type="number"
                formControlName="assessmentContinuousWeight"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              <p class="text-[11px] text-slate-400 mt-1">Classwork, tests, group projects (Standard: 30%)</p>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Terminal Exam Weight (%)</label>
              <input
                type="number"
                formControlName="assessmentExamWeight"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              <p class="text-[11px] text-slate-400 mt-1">End of Term Examination (Standard: 70%)</p>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Class Ranking Metric</label>
              <select
                formControlName="rankingMetric"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="total">Overall Total Marks</option>
                <option value="average">Percentage Average Score</option>
                <option value="gpa">Cumulative Grade Point (GPA)</option>
              </select>
              <p class="text-[11px] text-slate-400 mt-1">Determines 1st, 2nd, 3rd positions</p>
            </div>
          </div>
        </div>
      </form>
    </div>
  `,
})
export class SettingsComponent {
  private api = inject(ApiService);

  public regions = GHANA_REGIONS;
  public isSaving = signal<boolean>(false);

  public settingsForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    motto: new FormControl(''),
    digitalAddress: new FormControl('', [Validators.required]),
    region: new FormControl('Greater Accra'),
    address: new FormControl(''),
    phone: new FormControl(''),
    email: new FormControl(''),
    principalName: new FormControl(''),
    assessmentContinuousWeight: new FormControl(30, [Validators.required]),
    assessmentExamWeight: new FormControl(70, [Validators.required]),
    rankingMetric: new FormControl('average'),
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    const s = this.api.currentSchool();
    if (s) {
      this.settingsForm.patchValue({
        name: s.name,
        motto: s.motto,
        digitalAddress: s.digitalAddress,
        region: s.region,
        address: s.address,
        phone: s.phone,
        email: s.email,
        principalName: s.principalName,
        assessmentContinuousWeight: s.assessmentContinuousWeight || 30,
        assessmentExamWeight: s.assessmentExamWeight || 70,
        rankingMetric: s.rankingMetric || 'average',
      });
    }
  }

  saveSettings() {
    const school = this.api.currentSchool();
    if (!school || this.settingsForm.invalid) return;

    this.isSaving.set(true);
    this.api.updateSchool(school.id, this.settingsForm.value as any).subscribe({
      next: (updated) => {
        this.isSaving.set(false);
        this.api.currentSchool.set(updated);
        alert('School settings and assessment parameters updated successfully!');
      },
      error: () => {
        this.isSaving.set(false);
        alert('Failed to save settings.');
      },
    });
  }
}
