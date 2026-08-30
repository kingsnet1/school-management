import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { Announcement } from '../../core/models';

@Component({
  selector: 'app-announcements',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-heading font-extrabold text-slate-900 dark:text-white">School Noticeboard & Broadcasts</h2>
          <p class="text-xs text-slate-500">Official circulars, PTA meeting notices, academic calendars, and emergency announcements</p>
        </div>

        @if (canPostNotice()) {
          <button
            (click)="isAddModalOpen.set(true)"
            class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors self-start sm:self-center"
          >
            <mat-icon class="text-[16px]">campaign</mat-icon>
            <span>Post Circular</span>
          </button>
        }
      </div>

      <!-- ANNOUNCEMENTS LIST -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        @for (anc of announcements(); track anc.id) {
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between hover:border-emerald-500/60 transition-all">
            <div>
              <div class="flex items-center justify-between">
                <span
                  class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                  [class.bg-red-100]="anc.priority === 'urgent'"
                  [class.text-red-800]="anc.priority === 'urgent'"
                  [class.dark:bg-red-950]="anc.priority === 'urgent'"
                  [class.dark:text-red-300]="anc.priority === 'urgent'"
                  [class.bg-amber-100]="anc.priority === 'high'"
                  [class.text-amber-800]="anc.priority === 'high'"
                  [class.bg-emerald-100]="anc.priority === 'normal'"
                  [class.text-emerald-800]="anc.priority === 'normal'"
                >
                  {{ anc.priority }} Priority
                </span>
                <span class="text-xs text-slate-400">{{ anc.publishDate }}</span>
              </div>

              <h3 class="font-heading font-bold text-base text-slate-900 dark:text-white mt-3">{{ anc.title }}</h3>
              <p class="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed whitespace-pre-line">{{ anc.content }}</p>
            </div>

            <div class="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <span class="capitalize">Audience: {{ anc.audience }}</span>
              <span class="font-semibold text-slate-700 dark:text-slate-300">By {{ anc.authorName }}</span>
            </div>
          </div>
        }
      </div>

      <!-- ================= POST CIRCULAR MODAL ================= -->
      @if (isAddModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full p-6">
            <div class="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 class="text-base font-heading font-bold text-slate-900 dark:text-white">Post School Notice</h3>
              <button (click)="isAddModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form [formGroup]="ancForm" (ngSubmit)="saveAnnouncement()" class="mt-4 space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Notice Title *</label>
                <input
                  type="text"
                  formControlName="title"
                  placeholder="e.g. Mid-Term Break & PTA Open Day"
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Audience *</label>
                  <select
                    formControlName="audience"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="all">Entire School</option>
                    <option value="teachers">Staff & Teachers</option>
                    <option value="parents">Parents Only</option>
                    <option value="students">Students Only</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority *</label>
                  <select
                    formControlName="priority"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High Priority</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Notice Content *</label>
                <textarea
                  rows="4"
                  formControlName="content"
                  placeholder="Write message body here..."
                  class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                ></textarea>
              </div>

              <div class="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="isAddModalOpen.set(false)"
                  class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="ancForm.invalid"
                  class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs shadow-md"
                >
                  Publish Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class AnnouncementsComponent {
  private api = inject(ApiService);

  public announcements = signal<Announcement[]>([]);
  public isAddModalOpen = signal<boolean>(false);

  public ancForm = new FormGroup({
    title: new FormControl('', [Validators.required]),
    audience: new FormControl('all', [Validators.required]),
    priority: new FormControl('normal', [Validators.required]),
    content: new FormControl('', [Validators.required]),
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.api.getAnnouncements().subscribe((res) => this.announcements.set(res));
  }

  saveAnnouncement() {
    if (this.ancForm.invalid) return;

    this.api.createAnnouncement(this.ancForm.value as any).subscribe(() => {
      this.isAddModalOpen.set(false);
      this.loadData();
    });
  }

  canPostNotice(): boolean {
    const role = this.api.currentUser()?.role;
    return role === 'super_admin' || role === 'school_admin' || role === 'headteacher';
  }
}
