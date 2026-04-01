import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminDashboardService {

  constructor() { }

  getAdminStats(): Observable<{ active: number, inactive: number }> {
    // Mock data for active/inactive admins
    return of({ active: 10, inactive: 2 });
  }

  getContributorStats(): Observable<{ active: number, inactive: number }> {
    // Mock data for active/inactive contributors
    return of({ active: 50, inactive: 15 });
  }

  getWithdrawalStats(): Observable<{ total: number, approved: number, rejected: number, pending: number }> {
    // Mock data for withdrawal submissions
    return of({ total: 150, approved: 100, rejected: 20, pending: 30 });
  }

  getInquiryStats(): Observable<{ new: number, inProgress: number, resolved: number }> {
    // Mock data for inquiry submissions
    return of({ new: 5, inProgress: 8, resolved: 45 });
  }

  getLastLoginUsers(): Observable<any[]> {
    // Mock data for last 10 login users
    return of([
      { username: 'user1', militaryNo: 'M12345', fullName: 'John Doe', loginDateTime: '2025-07-07 10:00:00' },
      { username: 'user2', militaryNo: 'M67890', fullName: 'Jane Smith', loginDateTime: '2025-07-07 09:45:00' },
      { username: 'user3', militaryNo: 'M11223', fullName: 'Peter Jones', loginDateTime: '2025-07-07 09:30:00' },
      { username: 'user4', militaryNo: 'M44556', fullName: 'Alice Brown', loginDateTime: '2025-07-07 09:15:00' },
      { username: 'user5', militaryNo: 'M77889', fullName: 'Bob White', loginDateTime: '2025-07-07 09:00:00' },
      { username: 'user6', militaryNo: 'M99001', fullName: 'Charlie Green', loginDateTime: '2025-07-07 08:45:00' },
      { username: 'user7', militaryNo: 'M22334', fullName: 'Diana Prince', loginDateTime: '2025-07-07 08:30:00' },
      { username: 'user8', militaryNo: 'M55667', fullName: 'Eve Black', loginDateTime: '2025-07-07 08:15:00' },
      { username: 'user9', militaryNo: 'M88990', fullName: 'Frank Red', loginDateTime: '2025-07-07 08:00:00' },
      { username: 'user10', militaryNo: 'M10101', fullName: 'Grace Blue', loginDateTime: '2025-07-07 07:45:00' },
    ]);
  }

  getLatestInquiries(): Observable<any[]> {
    // Mock data for latest 5 inquiries
    return of([
      { ticketNo: 'INQ001', subject: 'Login Issue', from: 'user1@example.com', date: '2025-07-07', status: 'NEW' },
      { ticketNo: 'INQ002', subject: 'Withdrawal Query', from: 'user2@example.com', date: '2025-07-06', status: 'IN_PROGRESS' },
      { ticketNo: 'INQ003', subject: 'Profile Update', from: 'user3@example.com', date: '2025-07-06', status: 'RESOLVED' },
      { ticketNo: 'INQ004', subject: 'Contribution Details', from: 'user4@example.com', date: '2025-07-05', status: 'NEW' },
      { ticketNo: 'INQ005', subject: 'Account Deactivation', from: 'user5@example.com', date: '2025-07-05', status: 'IN_PROGRESS' },
    ]);
  }

  getRecentRegisteredUsers(): Observable<any[]> {
    // Mock data for recent registered users
    return of([
      { username: 'newUser1', fullName: 'New User One', registrationDate: '2025-07-07' },
      { username: 'newUser2', fullName: 'New User Two', registrationDate: '2025-07-06' },
      { username: 'newUser3', fullName: 'New User Three', registrationDate: '2025-07-06' },
      { username: 'newUser4', fullName: 'New User Four', registrationDate: '2025-07-05' },
      { username: 'newUser5', fullName: 'New User Five', registrationDate: '2025-07-05' },
    ]);
  }
}
