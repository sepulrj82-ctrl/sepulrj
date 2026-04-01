import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbAlertModule, NgbProgressbarModule } from '@ng-bootstrap/ng-bootstrap';
import { MigrationControllerService } from '../../../../../../@services/gen/api/migrationController.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-lcms-sync',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, NgbAlertModule, NgbProgressbarModule],
  templateUrl: './lcms-sync.component.html',
  styleUrl: './lcms-sync.component.scss'
})
export class LcmsSyncComponent {
  syncForm: FormGroup;
  isLoading = false;
  syncResults: any[] = [];
  showResults = false;
  currentProgress = 0;
  totalItems = 0;

  constructor(
    private fb: FormBuilder,
    private migrationService: MigrationControllerService
  ) {
    this.syncForm = this.fb.group({
      militaryNumbers: ['', [Validators.required]]
    });
  }

  get militaryNumbersArray(): string[] {
    const value = this.syncForm.get('militaryNumbers')?.value || '';
    return value.split('\n')
      .map((num: string) => num.trim())
      .filter((num: string) => num.length > 0);
  }

  async syncContributors() {
    if (this.syncForm.invalid) {
      Swal.fire({
        icon: 'warning',
        title: 'Validation Error',
        text: 'Please fill in all required fields'
      });
      return;
    }

    const militaryNumbers = this.militaryNumbersArray;
    
    if (militaryNumbers.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Data',
        text: 'Please enter at least one military number'
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Sync LCMS Contributors',
      text: `Are you sure you want to sync ${militaryNumbers.length} military number(s) one by one?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, sync now!'
    });

    if (!result.isConfirmed) return;

    this.isLoading = true;
    this.syncResults = [];
    this.showResults = true;
    this.currentProgress = 0;
    this.totalItems = militaryNumbers.length;

    for (let i = 0; i < militaryNumbers.length; i++) {
      const militaryNo = militaryNumbers[i];
      this.currentProgress = i + 1;

      try {
        const result = await this.migrationService.syncLcmsContributorByMilitaryNoPost([militaryNo]).toPromise();
        
        this.syncResults.push({
          militaryNo,
          status: 'success',
          message: 'Sync completed successfully',
          data: result
        });

      } catch (error: any) {
        this.syncResults.push({
          militaryNo,
          status: 'error',
          message: error.message || 'Sync failed',
          error: error
        });
      }

      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const successCount = this.syncResults.filter(r => r.status === 'success').length;
    const errorCount = this.syncResults.filter(r => r.status === 'error').length;

    if (errorCount === 0) {
      Swal.fire({
        icon: 'success',
        title: 'Sync Completed',
        text: `Successfully synced ${successCount} contributor(s). No errors found.`
      });
    } else {
      Swal.fire({
        icon: 'warning',
        title: 'Sync Completed with Errors',
        text: `Synced ${successCount} contributor(s), ${errorCount} failed. Check results for details.`
      });
    }

    this.isLoading = false;
  }

  clearResults() {
    this.syncResults = [];
    this.showResults = false;
  }

  resetForm() {
    this.syncForm.reset({
      militaryNumbers: ''
    });
    this.clearResults();
  }

  getResultIcon(status: string): string {
    return status === 'success' ? 'bx bx-check-circle text-success' : 'bx bx-x-circle text-danger';
  }

  getSuccessCount(): number {
    return this.syncResults.filter(r => r.status === 'success').length;
  }

  getErrorCount(): number {
    return this.syncResults.filter(r => r.status === 'error').length;
  }

  getSuccessfulMilitaryNumbers(): string[] {
    return this.syncResults
      .filter(r => r.status === 'success')
      .map(r => r.militaryNo);
  }

  getFailedMilitaryNumbers(): string[] {
    return this.syncResults
      .filter(r => r.status === 'error')
      .map(r => r.militaryNo);
  }

  getProgressPercentage(): number {
    return this.totalItems > 0 ? Math.round((this.currentProgress / this.totalItems) * 100) : 0;
  }
}