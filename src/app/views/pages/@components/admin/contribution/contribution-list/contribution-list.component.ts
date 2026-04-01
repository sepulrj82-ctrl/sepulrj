import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  DatePipe,
  NgClass,
  NgForOf,
  NgIf,
  TitleCasePipe,
} from "@angular/common";
import { Router } from "@angular/router";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "@views/pages/@shared/card/card/card.component";
import { CardContentComponent } from "@views/pages/@shared/card/card-content/card-content.component";
import {
  ColumnOptionDto,
  Contribution,
  ContributionControllerService,
  FaqDto,
  GetPagedAdminContributionQuery,
  GetPagedAdminWithdrawalQuery,
  GetPagedFaqQuery,
  PageContribution,
} from "@services/gen";
import {
  NgbDropdown,
  NgbDropdownMenu,
  NgbDropdownToggle,
  NgbModal,
  NgbPagination,
  NgbTooltipModule,
} from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "@views/pages/@shared/spinner/spinner.component";
import { SweetAlertService } from "@services/sweet-alert.service";
import { LangService } from "@services/lang.service";
import Swal from "sweetalert2";
import ContributionTypeEnum = Contribution.ContributionTypeEnum;
import EClientPlatformEnum = GetPagedAdminContributionQuery.ClientPlatformEnum;
import { ExportColumnModalComponent } from "@views/pages/@shared/export-column-modal/export-column-modal.component";
import { ExcelDownloadService } from "@services/excel-download.service";

@Component({
  selector: "app-admin-contribution-list",
  standalone: true,
  imports: [
    FormsModule,
    NgForOf,
    NgClass,
    TranslatePipe,
    BtnSpinnerComponent,
    CardComponent,
    CardContentComponent,
    NgbPagination,
    SpinnerComponent,
    DatePipe,
    NgIf,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle,
    NgbTooltipModule,
    TitleCasePipe,
  ],
  templateUrl: "./contribution-list.component.html",
  styleUrl: "./contribution-list.component.scss",
})
export class ContributionListComponent implements OnInit {
  page: PageContribution; // Store all data from API
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  isLoading: boolean = false;
  userDto: any;
  filterSearch: string = "";
  filterStatus: string = "";
  filterLcmsStatus: string = "";
  filterType: string = "";
  filterPlatform: string = "";
  filterStartDate: string = "";
  filterEndDate: string = "";
  resubmittingMap: { [uuid: string]: boolean } = {};

  constructor(
    private router: Router,
    private sa: SweetAlertService,
    protected langService: LangService,
    private modalService: NgbModal,
    private cc: ContributionControllerService,
    private translate: TranslateService,
    private excelDownloadService: ExcelDownloadService,
    private sweetAlertService: SweetAlertService,
  ) {}

  ngOnInit() {
    this.getPage();
  }

  get resultStart(): number {
    if (!this.page || this.page.totalElements === 0) {
      return 0;
    }
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get resultEnd(): number {
    if (!this.page || this.page.totalElements === 0) {
      return 0;
    }
    const end = this.currentPage * this.pageSize;
    return Math.min(end, this.page.totalElements);
  }

  onSearch() {
    if (this.isLoading) {
      return;
    }

    this.getPage();
  }

  onReset() {
    this.filterSearch = "";
    this.filterStatus = "";
    this.filterLcmsStatus = "";
    this.filterType = "";
    this.filterPlatform = "";
    this.filterStartDate = "";
    this.filterEndDate = "";
    this.getPage();
  }

  getCommand() {
    return {
      filter: this.filterSearch ? this.filterSearch : null,
      contributionStatus: this.filterStatus ? this.filterStatus : null,
      lcmsStatus: this.filterLcmsStatus ? this.filterLcmsStatus : null,
      contributionType: this.filterType ? this.filterType : null,
      clientPlatform: this.filterPlatform ? this.filterPlatform : null,
      startDate: this.filterStartDate
        ? new Date(`${this.filterStartDate}T00:00:00`).toISOString()
        : undefined,
      endDate: this.filterEndDate
        ? new Date(`${this.filterEndDate}T23:59:59`).toISOString()
        : undefined,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
      },
    } as GetPagedAdminContributionQuery;
  }

