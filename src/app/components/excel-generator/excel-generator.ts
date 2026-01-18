// excel-generator.ts - UPDATED with correct specifications
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface ExcelGenerationResponse {
  success?: boolean;
  message: string;
  filePath: string;
  fileName?: string;
  records: string;
  generationTime?: number;
  error?: string;
}

@Component({
  selector: 'app-excel-generator',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './excel-generator.html',
  styleUrl: './excel-generator.css'
})
export class ExcelGenerator {
  private http = inject(HttpClient);
  
  numberOfRecords: number = 5;
  minRecords: number = 1;
  maxRecords: number = 1000000;
  isGenerating: boolean = false;
  errorMessage: string = '';
  
  // Results
  generationComplete: boolean = false;
  generationTime: number = 0;
  generatedFilePath: string = '';
  generatedFileName: string = '';
  recordsGenerated: number = 0;
  
  // Data specifications
  dataSpecs = {
    studentId: { start: 1, description: 'Numeric incremental by one' },
    firstName: { min: 3, max: 8, description: 'Random alphabet characters' },
    lastName: { min: 3, max: 8, description: 'Random alphabet characters' },
    dob: { start: '2000-01-01', end: '2010-12-31', description: 'Random date of birth' },
    class: { options: ['Class1', 'Class2', 'Class3', 'Class4', 'Class5'], description: 'Random class name' },
    score: { min: 55, max: 75, description: 'Random number' }
  };

  formatTime(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    const seconds = (ms / 1000).toFixed(2);
    return `${seconds}s`;
  }

  formatNumber(num: number): string {
    return num.toLocaleString('en-US');
  }

  generateExcel() {
    if (this.numberOfRecords < this.minRecords || this.numberOfRecords > this.maxRecords) {
      this.errorMessage = `Please enter a number between ${this.formatNumber(this.minRecords)} and ${this.formatNumber(this.maxRecords)}`;
      return;
    }

    this.isGenerating = true;
    this.errorMessage = '';
    this.generationComplete = false;
    this.generationTime = 0;
    this.generatedFilePath = '';
    this.generatedFileName = '';
    this.recordsGenerated = 0;

    const requestBody = { numberOfRecords: this.numberOfRecords };

    this.http.post<ExcelGenerationResponse>(
      'http://localhost:8080/api/students/generate-excel',
      requestBody
    ).subscribe({
      next: (response) => {
        this.isGenerating = false;
        
        if (response && !response.error) {
          this.generationComplete = true;
          this.generatedFilePath = response.filePath;
          this.generatedFileName = response.fileName || 'students.xlsx';
          this.recordsGenerated = parseInt(response.records, 10) || this.numberOfRecords;
          this.generationTime = response.generationTime || 0;
          
          console.log('Generation successful:', response);
        } else {
          this.errorMessage = response?.error || 'Unknown error occurred';
          console.error('Server error:', response);
        }
      },
      error: (error) => {
        this.isGenerating = false;
        
        if (error.status === 0) {
          this.errorMessage = 'Cannot connect to server. Please make sure the backend is running on http://localhost:8080';
        } else if (error.status === 400) {
          this.errorMessage = error.error?.error || 'Invalid request. Please check the number of records.';
        } else if (error.status === 500) {
          this.errorMessage = error.error?.error || 'Server error occurred while generating Excel file.';
        } else {
          this.errorMessage = error.error?.error || 'Error generating Excel file';
        }
        
        console.error('Generation error:', error);
      }
    });
  }

  incrementRecords() {
    if (this.numberOfRecords < this.maxRecords) {
      const step = this.getStepSize();
      this.numberOfRecords = Math.min(this.numberOfRecords + step, this.maxRecords);
    }
  }

  decrementRecords() {
    if (this.numberOfRecords > this.minRecords) {
      const step = this.getStepSize();
      this.numberOfRecords = Math.max(this.numberOfRecords - step, this.minRecords);
    }
  }

  getStepSize(): number {
    if (this.numberOfRecords >= 100000) return 10000;
    if (this.numberOfRecords >= 10000) return 1000;
    if (this.numberOfRecords >= 1000) return 100;
    return 1;
  }

  setRecords(value: number) {
    const num = Math.min(Math.max(value, this.minRecords), this.maxRecords);
    this.numberOfRecords = num;
  }

  calculateFileSize(records: number): string {
    // Approximate calculation: each record ~200 bytes in Excel
    // 6 columns * ~30 bytes each + Excel overhead
    const approxBytes = records * 200;
    
    if (approxBytes < 1024) return `${approxBytes} bytes`;
    if (approxBytes < 1024 * 1024) {
      return `${(approxBytes / 1024).toFixed(2)} KB`;
    }
    if (approxBytes < 1024 * 1024 * 1024) {
      return `${(approxBytes / (1024 * 1024)).toFixed(2)} MB`;
    }
    return `${(approxBytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  
  // Get the end student ID
  getEndStudentId(): number {
    return this.numberOfRecords; // Starting from 1
  }
}