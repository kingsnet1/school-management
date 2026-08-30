import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { ExportService } from '../../core/services/export.service';
import { Invoice, Payment, ClassRoom } from '../../core/models';

@Component({
  selector: 'app-fees',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- HEADER -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-800 dark:text-white">School Fees & Mobile Money</h2>
          <p class="text-xs text-slate-500">Student invoicing, fee collection, MTN MoMo/Telecel integrations, and instant receipts</p>
        </div>

        <div class="flex items-center gap-2">
          @if (canManageFinance()) {
            <button
              (click)="openGenerateModal()"
              class="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <mat-icon class="text-[16px]">receipt</mat-icon>
              <span>Generate Class Invoices</span>
            </button>
          }
        </div>
      </div>

      <!-- KPI METRICS GRID -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Total Billed Fees</span>
          <p class="text-2xl font-bold text-slate-800 dark:text-white mt-1">
            GH₵ {{ totalBilled().toLocaleString('en-US', { minimumFractionDigits: 2 }) }}
          </p>
          <p class="text-[11px] text-slate-400 mt-1">Academic Year 2025/2026</p>
        </div>

        <div class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Total Collected</span>
          <p class="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            GH₵ {{ totalCollected().toLocaleString('en-US', { minimumFractionDigits: 2 }) }}
          </p>
          <p class="text-[11px] text-emerald-600 font-medium mt-1">MoMo & Bank Remittances</p>
        </div>

        <div class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Outstanding Debt</span>
          <p class="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
            GH₵ {{ totalOutstanding().toLocaleString('en-US', { minimumFractionDigits: 2 }) }}
          </p>
          <p class="text-[11px] text-red-500 font-medium mt-1">Pending Student Arrears</p>
        </div>

        <div class="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Collection Rate</span>
          <p class="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            {{ collectionEfficiency() }}%
          </p>
          <div class="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 mt-2">
            <div class="bg-amber-500 h-1.5 rounded-full" [style.width.%]="collectionEfficiency()"></div>
          </div>
        </div>
      </div>

      <!-- INVOICES & PAYMENTS TABS -->
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div class="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div class="flex items-center gap-1.5">
            <button
              (click)="activeTab.set('invoices')"
              class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              [class.bg-indigo-600]="activeTab() === 'invoices'"
              [class.text-white]="activeTab() === 'invoices'"
              [class.text-slate-600]="activeTab() !== 'invoices'"
              [class.dark:text-slate-300]="activeTab() !== 'invoices'"
              [class.hover:bg-slate-100]="activeTab() !== 'invoices'"
              [class.dark:hover:bg-slate-800]="activeTab() !== 'invoices'"
            >
              Fee Invoices ({{ invoices().length }})
            </button>
            <button
              (click)="activeTab.set('payments')"
              class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              [class.bg-indigo-600]="activeTab() === 'payments'"
              [class.text-white]="activeTab() === 'payments'"
              [class.text-slate-600]="activeTab() !== 'payments'"
              [class.dark:text-slate-300]="activeTab() !== 'payments'"
              [class.hover:bg-slate-100]="activeTab() !== 'payments'"
              [class.dark:hover:bg-slate-800]="activeTab() !== 'payments'"
            >
              Payment Transactions ({{ payments().length }})
            </button>
          </div>
        </div>

        <!-- ================= INVOICES TAB ================= -->
        @if (activeTab() === 'invoices') {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th class="py-3 px-4">Invoice #</th>
                  <th class="py-3 px-4">Student</th>
                  <th class="py-3 px-4">Class</th>
                  <th class="py-3 px-4">Due Date</th>
                  <th class="py-3 px-4 text-right">Total (GH₵)</th>
                  <th class="py-3 px-4 text-right">Paid (GH₵)</th>
                  <th class="py-3 px-4 text-right">Balance (GH₵)</th>
                  <th class="py-3 px-4 text-center">Status</th>
                  <th class="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (inv of invoices(); track inv.id) {
                  <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td class="py-3 px-4 font-mono font-bold text-slate-800 dark:text-white">{{ inv.invoiceNumber }}</td>
                    <td class="py-3 px-4 font-bold text-slate-800 dark:text-white">{{ inv.studentName }}</td>
                    <td class="py-3 px-4 text-slate-600 dark:text-slate-300">{{ inv.className }}</td>
                    <td class="py-3 px-4 text-slate-500">{{ inv.dueDate }}</td>
                    <td class="py-3 px-4 text-right font-mono font-semibold text-slate-800 dark:text-white">
                      {{ inv.totalAmount.toFixed(2) }}
                    </td>
                    <td class="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {{ inv.amountPaid.toFixed(2) }}
                    </td>
                    <td class="py-3 px-4 text-right font-mono font-bold" [class.text-red-600]="inv.balanceDue > 0" [class.text-slate-400]="inv.balanceDue === 0">
                      {{ inv.balanceDue.toFixed(2) }}
                    </td>
                    <td class="py-3 px-4 text-center">
                      <span
                        class="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase"
                        [class.bg-emerald-100]="inv.status === 'paid'"
                        [class.text-emerald-800]="inv.status === 'paid'"
                        [class.dark:bg-emerald-950]="inv.status === 'paid'"
                        [class.dark:text-emerald-300]="inv.status === 'paid'"
                        [class.bg-amber-100]="inv.status === 'partially_paid'"
                        [class.text-amber-800]="inv.status === 'partially_paid'"
                        [class.bg-red-100]="inv.status === 'overdue'"
                        [class.text-red-800]="inv.status === 'overdue'"
                        [class.bg-indigo-100]="inv.status === 'issued'"
                        [class.text-indigo-800]="inv.status === 'issued'"
                      >
                        {{ inv.status.replace('_', ' ') }}
                      </span>
                    </td>
                    <td class="py-3 px-4 text-right">
                      @if (inv.balanceDue > 0 && canManageFinance()) {
                        <button
                          (click)="openPaymentModal(inv)"
                          class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs shadow-xs"
                        >
                          Receive Payment
                        </button>
                      } @else {
                        <span class="text-slate-400 text-xs italic">Settled</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <!-- ================= PAYMENTS TAB ================= -->
        @if (activeTab() === 'payments') {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th class="py-3 px-4">Receipt #</th>
                  <th class="py-3 px-4">Date</th>
                  <th class="py-3 px-4">Student</th>
                  <th class="py-3 px-4">Method</th>
                  <th class="py-3 px-4">Txn Ref</th>
                  <th class="py-3 px-4 text-right">Amount (GH₵)</th>
                  <th class="py-3 px-4 text-right">Receipt PDF</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (pay of payments(); track pay.id) {
                  <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td class="py-3 px-4 font-mono font-bold text-slate-800 dark:text-white">{{ pay.receiptNumber }}</td>
                    <td class="py-3 px-4 text-slate-500">{{ pay.paymentDate }}</td>
                    <td class="py-3 px-4 font-bold text-slate-800 dark:text-white">{{ pay.studentName }}</td>
                    <td class="py-3 px-4">
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                        {{ pay.paymentMethod.toUpperCase().replace('_', ' ') }}
                      </span>
                    </td>
                    <td class="py-3 px-4 font-mono text-slate-500">{{ pay.transactionReference }}</td>
                    <td class="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {{ pay.amount.toFixed(2) }}
                    </td>
                    <td class="py-3 px-4 text-right">
                      <button
                        (click)="downloadReceiptPDF(pay)"
                        class="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Download PDF Receipt"
                      >
                        <mat-icon class="text-[18px]">download</mat-icon>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- ================= RECORD PAYMENT MODAL ================= -->
      @if (selectedInvoiceForPayment()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-md w-full p-6">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 class="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <mat-icon class="text-indigo-600">payments</mat-icon>
                <span>Record Fee Payment</span>
              </h3>
              <button (click)="selectedInvoiceForPayment.set(null)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="mt-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
              <p class="font-bold text-slate-800 dark:text-white">{{ selectedInvoiceForPayment()?.studentName }}</p>
              <p class="text-slate-500">Invoice: {{ selectedInvoiceForPayment()?.invoiceNumber }}</p>
              <p class="text-emerald-600 font-bold mt-1">Outstanding Balance: GH₵ {{ selectedInvoiceForPayment()?.balanceDue?.toFixed(2) }}</p>
            </div>

            <form [formGroup]="paymentForm" (ngSubmit)="submitPayment()" class="mt-4 space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Payment Amount (GH₵) *</label>
                <input
                  type="number"
                  step="0.01"
                  formControlName="amount"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Payment Method *</label>
                <select
                  formControlName="paymentMethod"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="momo_mtn">MTN Mobile Money</option>
                  <option value="momo_telecel">Telecel Cash</option>
                  <option value="momo_at">AT Money</option>
                  <option value="bank_deposit">Bank Direct Deposit / Transfer</option>
                  <option value="cash">Cash at Accounts Office</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Transaction Ref / Cheque No.</label>
                <input
                  type="text"
                  formControlName="transactionReference"
                  placeholder="e.g. MTN-TX-839210"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div class="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="selectedInvoiceForPayment.set(null)"
                  class="px-4 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="paymentForm.invalid"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium text-xs shadow-xs"
                >
                  Confirm & Issue Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- ================= GENERATE INVOICES MODAL ================= -->
      @if (isGenerateModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-md w-full p-6">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 class="text-base font-bold text-slate-800 dark:text-white">Batch Generate Invoices</h3>
              <button (click)="isGenerateModalOpen.set(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form [formGroup]="generateForm" (ngSubmit)="submitGenerateInvoices()" class="mt-4 space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Class</label>
                <select
                  formControlName="classId"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="">All Classes (School-Wide)</option>
                  @for (c of classes(); track c.id) {
                    <option [value]="c.id">{{ c.name }}</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Payment Due Date</label>
                <input
                  type="date"
                  formControlName="dueDate"
                  class="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div class="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  (click)="isGenerateModalOpen.set(false)"
                  class="px-4 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs shadow-xs"
                >
                  Create Invoices
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class FeesComponent {
  private api = inject(ApiService);
  private export = inject(ExportService);

  public activeTab = signal<'invoices' | 'payments'>('invoices');
  public invoices = signal<Invoice[]>([]);
  public payments = signal<Payment[]>([]);
  public classes = signal<ClassRoom[]>([]);

  public selectedInvoiceForPayment = signal<Invoice | null>(null);
  public isGenerateModalOpen = signal<boolean>(false);

  public paymentForm = new FormGroup({
    amount: new FormControl(0, [Validators.required, Validators.min(1)]),
    paymentMethod: new FormControl('momo_mtn', [Validators.required]),
    transactionReference: new FormControl(''),
  });

  public generateForm = new FormGroup({
    classId: new FormControl(''),
    dueDate: new FormControl('2026-04-15'),
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.api.getInvoices().subscribe((res) => this.invoices.set(res));
    this.api.getPayments().subscribe((res) => this.payments.set(res));
    this.api.getAcademicsOverview().subscribe((res) => this.classes.set(res.classes));
  }

  totalBilled(): number {
    return this.invoices().reduce((sum, i) => sum + i.totalAmount, 0);
  }

  totalCollected(): number {
    return this.invoices().reduce((sum, i) => sum + i.amountPaid, 0);
  }

  totalOutstanding(): number {
    return this.invoices().reduce((sum, i) => sum + i.balanceDue, 0);
  }

  collectionEfficiency(): number {
    const billed = this.totalBilled();
    if (!billed) return 0;
    return Math.round((this.totalCollected() / billed) * 100);
  }

  openPaymentModal(invoice: Invoice) {
    this.selectedInvoiceForPayment.set(invoice);
    this.paymentForm.patchValue({
      amount: invoice.balanceDue,
      paymentMethod: 'momo_mtn',
      transactionReference: `MOMO-${Math.floor(100000 + Math.random() * 900000)}`,
    });
  }

  submitPayment() {
    if (this.paymentForm.invalid || !this.selectedInvoiceForPayment()) return;

    const val = this.paymentForm.value;
    this.api
      .recordPayment({
        invoiceId: this.selectedInvoiceForPayment()!.id,
        amount: Number(val.amount),
        paymentMethod: val.paymentMethod!,
        transactionReference: val.transactionReference || undefined,
      })
      .subscribe(() => {
        this.selectedInvoiceForPayment.set(null);
        this.loadData();
      });
  }

  openGenerateModal() {
    this.isGenerateModalOpen.set(true);
  }

  submitGenerateInvoices() {
    const val = this.generateForm.value;
    this.api.generateInvoices({ classId: val.classId || undefined, dueDate: val.dueDate || undefined }).subscribe((res) => {
      this.isGenerateModalOpen.set(false);
      alert(`Successfully generated ${res.invoicesCreated} invoices!`);
      this.loadData();
    });
  }

  downloadReceiptPDF(payment: Payment) {
    const inv = this.invoices().find((i) => i.id === payment.invoiceId) || {
      id: payment.invoiceId,
      invoiceNumber: payment.invoiceNumber || 'INV-001',
      totalAmount: payment.amount,
      balanceDue: 0,
    } as any;

    const school = this.api.currentSchool() || {
      name: 'Achimota Model Basic School',
      motto: 'Knowledge is Power and Pride',
      address: 'Achimota, Accra',
      phone: '+233 24 400 1122',
      digitalAddress: 'GA-183-4920',
    } as any;

    const student = {
      firstName: payment.studentName?.split(' ')[0] || 'Student',
      lastName: payment.studentName?.split(' ')[1] || '',
      studentId: payment.studentCode || 'STU-001',
    } as any;

    this.export.generateReceiptPDF(payment, inv, school, student);
  }

  canManageFinance(): boolean {
    const role = this.api.currentUser()?.role;
    return role === 'super_admin' || role === 'school_admin' || role === 'accountant' || role === 'headteacher';
  }
}
