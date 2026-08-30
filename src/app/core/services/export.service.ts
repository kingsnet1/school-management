import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { School, Student, StudentMark, ReportCardSummary, GradeScaleItem, Invoice, Payment } from '../models';

@Injectable({
  providedIn: 'root',
})
export class ExportService {
  // Generate Ghana School Terminal Report Card PDF
  public generateReportCardPDF(data: {
    school: School;
    student: Student;
    className: string;
    houseName: string;
    termName: string;
    academicYearName: string;
    subjects: (StudentMark & { subjectCode: string; subjectName: string; department: string })[];
    summary: ReportCardSummary;
    gradingScale: GradeScaleItem[];
  }): void {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();

    // 1. Header Banner & Crest
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, 28, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(data.school.name.toUpperCase(), pageWidth / 2, 11, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`Motto: "${data.school.motto}"`, pageWidth / 2, 17, { align: 'center' });
    doc.text(
      `${data.school.address} | Digital Address: ${data.school.digitalAddress} | Tel: ${data.school.phone}`,
      pageWidth / 2,
      23,
      { align: 'center' }
    );

    // Title
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(`OFFICIAL STUDENT TERMINAL REPORT CARD`, pageWidth / 2, 36, { align: 'center' });
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`${data.termName.toUpperCase()} — ${data.academicYearName}`, pageWidth / 2, 42, { align: 'center' });

