import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { ThemeService } from '../../core/services/theme.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-layout',
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, MatIconModule],
  template: `
    <div class="flex h-screen bg-[#F8FAFC] dark:bg-slate-950 overflow-hidden font-sans text-slate-900 dark:text-slate-100">
      <!-- SIDEBAR -->
      <aside
        class="fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex flex-col transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 border-r border-slate-200 dark:border-slate-800 shadow-xs"
        [class.-translate-x-full]="!isMobileMenuOpen()"
      >
        <!-- School Crest & Brand -->
        <div class="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-xs font-bold text-base overflow-hidden">
              @if (api.currentSchool()?.logo) {
                <img [src]="api.currentSchool()?.logo" alt="Logo" class="w-full h-full object-cover" />
              } @else {
                <mat-icon class="text-[18px]">school</mat-icon>
              }
            </div>
            <div class="overflow-hidden">
              <h1 class="font-bold text-base tracking-tight text-slate-800 dark:text-white truncate">
                {{ api.currentSchool()?.name || 'Sankofa SMS' }}
              </h1>
              <p class="text-[11px] text-slate-400 font-medium truncate">
                {{ api.currentSchool()?.digitalAddress || 'GES Certified' }}
              </p>
            </div>
          </div>
          <button
            (click)="isMobileMenuOpen.set(false)"
            class="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <!-- Role Badge Header -->
        <div class="px-5 py-2.5 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
          <span class="text-slate-400 uppercase tracking-widest font-bold text-[9px]">Active Persona</span>
          <span class="px-2 py-0.5 rounded-md font-bold text-[10px] text-indigo-700 bg-indigo-50 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 uppercase tracking-wider">
            {{ formatRole(api.currentUser()?.role || '') }}
          </span>
        </div>

        <!-- Navigation Links -->
        <nav class="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          <!-- Common Dashboard -->
          <a
            routerLink="/dashboard"
            routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
            (click)="isMobileMenuOpen.set(false)"
            class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <mat-icon class="text-[19px]">dashboard</mat-icon>
            <span>Dashboard</span>
          </a>

          @if (canAccess(['super_admin', 'school_admin', 'headteacher', 'teacher'])) {
            <div class="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Students & Academics
            </div>

            <a
              routerLink="/students"
              routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
              (click)="isMobileMenuOpen.set(false)"
              class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <mat-icon class="text-[19px]">people</mat-icon>
              <span>Students</span>
            </a>

            @if (canAccess(['super_admin', 'school_admin', 'headteacher'])) {
              <a
                routerLink="/staff"
                routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
                (click)="isMobileMenuOpen.set(false)"
                class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <mat-icon class="text-[19px]">badge</mat-icon>
                <span>Staff & Teachers</span>
              </a>

              <a
                routerLink="/academics"
                routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
                (click)="isMobileMenuOpen.set(false)"
                class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <mat-icon class="text-[19px]">school</mat-icon>
                <span>Classes & Subjects</span>
              </a>
            }

            <a
              routerLink="/attendance"
              routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
              (click)="isMobileMenuOpen.set(false)"
              class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <mat-icon class="text-[19px]">fact_check</mat-icon>
              <span>Attendance</span>
            </a>

            <a
              routerLink="/results"
              routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
              (click)="isMobileMenuOpen.set(false)"
              class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <mat-icon class="text-[19px]">assignment</mat-icon>
              <span>Terminal Marks</span>
            </a>
          }

          <!-- Report Cards & Outcomes -->
          <a
            routerLink="/report-cards"
            routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
            (click)="isMobileMenuOpen.set(false)"
            class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <mat-icon class="text-[19px]">description</mat-icon>
            <span>Report Cards</span>
          </a>

          @if (canAccess(['super_admin', 'school_admin', 'accountant', 'headteacher', 'parent', 'student'])) {
            <div class="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Finance & Fees
            </div>

            <a
              routerLink="/fees"
              routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
              (click)="isMobileMenuOpen.set(false)"
              class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <mat-icon class="text-[19px]">payments</mat-icon>
              <span>School Fees & MoMo</span>
            </a>
          }

          <div class="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            School Life
          </div>

          <a
            routerLink="/timetable"
            routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
            (click)="isMobileMenuOpen.set(false)"
            class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <mat-icon class="text-[19px]">calendar_month</mat-icon>
            <span>Timetable</span>
          </a>

          <a
            routerLink="/assignments"
            routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
            (click)="isMobileMenuOpen.set(false)"
            class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <mat-icon class="text-[19px]">menu_book</mat-icon>
            <span>Assignments</span>
          </a>

          <a
            routerLink="/announcements"
            routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
            (click)="isMobileMenuOpen.set(false)"
            class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <mat-icon class="text-[19px]">campaign</mat-icon>
            <span>Announcements</span>
          </a>

          @if (canAccess(['super_admin', 'school_admin', 'headteacher'])) {
            <div class="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Management
            </div>

            <a
              routerLink="/audit"
              routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
              (click)="isMobileMenuOpen.set(false)"
              class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <mat-icon class="text-[19px]">security</mat-icon>
              <span>Audit Logs</span>
            </a>

            <a
              routerLink="/settings"
              routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold"
              (click)="isMobileMenuOpen.set(false)"
              class="flex items-center gap-3 p-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <mat-icon class="text-[19px]">settings</mat-icon>
              <span>School Settings</span>
            </a>
          }
        </nav>

        <!-- User Profile Card in Sidebar Footer (Matching Theme) -->
        <div class="p-4 border-t border-slate-100 dark:border-slate-800">
          <div class="flex items-center gap-3 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div class="w-9 h-9 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden flex-shrink-0">
              <img
                [src]="api.currentUser()?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop&q=80'"
                alt="Avatar"
                class="w-full h-full object-cover"
              />
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-xs font-semibold text-slate-800 dark:text-white truncate">{{ api.currentUser()?.name }}</p>
              <p class="text-[10px] text-slate-400 uppercase font-bold tracking-wider truncate">{{ formatRole(api.currentUser()?.role || '') }}</p>
            </div>
            <button
              (click)="logout()"
              title="Logout"
              class="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              <mat-icon class="text-[18px]">logout</mat-icon>
            </button>
          </div>
        </div>
      </aside>

      <!-- Backdrop for mobile drawer -->
      @if (isMobileMenuOpen()) {
        <div
          (click)="isMobileMenuOpen.set(false)"
          class="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm lg:hidden"
        ></div>
      }

      <!-- MAIN CONTENT WRAPPER -->
      <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
        <!-- TOP HEADER BAR (Executive Theme) -->
        <header class="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 sm:px-8 flex items-center justify-between z-10 shadow-xs">
          <!-- Mobile Menu Button & Session Indicator -->
          <div class="flex items-center gap-4">
            <button
              (click)="isMobileMenuOpen.set(true)"
              class="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <mat-icon>menu</mat-icon>
            </button>

            <h1 class="text-base font-semibold text-slate-800 dark:text-white hidden sm:inline">
              Ghana School Portal
            </h1>
            <span class="px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold rounded uppercase tracking-widest">
              Term 2 Active
            </span>
          </div>

          <!-- Quick Actions & Switchers -->
          <div class="flex items-center gap-3">
            <!-- Switch Role Button (Executive Style) -->
            <button
              (click)="isDemoModalOpen.set(true)"
              class="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <mat-icon class="text-[16px]">swap_horiz</mat-icon>
              <span>Switch Persona</span>
            </button>

            <!-- Dark / Light Theme Toggle -->
            <button
              (click)="theme.toggleTheme()"
              title="Toggle Theme"
              class="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <mat-icon class="text-[18px]">{{ theme.isDarkMode() ? 'light_mode' : 'dark_mode' }}</mat-icon>
            </button>
          </div>
        </header>

        <!-- PAGE CONTENT ROUTER OUTLET -->
        <main class="flex-1 overflow-y-auto p-6 sm:p-8 bg-[#F8FAFC] dark:bg-slate-950">
          <div class="max-w-7xl mx-auto">
            <router-outlet></router-outlet>
          </div>
        </main>
      </div>
    </div>

    <!-- ROLE / DEMO ACCOUNT SWITCHER MODAL -->
    @if (isDemoModalOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 class="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <mat-icon class="text-indigo-600">badge</mat-icon>
                Switch User Persona / Role
              </h3>
              <p class="text-xs text-slate-500 mt-0.5">
                Instantly preview features as an Administrator, Headteacher, Teacher, Bursar, Parent, or Student.
              </p>
            </div>
            <button (click)="isDemoModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
            @for (acc of demoAccounts(); track acc.id) {
              <button
                (click)="switchAccount(acc.id)"
                class="flex items-start gap-3 p-3 rounded-xl border text-left transition-all group hover:border-indigo-500 hover:shadow-sm"
                [class.border-indigo-600]="api.currentUser()?.id === acc.id"
                [class.bg-indigo-50/50]="api.currentUser()?.id === acc.id"
                [class.dark:bg-indigo-950/30]="api.currentUser()?.id === acc.id"
                [class.border-slate-200]="api.currentUser()?.id !== acc.id"
                [class.dark:border-slate-800]="api.currentUser()?.id !== acc.id"
              >
                <img [src]="acc.avatar" alt="Avatar" class="w-9 h-9 rounded-full object-cover ring-1 ring-slate-300 dark:ring-slate-700" />
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between">
                    <p class="text-xs font-bold text-slate-800 dark:text-white truncate">{{ acc.name }}</p>
                    <span class="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {{ formatRole(acc.role) }}
                    </span>
                  </div>
                  <p class="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium truncate mt-0.5">{{ acc.schoolName }}</p>
                  <p class="text-[10px] text-slate-400 truncate">{{ acc.email }}</p>
                </div>
              </button>
            }
          </div>

          <div class="mt-6 flex justify-end">
            <button
              (click)="isDemoModalOpen.set(false)"
              class="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class LayoutComponent {
  public api = inject(ApiService);
  public theme = inject(ThemeService);
  private router = inject(Router);

  public isMobileMenuOpen = signal<boolean>(false);
  public isDemoModalOpen = signal<boolean>(false);
  public demoAccounts = signal<any[]>([]);

  constructor() {
    this.loadDemoAccounts();
  }

  loadDemoAccounts() {
    this.api.getDemoAccounts().subscribe({
      next: (data) => this.demoAccounts.set(data),
      error: (err) => console.error('Failed to load demo accounts', err),
    });
  }

  switchAccount(userId: string) {
    this.api.switchAccount(userId).subscribe({
      next: () => {
        this.isDemoModalOpen.set(false);
        // Refresh page view
        window.location.reload();
      },
    });
  }

  logout() {
    this.api.logout();
    this.router.navigate(['/login']);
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
