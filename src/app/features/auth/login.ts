import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="min-h-screen flex items-center justify-center p-4 bg-slate-900 relative overflow-hidden font-sans">
      <!-- Background Ghanaian Accent Glows -->
      <div class="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-emerald-600/15 blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-amber-500/15 blur-3xl pointer-events-none"></div>

      <div class="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 bg-slate-950/80 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden backdrop-blur-xl relative z-10">
        <!-- LEFT HERO SECTION (Ghanaian Education Portal) -->
        <div class="lg:col-span-5 bg-gradient-to-br from-emerald-900 via-slate-900 to-slate-950 p-8 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800 relative">
          <!-- Ghana Flag Ribbon Strip -->
          <div class="absolute top-0 left-0 right-0 h-1.5 flex">
            <div class="flex-1 bg-red-600"></div>
            <div class="flex-1 bg-amber-400 flex items-center justify-center">
              <span class="text-[8px] text-black">★</span>
            </div>
            <div class="flex-1 bg-emerald-600"></div>
          </div>

          <div>
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shadow-inner">
                <mat-icon class="text-3xl">school</mat-icon>
              </div>
              <div>
                <h2 class="text-xl font-heading font-extrabold text-white tracking-tight">Sankofa SMS</h2>
                <p class="text-xs text-emerald-400 font-medium">Ghana Education Management</p>
              </div>
            </div>

            <div class="mt-8 space-y-4">
              <h3 class="text-2xl font-heading font-bold text-white leading-snug">
                Empowering Ghanaian Schools with Modern Digital Systems
              </h3>
              <p class="text-xs text-slate-300 leading-relaxed">
                Seamless management of student records, Continuous Assessment (30/70), official terminal report cards, Mobile Money fees & receipts, and multi-role access.
              </p>
            </div>
          </div>

          <div class="mt-8 pt-6 border-t border-slate-800/80 space-y-2">
            <div class="flex items-center gap-2 text-xs text-slate-300">
              <mat-icon class="text-[16px] text-emerald-400">check_circle</mat-icon>
              <span>Basic & Senior High School (SHS) Ready</span>
            </div>
            <div class="flex items-center gap-2 text-xs text-slate-300">
              <mat-icon class="text-[16px] text-emerald-400">check_circle</mat-icon>
              <span>Ghana National Grading (A1 - F9) & Ranking</span>
            </div>
            <div class="flex items-center gap-2 text-xs text-slate-300">
              <mat-icon class="text-[16px] text-emerald-400">check_circle</mat-icon>
              <span>MTN MoMo & Telecel Cash Integration</span>
            </div>
          </div>
        </div>

        <!-- RIGHT FORM SECTION -->
        <div class="lg:col-span-7 p-8 sm:p-10 bg-slate-900/60 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between">
              <div>
                <h4 class="text-lg font-heading font-bold text-white">Sign In to Your Account</h4>
                <p class="text-xs text-slate-400 mt-0.5">Enter your school credentials to access the portal</p>
              </div>
            </div>

            @if (errorMessage()) {
              <div class="mt-4 p-3 rounded-xl bg-red-950/60 border border-red-800/80 text-red-300 text-xs flex items-center gap-2">
                <mat-icon class="text-[18px]">error</mat-icon>
                <span>{{ errorMessage() }}</span>
              </div>
            }

            <!-- FORM -->
            <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="mt-6 space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
                <div class="relative">
                  <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                    <mat-icon class="text-[18px]">mail</mat-icon>
                  </span>
                  <input
                    type="email"
                    formControlName="email"
                    placeholder="e.g. admin@achimotabasic.edu.gh"
                    class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
                <div class="relative">
                  <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                    <mat-icon class="text-[18px]">lock</mat-icon>
                  </span>
                  <input
                    [type]="showPassword() ? 'text' : 'password'"
                    formControlName="password"
                    placeholder="••••••••••••"
                    class="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
                  />
                  <button
                    type="button"
                    (click)="showPassword.set(!showPassword())"
                    class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300"
                  >
                    <mat-icon class="text-[18px]">{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                [disabled]="isLoading() || loginForm.invalid"
                class="w-full mt-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs tracking-wide shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                @if (isLoading()) {
                  <mat-icon class="animate-spin text-[18px]">autorenew</mat-icon>
                  <span>Authenticating...</span>
                } @else {
                  <span>Sign In to Dashboard</span>
                  <mat-icon class="text-[18px]">arrow_forward</mat-icon>
                }
              </button>
            </form>
          </div>

          <!-- QUICK DEMO PERSONA SELECTION CHIPS -->
          <div class="mt-8 pt-5 border-t border-slate-800">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <mat-icon class="text-[14px] text-amber-400">bolt</mat-icon>
              <span>Instant Demo Account Logins:</span>
            </p>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                (click)="fillDemo('admin@achimotabasic.edu.gh')"
                class="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-emerald-950/80 border border-slate-700/80 text-left text-slate-200 text-[11px] hover:border-emerald-500 transition-all flex flex-col"
              >
                <span class="font-bold text-white">School Admin</span>
                <span class="text-[9px] text-emerald-400">Achimota Basic</span>
              </button>

              <button
                type="button"
                (click)="fillDemo('head@achimotabasic.edu.gh')"
                class="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-emerald-950/80 border border-slate-700/80 text-left text-slate-200 text-[11px] hover:border-emerald-500 transition-all flex flex-col"
              >
                <span class="font-bold text-white">Headmistress</span>
                <span class="text-[9px] text-emerald-400">Approve Marks</span>
              </button>

              <button
                type="button"
                (click)="fillDemo('kwame.asante@achimotabasic.edu.gh')"
                class="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-emerald-950/80 border border-slate-700/80 text-left text-slate-200 text-[11px] hover:border-emerald-500 transition-all flex flex-col"
              >
                <span class="font-bold text-white">Class Teacher</span>
                <span class="text-[9px] text-emerald-400">Enter Marks/Att</span>
              </button>

              <button
                type="button"
                (click)="fillDemo('bursar@achimotabasic.edu.gh')"
                class="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-emerald-950/80 border border-slate-700/80 text-left text-slate-200 text-[11px] hover:border-emerald-500 transition-all flex flex-col"
              >
                <span class="font-bold text-white">Bursar / Accounts</span>
                <span class="text-[9px] text-emerald-400">Fees & MoMo</span>
              </button>

              <button
                type="button"
                (click)="fillDemo('ek.mensah@gmail.com')"
                class="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-emerald-950/80 border border-slate-700/80 text-left text-slate-200 text-[11px] hover:border-emerald-500 transition-all flex flex-col"
              >
                <span class="font-bold text-white">Parent Portal</span>
                <span class="text-[9px] text-emerald-400">View Child Results</span>
              </button>

              <button
                type="button"
                (click)="fillDemo('superadmin@ges.gov.gh')"
                class="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-amber-950/80 border border-slate-700/80 text-left text-slate-200 text-[11px] hover:border-amber-500 transition-all flex flex-col"
              >
                <span class="font-bold text-amber-300">Super Admin</span>
                <span class="text-[9px] text-amber-400">GES Oversight</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private api = inject(ApiService);
  private router = inject(Router);

  public isLoading = signal<boolean>(false);
  public showPassword = signal<boolean>(false);
  public errorMessage = signal<string | null>(null);

  public loginForm = new FormGroup({
    email: new FormControl('admin@achimotabasic.edu.gh', [Validators.required, Validators.email]),
    password: new FormControl('Password@123', [Validators.required]),
  });

  fillDemo(email: string) {
    this.loginForm.patchValue({
      email,
      password: 'Password@123',
    });
    this.onSubmit();
  }

  onSubmit() {
    if (this.loginForm.invalid) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.loginForm.value;
    this.api.login({ email: email!, password: password! }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.error || 'Authentication failed. Check your email and password.');
      },
    });
  }
}
