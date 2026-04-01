import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-super-admin',
  standalone: true,
  imports: [CommonModule, RouterModule, NgbNavModule],
  templateUrl: './super-admin.component.html',
  styleUrl: './super-admin.component.scss'
})
export class SuperAdminComponent {
  activeTab = 'lcms-sync';

  navigationItems = [
    {
      id: 'lcms-sync',
      label: 'LCMS Sync',
      icon: 'bx bx-sync',
      route: '/admin/super-admin/lcms-sync'
    }
  ];
}