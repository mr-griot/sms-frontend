import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ExcelGenerator } from './components/excel-generator/excel-generator';
import { DataProcessing } from './components/data-processing/data-processing';
import { DataUpload } from './components/data-upload/data-upload';
import { StudentReport } from './components/student-report/student-report'; // Add this
import { Navbar } from './components/navbar/navbar';
import { Footer } from './components/footer/footer';

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    RouterOutlet,
    ExcelGenerator,
    DataProcessing,
    DataUpload,
    StudentReport, // Add this
    Navbar,
    Footer
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class App {
  activeTab: string = 'generation';
}