    // 2. Student Bio Information Grid
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.setFillColor(248, 250, 252); // slate-50
    doc.roundedRect(14, 46, pageWidth - 28, 30, 2, 2, 'FD');

    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);

    const leftCol = 18;
    const midCol = 78;
    const rightCol = 142;

    doc.setFont('helvetica', 'bold');
    doc.text('Student Name:', leftCol, 52);
    doc.setFont('helvetica', 'normal');
    doc.text(`${data.student.firstName} ${data.student.middleName || ''} ${data.student.lastName}`.trim(), leftCol + 24, 52);

    doc.setFont('helvetica', 'bold');
    doc.text('Student ID:', leftCol, 58);
    doc.setFont('helvetica', 'normal');
    doc.text(data.student.studentId, leftCol + 24, 58);

    doc.setFont('helvetica', 'bold');
    doc.text('Admission No:', leftCol, 64);
    doc.setFont('helvetica', 'normal');
    doc.text(data.student.admissionNumber, leftCol + 24, 64);

    doc.setFont('helvetica', 'bold');
    doc.text('Class:', midCol, 52);
    doc.setFont('helvetica', 'normal');
    doc.text(data.className, midCol + 15, 52);

    doc.setFont('helvetica', 'bold');
    doc.text('Gender:', midCol, 58);
    doc.setFont('helvetica', 'normal');
    doc.text(data.student.gender.toUpperCase(), midCol + 15, 58);

    doc.setFont('helvetica', 'bold');
    doc.text('House:', midCol, 64);
    doc.setFont('helvetica', 'normal');
    doc.text(data.houseName, midCol + 15, 64);

    doc.setFont('helvetica', 'bold');
    doc.text('Class Position:', rightCol, 52);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129); // emerald-600
    doc.text(`${data.summary.positionInClass} out of ${data.summary.totalStudentsInClass}`, rightCol + 24, 52);

    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'bold');
    doc.text('Attendance:', rightCol, 58);
    doc.setFont('helvetica', 'normal');
    doc.text(`${data.summary.attendanceDaysPresent} / ${data.summary.attendanceTotalDays} Days`, rightCol + 24, 58);

    doc.setFont('helvetica', 'bold');
    doc.text('Average / GPA:', rightCol, 64);
    doc.setFont('helvetica', 'normal');
    doc.text(`${data.summary.averageScore}% (GPA: ${data.summary.gpa})`, rightCol + 24, 64);

    // 3. Academic Subject Performance Table
    const tableBody = data.subjects.map((sub, idx) => [
      idx + 1,
      sub.subjectName,
      sub.continuousScore,
      sub.examScore,
      sub.totalScore,
      sub.grade,
      sub.gradePoint,
      sub.teacherRemark || 'Good effort',
    ]);

    autoTable(doc, {
      startY: 80,
      head: [['#', 'Subject Name', `Class (30%)`, `Exam (70%)`, 'Total', 'Grade', 'GP', 'Teacher Remarks']],
      body: tableBody,
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'center',
      },
      styles: {
        fontSize: 8,
        cellPadding: 2,
        textColor: [30, 41, 59],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 52 },
        2: { halign: 'center', cellWidth: 20 },
        3: { halign: 'center', cellWidth: 20 },
        4: { halign: 'center', fontStyle: 'bold', cellWidth: 16 },
        5: { halign: 'center', fontStyle: 'bold', cellWidth: 16 },
        6: { halign: 'center', cellWidth: 12 },
        7: { cellWidth: 38 },
      },
    });

    const finalY = (doc as any).lastAutoTable.finalY + 6;

    // 4. Remarks & Signatures Section
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(14, finalY, pageWidth - 28, 48, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('Conduct / Discipline:', 18, finalY + 7);
    doc.setFont('helvetica', 'normal');
    doc.text(data.summary.conductRemark || 'Well behaved and respectful student.', 52, finalY + 7);

    doc.setFont('helvetica', 'bold');
    doc.text('Attitude to Studies:', 18, finalY + 14);
    doc.setFont('helvetica', 'normal');
    doc.text(data.summary.attitudeRemark || 'Shows keen interest and active participation.', 52, finalY + 14);

    doc.setFont('helvetica', 'bold');
    doc.text("Class Teacher's Remark:", 18, finalY + 21);
    doc.setFont('helvetica', 'normal');
    doc.text(data.summary.classTeacherRemark || 'A commendable term performance.', 52, finalY + 21);

    doc.setFont('helvetica', 'bold');
    doc.text("Headteacher's Remark:", 18, finalY + 28);
    doc.setFont('helvetica', 'normal');
    doc.text(data.summary.headmasterRemark || 'Very satisfactory result. Keep up the high standard.', 52, finalY + 28);

    doc.setFont('helvetica', 'bold');
    doc.text('Next Term Begins:', 18, finalY + 36);
    doc.setFont('helvetica', 'normal');
    doc.text(data.summary.nextTermBeginsDate || '05 May 2026', 48, finalY + 36);

    // Signatures
    doc.line(125, finalY + 41, 160, finalY + 41);
    doc.line(165, finalY + 41, 190, finalY + 41);
    doc.setFontSize(7);
    doc.text('Class Teacher Signature', 128, finalY + 45);
    doc.text('Principal Stamp/Sign', 166, finalY + 45);

    // 5. Grading Scale Reference at Footer
    const scaleText = data.gradingScale
      .map((g) => `${g.grade} (${g.minScore}-${g.maxScore}% : ${g.interpretation})`)
      .join(' | ');

    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Grading Key: ${scaleText}`, pageWidth / 2, 285, { align: 'center' });
    doc.text(`Official Document — Generated by ${data.school.name} SMS Portal on ${new Date().toLocaleDateString()}`, pageWidth / 2, 289, {
      align: 'center',
    });

    doc.save(`${data.student.studentId.replace(/\//g, '_')}_ReportCard_${data.termName}.pdf`);
  }

  // Generate Official Fee Payment Receipt PDF
  public generateReceiptPDF(payment: Payment, invoice: Invoice, school: School, student: Student): void {
    const doc = new jsPDF('p', 'mm', 'a5');
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 22, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(school.name.toUpperCase(), pageWidth / 2, 9, { align: 'center' });

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`OFFICIAL FEE PAYMENT RECEIPT`, pageWidth / 2, 15, { align: 'center' });

    // Receipt details box
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(10, 26, pageWidth - 20, 24, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'bold');
    doc.text('Receipt No:', 14, 32);
    doc.setFont('helvetica', 'normal');
    doc.text(payment.receiptNumber, 36, 32);

    doc.setFont('helvetica', 'bold');
    doc.text('Date:', 95, 32);
    doc.setFont('helvetica', 'normal');
    doc.text(payment.paymentDate, 106, 32);

    doc.setFont('helvetica', 'bold');
    doc.text('Student:', 14, 39);
    doc.setFont('helvetica', 'normal');
    doc.text(`${student.firstName} ${student.lastName} (${student.studentId})`, 36, 39);

    doc.setFont('helvetica', 'bold');
    doc.text('Payment Mode:', 95, 39);
    doc.setFont('helvetica', 'normal');
    doc.text(payment.paymentMethod.toUpperCase().replace('_', ' '), 120, 39);

    doc.setFont('helvetica', 'bold');
    doc.text('Txn Reference:', 14, 46);
    doc.setFont('helvetica', 'normal');
    doc.text(payment.transactionReference, 36, 46);

    // Table
    autoTable(doc, {
      startY: 54,
      head: [['Description', 'Invoice Total', 'Amount Paid', 'Balance Due']],
      body: [
        [
          `School Fees Payment (${invoice.invoiceNumber})`,
          `GH₵ ${invoice.totalAmount.toFixed(2)}`,
          `GH₵ ${payment.amount.toFixed(2)}`,
          `GH₵ ${invoice.balanceDue.toFixed(2)}`,
        ],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 8 },
    });

    const finalY = (doc as any).lastAutoTable.finalY + 12;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Paid: GH₵ ${payment.amount.toFixed(2)}`, 14, finalY);
    doc.setFont('helvetica', 'normal');
    doc.text(`Outstanding Balance: GH₵ ${invoice.balanceDue.toFixed(2)}`, 14, finalY + 6);
    if (payment.notes) {
      doc.text(`Notes: ${payment.notes}`, 14, finalY + 12);
    }

    doc.line(95, finalY + 14, 135, finalY + 14);
    doc.setFontSize(7);
    doc.text('Bursar / Accounts Seal & Sign', 97, finalY + 18);

    doc.save(`${payment.receiptNumber}.pdf`);
  }

  // Export any dataset to Excel / CSV
  public exportToExcel(data: any[], fileName: string, sheetName = 'Sheet1'): void {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${fileName}.xlsx`);
  }
}
