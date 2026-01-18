// student-report.ts - UPDATED with better error handling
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
  success: boolean;
  student?: Student;
  message: string;
  error?: string;
  searchTime?: number;
  searchTimeFormatted?: string;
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
  
  // Pagination
  currentPage: number = 0;
  pageSize: number = 10;
  totalItems: number = 0;
  totalPages: number = 0;
  
  // Loading states
  isLoading: boolean = false;
  isSearching: boolean = false;
  isExporting: boolean = false;
  
  // Error
  errorMessage: string = '';
  
  // Search properties
  showSearchResults: boolean = false;
  searchTime: string = '';

  ngOnInit() {
    this.loadReport();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadReport() {
    this.isLoading = true;
    this.errorMessage = '';
    this.showSearchResults = false;
    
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
      },
      error: (error) => {
        this.errorMessage = 'Failed to load student data';
        this.isLoading = false;
        console.error('Error loading report:', error);
      }
    });
  }
  
  // Search by ID only (Database search)
  searchById() {
    console.log('Search button clicked, searchId:', this.searchId);
    
    if (!this.searchId || this.searchId.trim() === '') {
      this.errorMessage = 'Please enter a Student ID';
      return;
    }
    
    const id = parseInt(this.searchId.trim(), 10);
    if (isNaN(id) || id < 1) {
      this.errorMessage = 'Please enter a valid numeric Student ID';
      return;
    }
    
    this.isSearching = true;
    this.errorMessage = '';
    this.searchTime = '';
    console.log('Sending request to API for ID:', id);
    
    // Make the API call
    this.http.get<SearchResponse>(`http://localhost:8080/api/students/search/${id}`).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response) => {
        console.log('API Response received:', response);
        
        this.isSearching = false;
        
        if (response.success && response.student) {
          // Student found
          this.searchResult = response.student;
          this.showSearchResults = true;
          
          // Capture search time
          if (response.searchTimeFormatted) {
            this.searchTime = response.searchTimeFormatted;
          }
          console.log('Student found:', this.searchResult);
        } else {
          // Student not found
          this.searchResult = null;
          this.showSearchResults = true;
          this.errorMessage = response.message || `Student ID ${this.searchId} not found`;
          console.log('Student not found:', response.message);
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Search API Error:', error);
        console.error('Error status:', error.status);
        console.error('Error message:', error.message);
        console.error('Error details:', error.error);
        
        this.isSearching = false;
        this.searchResult = null;
        
        if (error.status === 404) {
          this.errorMessage = `Student with ID ${this.searchId} not found`;
          this.showSearchResults = true;
        } else if (error.status === 400) {
          this.errorMessage = error.error?.message || 'Invalid Student ID';
          this.showSearchResults = true;
        } else if (error.status === 0) {
          this.errorMessage = 'Cannot connect to server. Please check if the backend is running.';
        } else {
          this.errorMessage = `Error searching for student: ${error.message}`;
        }
      }
    });
  }
  
  // Clear search
  clearSearch() {
    this.searchId = '';
    this.searchResult = null;
    this.showSearchResults = false;
    this.errorMessage = '';
    this.searchTime = '';
  }
  
  onClassChange() {
    this.currentPage = 0;
    this.clearSearch(); // Clear search when changing class
    this.loadReport();
  }
  
  goToPage(page: number) {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadReport();
    }
  }
  
  exportToCsv() {
    this.isExporting = true;
    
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
}