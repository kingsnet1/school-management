import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { AuditLog } from '../../core/models';

@Component({
  selector: 'app-audit',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-heading font-extrabold text-slate-900 dark:text-white">Security & Audit Logs</h2>
          <p class="text-xs text-slate-500">Immutable trace log of all academic score modifications, fee payments, and auth events</p>
        </div>
      </div>

      <!-- FILTER BAR -->
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row gap-3">
        <div class="relative flex-1">
          <mat-icon class="absolute left-3 top-2.5 text-[18px] text-slate-400">search</mat-icon>
          <input
            type="text"
            [formControl]="searchControl"
            placeholder="Search audit trail by user, action, or target entity..."
            class="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <!-- LOGS TABLE -->
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th class="py-3 px-4">Timestamp</th>
                <th class="py-3 px-4">User</th>
                <th class="py-3 px-4">Role</th>
                <th class="py-3 px-4">Action</th>
                <th class="py-3 px-4">Target Entity</th>
                <th class="py-3 px-4">Activity Details</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (log of filteredLogs(); track log.id) {
                <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td class="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">{{ log.timestamp }}</td>
                  <td class="py-3 px-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">{{ log.userName }}</td>
                  <td class="py-3 px-4">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {{ log.userRole }}
                    </span>
                  </td>
                  <td class="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">{{ log.action }}</td>
                  <td class="py-3 px-4 text-slate-600 dark:text-slate-300">{{ log.entity }}</td>
                  <td class="py-3 px-4 text-slate-600 dark:text-slate-400">{{ log.details }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class AuditComponent {
  private api = inject(ApiService);

  public logs = signal<AuditLog[]>([]);
  public searchControl = new FormControl('');

  constructor() {
    this.api.getAuditLogs().subscribe((res) => this.logs.set(res));
  }

  filteredLogs(): AuditLog[] {
    const q = (this.searchControl.value || '').toLowerCase();
    if (!q) return this.logs();

    return this.logs().filter(
      (l) =>
        l.userName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.entity.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
    );
  }
}
