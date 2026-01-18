import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

interface Student {
  studentId: number;
  firstName: string;
  lastName: string;
  dob: string;
  className: string;
  score: number;
}

interface ReportResponse {
  students: Student[];
  currentPage: number;
  totalItems: number;
  totalPages: number;
}

interface SearchResponse {
  searchTime: number;
  duplicateCount: number;
  student?: Student;
  students?: Student[]; // For handling multiple students (duplicates)
  success: boolean;
  searchTimeFormatted: string;
  warning: string | null;
  message: string;
}

@Component({
  selector: 'app-student-report',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-report.html',
  styleUrl: './student-report.css'
})
export class StudentReport implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private destroy$ = new Subject<void>();
  
  // Data
  students: Student[] = [];
  classes: string[] = ['Class1', 'Class2', 'Class3', 'Class4', 'Class5'];
  selectedClass: string = '';
  searchId: string = '';
  searchResult: Student | null = null;
  duplicateStudents: Student[] = []; // Store duplicate students if found
  duplicateCount: number = 0; // Count of duplicate records
  
  // Pagination
  currentPage: number = 0;
  pageSize: number = 10;
  totalItems: number = 0;
  totalPages: number = 0;
  
  // Loading states
  isLoading: boolean = false;
  isSearching: boolean = false;
  isExporting: boolean = false;
  
  // Messages
  errorMessage: string = '';
  successMessage: string = '';
  warningMessage: string = '';
  
  // Search properties
  searchTime: string = '';

  ngOnInit() {
    this.loadAllStudents();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Load all students
  loadAllStudents() {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.warningMessage = '';
    
    let url = `http://localhost:8080/api/students/report?page=${this.currentPage}&size=${this.pageSize}`;
    
    if (this.selectedClass) {
      url += `&className=${this.selectedClass}`;
    }
    
    this.http.get<ReportResponse>(url).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response) => {
        this.students = response.students;
        this.currentPage = response.currentPage;
        this.totalItems = response.totalItems;
        this.totalPages = response.totalPages;
        this.isLoading = false;
        
        if (this.students.length > 0) {
          this.successMessage = `Loaded ${this.students.length} students`;
        }
      },
      error: (error) => {
        this.errorMessage = 'Failed to load student data';
        this.isLoading = false;
        console.error('Error loading report:', error);
      }
    });
  }

  // Search by Student ID
  searchById() {
    // Basic validation
    if (!this.searchId || this.searchId.trim() === '') {
      this.errorMessage = 'Please enter a Student ID';
      return;
    }
    
    // Backend-compatible validation
    const trimmedId = this.searchId.trim();
    
    // Check if it contains only digits
    if (!/^\d+$/.test(trimmedId)) {
      this.errorMessage = 'Student ID must contain only numbers (0-9)';
      return;
    }
    
    // Check if it's a valid positive number
    try {
      const idNum = parseInt(trimmedId, 10);
      if (isNaN(idNum) || idNum <= 0) {
        this.errorMessage = 'Student ID must be a positive number';
        return;
      }
    } catch (error) {
      this.errorMessage = 'Invalid Student ID format';
      return;
    }
    
    // Set loading state
    this.isSearching = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.warningMessage = '';
    this.searchResult = null;
    this.duplicateStudents = [];
    this.duplicateCount = 0;
    this.searchTime = '';
    
    // Make HTTP request to search endpoint
    const url = `http://localhost:8080/api/students/search/${trimmedId}`;
    
    this.http.get<SearchResponse>(url)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.isSearching = false;
          
          if (response.success && response.student) {
            this.searchResult = response.student;
            this.searchTime = response.searchTimeFormatted || '';
            
            // Handle duplicate records warning
            if (response.warning) {
              this.warningMessage = response.warning;
              this.duplicateCount = response.duplicateCount || 0;
              
              // If there are duplicate students in the response, store them
              if (response.students && response.students.length > 1) {
                this.duplicateStudents = response.students;
              }
            } else {
              this.successMessage = response.message || 'Student found successfully!';
            }
          } else {
            this.errorMessage = response.message || 'Student not found';
          }
        },
        error: (error: HttpErrorResponse) => {
          this.isSearching = false;
          
          if (error.status === 404) {
            this.errorMessage = `Student with ID ${trimmedId} not found`;
          } else if (error.status === 400) {
            this.errorMessage = 'Invalid Student ID format';
          } else {
            this.errorMessage = `Error searching for student: ${error.message}`;
          }
          console.error('Search error:', error);
        }
      });
  }

  // Helper method to parse student ID
  parseStudentId(id: string | null | undefined): number | null {
    if (!id) return null;
    const parsed = parseInt(id, 10);
    return isNaN(parsed) ? null : parsed;
  }

  // Add this method for display
  getParsedSearchId(): string {
    if (!this.searchId) return 'No ID entered';
    const parsed = parseInt(this.searchId, 10);
    return isNaN(parsed) ? 'Invalid number' : parsed.toString();
  }
  
  clearSearch() {
    this.searchId = '';
    this.searchResult = null;
    this.duplicateStudents = [];
    this.duplicateCount = 0;
    this.searchTime = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.warningMessage = '';
  }
  
  // Clear class filter
  clearClassFilter() {
    this.selectedClass = '';
    this.currentPage = 0;
    this.clearSearch();
    this.loadAllStudents();
  }
  
  onClassChange() {
    this.currentPage = 0;
    this.clearSearch();
    this.loadAllStudents();
  }
  
  onPageSizeChange() {
    this.currentPage = 0;
    this.clearSearch();
    this.loadAllStudents();
  }
  
  goToPage(page: number) {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.clearSearch();
      this.loadAllStudents();
    }
  }
  
  exportToCsv() {
    this.isExporting = true;
    this.errorMessage = '';
    
    this.http.get('http://localhost:8080/api/students/export-csv', {
      responseType: 'blob'
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `students_export.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.isExporting = false;
        this.successMessage = 'CSV exported successfully!';
      },
      error: (error) => {
        this.errorMessage = 'Failed to export CSV';
        this.isExporting = false;
        console.error('Error exporting CSV:', error);
      }
    });
  }
  
  exportToExcel() {
    this.isExporting = true;
    this.errorMessage = '';
    
    this.http.get('http://localhost:8080/api/students/export-excel', {
      responseType: 'blob'
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `students_export.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.isExporting = false;
        this.successMessage = 'Excel exported successfully!';
      },
      error: (error) => {
        this.errorMessage = 'Failed to export Excel';
        this.isExporting = false;
        console.error('Error exporting Excel:', error);
      }
    });
  }
  
  exportToPdf() {
    this.isExporting = true;
    this.errorMessage = '';
    
    this.http.get('http://localhost:8080/api/students/export-pdf', {
      responseType: 'blob'
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `students_export.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.isExporting = false;
        this.successMessage = 'PDF exported successfully!';
      },
      error: (error) => {
        this.errorMessage = 'Failed to export PDF';
        this.isExporting = false;
        console.error('Error exporting PDF:', error);
      }
    });
  }
  
  getPageNumbers(): number[] {
    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(0, this.currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(this.totalPages - 1, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(0, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    return pages;
  }
  
  getDisplayStart(): number {
    if (this.totalItems === 0) return 0;
    return (this.currentPage * this.pageSize) + 1;
  }
  
  getDisplayEnd(): number {
    if (this.totalItems === 0) return 0;
    return Math.min((this.currentPage + 1) * this.pageSize, this.totalItems);
  }
  
  clearError() {
    this.errorMessage = '';
  }
  
  clearSuccess() {
    this.successMessage = '';
  }
  
  clearWarning() {
    this.warningMessage = '';
  }
  
  // Get score styling
  getScoreClass(score: number): string {
    if (score >= 95) return 'score-95-100';
    if (score >= 85) return 'score-85-94';
    if (score >= 75) return 'score-75-84';
    if (score >= 65) return 'score-65-74';
    return 'score-0-64';
  }
  
  // Get class badge styling
  getClassBadgeClass(className: string): string {
    return `class-${className}`;
  }
  
  // Format date for display (optional enhancement)
  formatDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  }
}