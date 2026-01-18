// data-processing.ts - UPDATED VERSION
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpEventType } from '@angular/common/http';

interface ProcessResponse {
  message: string;
  csvFilePath: string;
  processingTime?: number;
  recordsProcessed?: number;
}

@Component({
  selector: 'app-data-processing',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './data-processing.html',
  styleUrl: './data-processing.css'
})
export class DataProcessing {
  private http = inject(HttpClient);
  
  selectedFile: File | null = null;
  isProcessing: boolean = false;
  errorMessage: string = '';
  progress: number = 0;
  
  // Timing and results
  processingTime: number = 0;
  recordsProcessed: number = 0;
  csvFilePath: string = '';
  processingComplete: boolean = false;

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
      this.errorMessage = '';
      this.processingComplete = false;
      this.processingTime = 0;
      this.recordsProcessed = 0;
      this.csvFilePath = '';
      this.progress = 0;
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatTime(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    const seconds = (ms / 1000).toFixed(2);
    return `${seconds}s`;
  }

  processExcel() {
    if (!this.selectedFile) {
      this.errorMessage = 'Please select an Excel file';
      return;
    }

    this.isProcessing = true;
    this.errorMessage = '';
    this.processingComplete = false;
    this.processingTime = 0;
    this.recordsProcessed = 0;
    this.csvFilePath = '';
    this.progress = 0;

    const startTime = Date.now();
    const formData = new FormData();
    formData.append('file', this.selectedFile);

    this.http.post<ProcessResponse>('http://localhost:8080/api/students/excel-to-csv', formData, {
      reportProgress: true,
      observe: 'events'
    })
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.progress = Math.round(100 * event.loaded / event.total);
          } else if (event.type === HttpEventType.Response) {
            const endTime = Date.now();
            this.processingTime = endTime - startTime;
            this.isProcessing = false;
            this.progress = 100;
            
            const response = event.body;
            if (response) {
              this.processingComplete = true;
              this.csvFilePath = response.csvFilePath;
              this.recordsProcessed = response.recordsProcessed || 0;
              
              // If server doesn't provide time, use our calculated time
              if (response.processingTime) {
                this.processingTime = response.processingTime;
              }
            } else {
              this.errorMessage = 'Invalid response from server';
            }
          }
        },
        error: (error) => {
          this.isProcessing = false;
          this.progress = 0;
          this.errorMessage = error.error?.error || 'Error processing Excel file';
          console.error('Processing error:', error);
        }
      });
  }
}