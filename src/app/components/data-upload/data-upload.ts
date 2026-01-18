// data-upload.ts - UPDATED VERSION
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpEventType } from '@angular/common/http';

interface UploadResponse {
  message: string;
  recordsInserted: string;
  uploadTime?: number;
}

@Component({
  selector: 'app-data-upload',
  imports: [CommonModule],
  templateUrl: './data-upload.html',
  styleUrl: './data-upload.css',
})
export class DataUpload {
  private http = inject(HttpClient);
  
  selectedFile: File | null = null;
  isUploading: boolean = false;
  errorMessage: string = '';
  progress: number = 0;
  
  // Timing and results
  uploadTime: number = 0;
  recordsUploaded: number = 0;
  uploadComplete: boolean = false;

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
      this.errorMessage = '';
      this.uploadComplete = false;
      this.uploadTime = 0;
      this.recordsUploaded = 0;
    }
  }

  formatTime(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    const seconds = (ms / 1000).toFixed(2);
    return `${seconds}s`;
  }

  uploadToDatabase() {
    if (!this.selectedFile) {
      this.errorMessage = 'Please select a CSV file';
      return;
    }

    this.isUploading = true;
    this.errorMessage = '';
    this.uploadComplete = false;
    this.uploadTime = 0;
    this.progress = 0;

    const startTime = Date.now();
    const formData = new FormData();
    formData.append('file', this.selectedFile);

    this.http.post<UploadResponse>(
      'http://localhost:8080/api/students/upload-csv', 
      formData,
      {
        reportProgress: true,
        observe: 'events'
      }
    ).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.progress = Math.round(100 * event.loaded / event.total);
        } else if (event.type === HttpEventType.Response) {
          const endTime = Date.now();
          this.uploadTime = endTime - startTime;
          this.isUploading = false;
          
          const response = event.body;
          if (response) {
            this.uploadComplete = true;
            this.recordsUploaded = parseInt(response.recordsInserted, 10);
            
            // If server provides time, use it
            if (response.uploadTime) {
              this.uploadTime = response.uploadTime;
            }
          } else {
            this.errorMessage = 'Invalid response from server';
          }
        }
      },
      error: (error) => {
        this.isUploading = false;
        this.progress = 0;
        this.errorMessage = error.error?.error || 'Error uploading to database';
        console.error('Upload error:', error);
      }
    });
  }
}