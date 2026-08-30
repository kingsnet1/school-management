import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  public isDarkMode = signal<boolean>(false);

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ghsms_theme');
      if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        this.setDarkMode(true);
      } else {
        this.setDarkMode(false);
      }
    }
  }

  toggleTheme(): void {
    this.setDarkMode(!this.isDarkMode());
  }

  setDarkMode(dark: boolean): void {
    this.isDarkMode.set(dark);
    if (typeof document !== 'undefined') {
      if (dark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('ghsms_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('ghsms_theme', 'light');
      }
    }
  }
}