  getPage() {
    this.isLoading = true;

    const command = this.getCommand();

    this.cc
      .getPagedAdminContributionPost(
        command,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.page = res;
          console.log(this.page);
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
        },
      );
  }

  view(data) {
    this.router.navigateByUrl("/admin/contribution/detail?uuid=" + data.uuid);
  }

  onPageSizeChange() {
    this.currentPage = 1;
    this.getPage();
  }

  onDelete(data: FaqDto) {}

  resubmit(data: Contribution) {
    const uuid = data?.uuid || data?.id; // Adjust if your ID key is different
    if (!uuid) return;

    this.resubmittingMap[uuid] = true;

    const command = {
      contributionUuid: data.uuid,
    };

    this.cc
      .reSubmitContributionPost(
        command,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.resubmittingMap[uuid] = false;
          this.sa.successMessage("update");
        },
        (error) => {
          this.resubmittingMap[uuid] = false;
          this.sa.errorMessage("update");
        },
      );
  }

  getDisplayStatus(item: any) {
    switch (item.contributionStatus) {
      case "DRAFTED":
        return "contribution.listing.status.draft";
      case "SUBMITTED":
        return "contribution.listing.status.submitted";
      case "IN_PROCESS":
        return "contribution.listing.status.pending";
      case "REJECTED":
        return "contribution.listing.status.fail";
      case "SUCCESS":
        return "contribution.listing.status.success";
      case undefined:
      case null:
      case "":
        return "contribution.listing.status.pending";
      default:
        return "contribution.listing.status.pending";
    }
  }

  getBadgeClass(item: any): string {
    switch (item.contributionStatus) {
      case "DRAFTED":
      case "SUBMITTED":
        return "mw-color-info";
      case "IN_PROGRESS":
        return "bg-warning text-white";
      case "SUCCESS":
        return "mw-color-success";
      case "REJECTED":
        return "mw-color-danger";
      default:
        return "bg-warning text-white";
    }
  }

  getDisplayStatusLcms(item: any): string {
    switch (item) {
      case "ACCEPTED":
        return "admin.contribution.statusLCMS.accepted";
      case "APPROVED":
        return "admin.contribution.statusLCMS.accepted";
      case "REJECTED":
        return "admin.contribution.statusLCMS.rejected";
      case "REQUEST":
      case "REQUESTED":
      case "PROCESSING":
        return "admin.contribution.statusLCMS.requested";
      default:
        return "admin.contribution.statusLCMS.unknown"; // fallback/generic
    }
  }

  getTooltipStatusLcms(item: any): string {
    switch (item) {
      case "ACCEPTED":
        return "admin.contribution.statusLCMS.acceptedTooltip";
      case "APPROVED":
        return "admin.contribution.statusLCMS.acceptedTooltip";
      case "REJECTED":
        return "admin.contribution.statusLCMS.rejectedTooltip";
      case "REQUEST":
      case "REQUESTED":
        return "admin.contribution.statusLCMS.requestedTooltip";
      case "PROCESSING":
        return "admin.contribution.statusLCMS.processingTooltip";
      default:
        return "admin.contribution.statusLCMS.unknownTooltip"; // fallback/generic
    }
  }

  getBadgeClassLcms(item: any): string {
    switch (item) {
      case "ACCEPTED":
      case "APPROVED":
        return "mw-color-success";
      case "REQUEST":
      case "REQUESTED":
        return "mw-color-info";
      case "PROCESSING":
        return "bg-warning text-white";
      case "REJECTED":
        return "mw-color-danger";
      default:
        return "mw-color-danger"; // fallback
    }
  }

  getContributionTypeString(contributionType: ContributionTypeEnum): string {
    switch (contributionType) {
      case ContributionTypeEnum.Tca:
        return "TCA";
      case ContributionTypeEnum.Voluntary:
        return "SUKARELA";
      default:
        return "TIDAK DIKETAHUI";
    }
  }

  confirmResubmit(data: Contribution) {
    // Keys for translation, based on your ng-template
    const titleKey = "admin.contribution.list.confirmTitle";
    const textKey = "admin.contribution.list.confirmResubmitMessage";
    const confirmBtnKey = "admin.contribution.list.yesResubmit";
    const cancelBtnKey = "admin.contribution.list.cancel";

    this.translate
      .get([titleKey, textKey, confirmBtnKey, cancelBtnKey])
      .subscribe((translations) => {
        Swal.fire({
          title: translations[titleKey],
          text: translations[textKey],
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: translations[confirmBtnKey],
          cancelButtonText: translations[cancelBtnKey],
          reverseButtons: true,
          customClass: {
            confirmButton: "btn btn-primary ms-2",
            cancelButton: "btn btn-light ms-2",
          },
          buttonsStyling: false,
        }).then((result) => {
          if (result.isConfirmed) {
            this.resubmit(data);
          }
        });
      });
  }

  exportCsv(): void {
    if (this.isLoading || this.page.empty) {
      return;
    }

    const command = this.getCommand();

    const apiUrl = "/contribution/exportContributionCsv"; // ✅ new API endpoint
    const filename = "Contribution_List.csv"; // ✅ include extension

    this.isLoading = true;

    this.excelDownloadService
      .downloadFileCSV(apiUrl, command) // ✅ new method
      .subscribe({
        next: (blob) => {
          this.excelDownloadService.triggerDownload(blob, filename); // reuse
          this.isLoading = false;
        },
        error: () => {
          this.sweetAlertService.errorMessage("download");
          this.isLoading = false;
        },
      });
  }

  protected readonly GetPagedAdminWithdrawalQuery =
    GetPagedAdminWithdrawalQuery;
  protected readonly EClientPlatformEnum = EClientPlatformEnum;
}
