import { Routes } from '@angular/router';
import { LayoutComponent } from './features/layout/layout';
import { LoginComponent } from './features/auth/login';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
  },
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardComponent),
      },
      {
        path: 'students',
        loadComponent: () => import('./features/students/students').then((m) => m.StudentsComponent),
      },
      {
        path: 'staff',
        loadComponent: () => import('./features/staff/staff').then((m) => m.StaffComponent),
      },
      {
        path: 'academics',
        loadComponent: () => import('./features/academics/academics').then((m) => m.AcademicsComponent),
      },
      {
        path: 'attendance',
        loadComponent: () => import('./features/attendance/attendance').then((m) => m.AttendanceComponent),
      },
      {
        path: 'results',
        loadComponent: () => import('./features/results/results').then((m) => m.ResultsComponent),
      },
      {
        path: 'report-cards',
        loadComponent: () => import('./features/report-cards/report-cards').then((m) => m.ReportCardsComponent),
      },
      {
        path: 'fees',
        loadComponent: () => import('./features/fees/fees').then((m) => m.FeesComponent),
      },
      {
        path: 'timetable',
        loadComponent: () => import('./features/timetable/timetable').then((m) => m.TimetableComponent),
      },
      {
        path: 'assignments',
        loadComponent: () => import('./features/assignments/assignments').then((m) => m.AssignmentsComponent),
      },
      {
        path: 'announcements',
        loadComponent: () => import('./features/announcements/announcements').then((m) => m.AnnouncementsComponent),
      },
      {
        path: 'audit',
        loadComponent: () => import('./features/audit/audit').then((m) => m.AuditComponent),
      },
      {
        path: 'settings',
        loadComponent: () => import('./features/settings/settings').then((m) => m.SettingsComponent),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
