import { Component, OnInit, OnDestroy, Input } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbPagination } from '@ng-bootstrap/ng-bootstrap';
import { Subject, takeUntil, finalize, debounceTime, distinctUntilChanged } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';

import { CardComponent } from '../../../../@shared/card/card/card.component';
import { CardContentComponent } from '../../../../@shared/card/card-content/card-content.component';
import { CardHeaderComponent } from '../../../../@shared/card/card-header/card-header.component';
import { SpinnerComponent } from '../../../../@shared/spinner/spinner.component';
import { BtnSpinnerComponent } from '../../../../@shared/btn-spinner/btn-spinner.component';

import { BenefitProgramControllerService } from '../../../../../../@services/gen/api/benefitProgramController.service';
import {
  GetPagedVoucherDownloadInfoQuery,
  PageVoucherDownloadInfoDto,
  VoucherDownloadInfoDto,
} from '../../../../../../@services/gen';
import { SweetAlertService } from '../../../../../../@services/sweet-alert.service';

@Component({
  selector: 'app-benefit-program-voucher-downloads',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    DatePipe,
    NgbPagination,
    TranslatePipe,
    CardComponent,
    CardContentComponent,
    CardHeaderComponent,
    SpinnerComponent,
    BtnSpinnerComponent,
  ],
  templateUrl: './benefit-program-voucher-downloads.component.html',
  styleUrl: './benefit-program-voucher-downloads.component.scss',
})
export class BenefitProgramVoucherDownloadsComponent implements OnInit, OnDestroy {
  @Input() benefitProgramId: number | null = null;
  filterForm: FormGroup;
  page: PageVoucherDownloadInfoDto | null = null;
  benefitProgramTitle: string = '';
  
  currentPage = 1;
  pageSize = 10;
  pageSizes = [10, 20, 30, 50];
  
  isLoading = false;
  isSearching = false;
  hasError = false;
  errorMessage = '';
  
  sortProperty = 'issuedAt';
  sortDirection: 'ASC' | 'DESC' = 'DESC';
  
  readonly StatusEnum = VoucherDownloadInfoDto.StatusEnum;
  readonly Math = Math;
  
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private benefitProgramService: BenefitProgramControllerService,
    private alertService: SweetAlertService
  ) {
    this.initializeFilterForm();
  }

  ngOnInit(): void {
    if (this.benefitProgramId) {
      this.loadVoucherDownloads();
    } else {
      this.handleMissingProgramId();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeFilterForm(): void {
    this.filterForm = this.fb.group({
      status: [null],
      searchTerm: [''],
      dateFrom: [null],
      dateTo: [null],
    });
  }


  private handleMissingProgramId(): void {
    this.hasError = true;
    this.errorMessage = 'Benefit Program ID is required';
  }

  loadVoucherDownloads(): void {
    if (!this.benefitProgramId) {
      return;
    }

    this.isLoading = true;
    this.hasError = false;

    const query: GetPagedVoucherDownloadInfoQuery = {
      benefitProgramId: this.benefitProgramId,
      status: this.filterForm.get('status')?.value || undefined,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [
          {
            property: this.sortProperty,
            direction: this.sortDirection,
          },
        ],
      },
    };

    this.benefitProgramService
      .getPagedVoucherDownloadInfoPost(query)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.isLoading = false;
          this.isSearching = false;
        })
      )
      .subscribe({
        next: (response: PageVoucherDownloadInfoDto) => {
          this.page = response;
          if (response.content && response.content.length > 0) {
            this.benefitProgramTitle = response.content[0].benefitProgramTitle || '';
          }
        },
        error: (error) => {
          this.hasError = true;
          this.errorMessage = error?.error?.message || 'Failed to load voucher downloads';
        },
      });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadVoucherDownloads();
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.loadVoucherDownloads();
  }

  onSort(property: string): void {
    if (this.sortProperty === property) {
      this.sortDirection = this.sortDirection === 'ASC' ? 'DESC' : 'ASC';
    } else {
      this.sortProperty = property;
      this.sortDirection = 'DESC';
    }
    this.loadVoucherDownloads();
  }

  onResetFilters(): void {
    this.filterForm.reset({
      status: null,
      searchTerm: '',
      dateFrom: null,
      dateTo: null,
    });
    this.currentPage = 1;
    this.loadVoucherDownloads();
  }

  onSearch(): void {
    this.currentPage = 1;
    this.isSearching = true;
    this.loadVoucherDownloads();
  }

  onRetry(): void {
    this.loadVoucherDownloads();
  }

  onBack(): void {
    this.router.navigate(['/admin/benefit-program']);
  }

  getSortIcon(property: string): string {
    if (this.sortProperty !== property) {
      return 'bx bx-sort';
    }
    return this.sortDirection === 'ASC' ? 'bx bx-sort-up' : 'bx bx-sort-down';
  }

  get hasActiveFilters(): boolean {
    return !!(
      this.filterForm.get('status')?.value ||
      this.filterForm.get('searchTerm')?.value ||
      this.filterForm.get('dateFrom')?.value ||
      this.filterForm.get('dateTo')?.value
    );
  }

  get isEmpty(): boolean {
    return !this.page?.content || this.page.content.length === 0;
  }

  getStatusBadgeClass(status: string | undefined): string {
    switch (status) {
      case this.StatusEnum.Downloaded:
        return 'bg-info';
      case this.StatusEnum.Redeemed:
        return 'bg-success';
      default:
        return 'bg-secondary';
    }
  }

  getExpiryStatusClass(item: VoucherDownloadInfoDto): string {
    if (item.expired) {
      return 'text-danger';
    }
    return 'text-muted';
  }
}
