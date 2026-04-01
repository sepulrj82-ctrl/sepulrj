import {Component, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {AdminDashboardService} from '@services/admin-dashboard.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss'
})
export class AdminDashboardComponent implements OnInit {
  adminStats: { active: number, inactive: number } | null = null;
  contributorStats: { active: number, inactive: number } | null = null;
  withdrawalStats: { total: number, approved: number, rejected: number, pending: number } | null = null;
  inquiryStats: { new: number, inProgress: number, resolved: number } | null = null;
  lastLoginUsers: any[] | null = null;
  latestInquiries: any[] | null = null;
  recentRegisteredUsers: any[] | null = null;

  constructor(private adminDashboardService: AdminDashboardService) { }

  ngOnInit(): void {
    this.adminDashboardService.getAdminStats().subscribe(stats => {
      this.adminStats = stats;
    });

    this.adminDashboardService.getContributorStats().subscribe(stats => {
      this.contributorStats = stats;
    });

    this.adminDashboardService.getWithdrawalStats().subscribe(stats => {
      this.withdrawalStats = stats;
    });

    this.adminDashboardService.getInquiryStats().subscribe(stats => {
      this.inquiryStats = stats;
    });

    this.adminDashboardService.getLastLoginUsers().subscribe(users => {
      this.lastLoginUsers = users;
    });

    this.adminDashboardService.getLatestInquiries().subscribe(inquiries => {
      this.latestInquiries = inquiries;
    });

    this.adminDashboardService.getRecentRegisteredUsers().subscribe(users => {
      this.recentRegisteredUsers = users;
    });
  }
}
