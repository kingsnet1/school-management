import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- EXECUTIVE OVERVIEW BANNER -->
      <div class="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="text-xs font-bold text-slate-400 uppercase tracking-widest">Executive Overview</span>
            <span class="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold rounded uppercase tracking-widest">
              {{ formatRole(api.currentUser()?.role || '') }}
            </span>
          </div>
          <h2 class="text-2xl font-bold text-slate-800 dark:text-white">
            Akwaaba, {{ api.currentUser()?.name }}
          </h2>
          <p class="text-xs text-slate-500 mt-1 max-w-2xl">
            @if (api.currentUser()?.role === 'super_admin') {
              National portal overview: Multi-tenant administrative governance across Ghanaian basic and senior high institutions.
            } @else if (api.currentUser()?.role === 'teacher') {
              Instructor workspace: Assigned class records, continuous assessment grading, and attendance monitoring.
            } @else if (api.currentUser()?.role === 'accountant') {
              Financial operations: Student fee billing, Mobile Money reconciliations, and terminal fee collection.
            } @else if (api.currentUser()?.role === 'parent') {
              Parental portal: Monitor your ward's continuous assessment, terminal report cards, and fee status.
            } @else {
              Academic Year 2025/2026 • Second Term in active session. Institutional metrics synchronized.
            }
          </p>
        </div>

        <!-- Quick Action Buttons (Matching Theme) -->
        <div class="flex items-center gap-2.5 self-start sm:self-center">
          @if (canAccess(['school_admin', 'headteacher'])) {
            <a
              routerLink="/students"
              class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <mat-icon class="text-[16px]">person_add</mat-icon>
              <span>Add Student</span>
            </a>
            <a
              routerLink="/results"
              class="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors"
            >
              <mat-icon class="text-[16px]">publish</mat-icon>
              <span>Publish Marks</span>
            </a>
          } @else if (api.currentUser()?.role === 'teacher') {
            <a
              routerLink="/attendance"
              class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <mat-icon class="text-[16px]">fact_check</mat-icon>
              <span>Take Attendance</span>
            </a>
            <a
              routerLink="/results"
              class="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors"
            >
              <mat-icon class="text-[16px]">edit_note</mat-icon>
              <span>Enter Marks</span>
            </a>
          } @else if (api.currentUser()?.role === 'accountant') {
            <a
              routerLink="/fees"
              class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <mat-icon class="text-[16px]">add_card</mat-icon>
              <span>Record MoMo Payment</span>
            </a>
          } @else if (api.currentUser()?.role === 'parent' || api.currentUser()?.role === 'student') {
            <a
              routerLink="/report-cards"
              class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <mat-icon class="text-[16px]">description</mat-icon>
              <span>View Report Card</span>
            </a>
          }
        </div>
      </div>

      <!-- ================= SUPER ADMIN METRICS ================= -->
      @if (api.currentUser()?.role === 'super_admin') {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div class="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Institutions</div>
            <div class="text-2xl font-bold text-slate-800 dark:text-white">{{ stats()?.totalSchools || 2 }}</div>
            <div class="mt-2 flex items-center text-xs font-medium text-emerald-600">
              <span class="mr-1">▲</span> 100% Operational
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Enrolled Students</div>
            <div class="text-2xl font-bold text-slate-800 dark:text-white">{{ stats()?.totalStudents || 6 }}</div>
            <div class="mt-2 flex items-center text-xs font-medium text-slate-500">
              Across 16 Ghana Regions
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Certified Educators</div>
            <div class="text-2xl font-bold text-slate-800 dark:text-white">{{ stats()?.totalStaff || 5 }}</div>
            <div class="mt-2 flex items-center text-xs font-medium text-indigo-600 dark:text-indigo-400">
              GES Registered Staff
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Fee Turnover</div>
            <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              GH₵ {{ (stats()?.totalFeesCollected || 3320).toLocaleString() }}
            </div>
            <div class="mt-2 flex items-center text-xs font-medium text-slate-400">
              MoMo & Bank Collections
            </div>
          </div>
        </div>

        <!-- Schools Tenant Directory -->
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
          <div class="flex items-center justify-between mb-5">
            <div>
              <h3 class="font-bold text-base text-slate-800 dark:text-white">Registered Institutions</h3>
              <p class="text-xs text-slate-500">Multi-tenant isolated Ghanaian educational bodies</p>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @for (sch of stats()?.schools || []; track sch.id) {
              <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-start gap-4 hover:border-indigo-500/60 transition-colors">
                <img [src]="sch.logo" alt="Logo" class="w-12 h-12 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700" />
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between">
                    <h4 class="font-bold text-sm text-slate-800 dark:text-white truncate">{{ sch.name }}</h4>
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {{ sch.schoolType }}
                    </span>
                  </div>
                  <p class="text-xs text-indigo-600 dark:text-indigo-400 font-medium mt-0.5">{{ sch.digitalAddress }} • {{ sch.region }} Region</p>
                  <p class="text-[11px] text-slate-500 italic mt-1 truncate">"{{ sch.motto }}"</p>
                  <div class="mt-3 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <span>Head: {{ sch.principalName }}</span>
                    <span class="font-bold text-slate-800 dark:text-white">{{ sch.code }}</span>
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- ================= SCHOOL ADMIN / HEADTEACHER / TEACHER DASHBOARD ================= -->
      @if (canAccess(['school_admin', 'headteacher', 'teacher', 'accountant'])) {
        <!-- TOP KPI METRICS GRID (Executive 4-column pattern) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <!-- Total Students -->
          <div class="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Enrolled</div>
            <div class="text-2xl font-bold text-slate-800 dark:text-white">{{ stats()?.totalStudents || 6 }}</div>
            <div class="mt-2 flex items-center gap-3 text-xs font-medium text-slate-500">
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-indigo-600"></span>{{ stats()?.maleStudents || 3 }} Boys</span>
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500"></span>{{ stats()?.femaleStudents || 3 }} Girls</span>
            </div>
          </div>

          <!-- Attendance Rate -->
          <div class="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Attendance Rate</div>
            <div class="text-2xl font-bold text-slate-800 dark:text-white">{{ stats()?.attendance?.attendanceRate || 95.5 }}%</div>
            <div class="mt-2 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div class="bg-indigo-600 h-full" [style.width.%]="stats()?.attendance?.attendanceRate || 95.5"></div>
            </div>
          </div>

          <!-- Fees Collected (GH₵) -->
          <div class="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Term 2 Fees Collected</div>
            <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              GH₵ {{ (stats()?.financials?.totalCollected || 3320).toLocaleString() }}
            </div>
            <div class="mt-2 flex items-center text-xs font-medium text-slate-500">
              Collection Rate: {{ stats()?.financials?.collectionRate || 65.8 }}%
            </div>
          </div>

          <!-- Outstanding Arrears -->
          <div class="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Outstanding Balance</div>
            <div class="text-2xl font-bold text-slate-800 dark:text-white">
              GH₵ {{ (stats()?.financials?.outstandingFees || 1720).toLocaleString() }}
            </div>
            <div class="mt-2 flex items-center text-xs font-medium text-amber-600 dark:text-amber-400">
              MoMo Reminders Active
            </div>
          </div>
        </div>

        <!-- MAIN DASHBOARD CONTENT (2 COLUMN LAYOUT) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Recent Mobile Money & Bank Payments -->
          <div class="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
            <div class="flex items-center justify-between mb-5">
              <div>
                <h3 class="font-bold text-base text-slate-800 dark:text-white">Recent Fee Collections</h3>
                <p class="text-xs text-slate-500">Real-time payment transactions & Mobile Money receipts</p>
              </div>
              <a routerLink="/fees" class="text-xs font-semibold text-indigo-600 hover:text-indigo-500">View All</a>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead>
                  <tr class="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                    <th class="pb-2.5">Receipt / Date</th>
                    <th class="pb-2.5">Student</th>
                    <th class="pb-2.5">Method</th>
                    <th class="pb-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  @for (pay of stats()?.recentPayments || []; track pay.id) {
                    <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                      <td class="py-3 font-mono font-medium text-slate-800 dark:text-white">
                        {{ pay.receiptNumber }}
                        <span class="block text-[10px] text-slate-400 font-sans">{{ pay.paymentDate }}</span>
                      </td>
                      <td class="py-3 font-medium text-slate-700 dark:text-slate-200">{{ pay.studentName }}</td>
                      <td class="py-3">
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {{ pay.paymentMethod.toUpperCase().replace('_', ' ') }}
                        </span>
                      </td>
                      <td class="py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        GH₵ {{ pay.amount.toFixed(2) }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <!-- Announcements & School Notices -->
          <div class="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between mb-5">
                <div>
                  <h3 class="font-bold text-base text-slate-800 dark:text-white">Noticeboard</h3>
                  <p class="text-xs text-slate-500">Official circulars & academic notices</p>
                </div>
                <a routerLink="/announcements" class="text-xs font-semibold text-indigo-600 hover:text-indigo-500">View All</a>
              </div>

              <div class="space-y-3">
                @for (anc of stats()?.recentAnnouncements || []; track anc.id) {
                  <div class="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <div class="flex items-center justify-between">
                      <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">{{ anc.priority }}</span>
                      <span class="text-[10px] text-slate-400">{{ anc.publishDate }}</span>
                    </div>
                    <h4 class="font-bold text-xs text-slate-800 dark:text-white mt-1">{{ anc.title }}</h4>
                    <p class="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">{{ anc.content }}</p>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- ================= PARENT / STUDENT PORTAL DASHBOARD ================= -->
      @if (api.currentUser()?.role === 'parent' || api.currentUser()?.role === 'student') {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="md:col-span-2 space-y-6">
            <!-- Student Profile & Status Card -->
            <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
              <div class="flex items-start gap-4">
                <img
                  src="https://images.unsplash.com/photo-1544717305-2782549b5136?w=160&auto=format&fit=crop&q=80"
                  alt="Student"
                  class="w-16 h-16 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                />
                <div class="flex-1">
                  <div class="flex items-center justify-between">
                    <h3 class="text-lg font-bold text-slate-800 dark:text-white">
                      Kwame Nana Mensah
                    </h3>
                    <span class="px-2.5 py-0.5 rounded text-xs font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                      Active Student
                    </span>
                  </div>
                  <p class="text-xs text-slate-500 font-mono mt-0.5">ID: ACH/2024/001 • Class: JHS 2 Alpha</p>
                  <p class="text-xs text-slate-500 mt-0.5">House: Aggrey House (Red) • Day Student</p>

                  <div class="mt-4 grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
                    <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700">
                      <p class="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Terminal Rank</p>
                      <p class="text-base font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">1st of 5</p>
                    </div>
                    <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700">
                      <p class="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Average</p>
                      <p class="text-base font-bold text-slate-800 dark:text-white mt-0.5">85.88%</p>
                    </div>
                    <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700">
                      <p class="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Attendance</p>
                      <p class="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">97.1%</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Terminal Report Card Direct Link -->
            <div class="p-6 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-between">
              <div>
                <h4 class="font-bold text-base text-indigo-950 dark:text-indigo-200">Official Second Term Report Card Ready</h4>
                <p class="text-xs text-indigo-700 dark:text-indigo-300 mt-0.5">Signed by Headmistress Dr. Evelyn Mensah-Bonsu</p>
              </div>
              <a
                routerLink="/report-cards"
                class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <mat-icon class="text-[16px]">visibility</mat-icon>
                <span>View & Print PDF</span>
              </a>
            </div>
          </div>

          <!-- Right Column: Fees & Announcements -->
          <div class="space-y-6">
            <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
              <h4 class="font-bold text-sm text-slate-800 dark:text-white">School Fees Status</h4>
              <p class="text-xs text-slate-500 mt-0.5">Term 2 Academic Billing</p>
              <div class="mt-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between">
                <span>Total Paid (MTN MoMo):</span>
                <span>GH₵ 1,260.00</span>
              </div>
              <div class="mt-2 text-right">
                <span class="text-xs text-slate-500">Outstanding: </span>
                <span class="text-xs font-bold text-emerald-600">GH₵ 0.00 (Fully Settled)</span>
              </div>
            </div>

            <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
              <h4 class="font-bold text-sm text-slate-800 dark:text-white">Next Important Date</h4>
              <div class="mt-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700">
                <p class="text-xs font-bold text-slate-800 dark:text-white">PTA General Meeting & Open Day</p>
                <p class="text-xs text-slate-500 mt-0.5">Saturday, 28th March 2026 at 9:00 AM</p>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class DashboardComponent {
  public api = inject(ApiService);
  public stats = signal<any>(null);

  constructor() {
    this.loadStats();
  }

  loadStats() {
    this.api.getDashboardStats().subscribe({
      next: (data) => this.stats.set(data),
      error: (err) => console.error('Failed to load dashboard stats', err),
    });
  }

  canAccess(roles: string[]): boolean {
    const userRole = this.api.currentUser()?.role;
    if (!userRole) return false;
    if (userRole === 'super_admin') return true;
    return roles.includes(userRole);
  }

  formatRole(role: string): string {
    return role.replace(/_/g, ' ');
  }
}
