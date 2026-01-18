import { Component, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-navbar',
  imports: [CommonModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  @Input() activeTab: string = 'generation';
  @Output() tabChange = new EventEmitter<string>();

  tabs = [
    { id: 'generation', label: ' Data Generation' },
    { id: 'processing', label: ' Data Processing' },
    { id: 'upload', label: ' Data Upload' },
    { id: 'report', label: ' Student Report' } // Add this
  ];

  switchTab(tabId: string) {
    this.tabChange.emit(tabId);
  }
}