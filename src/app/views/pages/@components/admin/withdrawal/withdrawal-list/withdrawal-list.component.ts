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
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import {
  FaqDto,
  GetPagedFaqQuery,
  GetPagedWithdrawalQuery,
  PageWithdrawal,
  Withdrawal,
  WithdrawalController2Service,
  WithdrawalHistory,
} from "@services/gen";
import {
  NgbModal,
  NgbDropdownModule,
  NgbPagination,
  NgbNav,
  NgbNavItem,
  NgbNavLink,
  NgbNavContent,
} from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import { SweetAlertService } from "@services/sweet-alert.service";
import Swal from "sweetalert2";
import { LangService } from "@services/lang.service";
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;
import EClientPlatformEnum = GetPagedWithdrawalQuery.EClientPlatformEnum;
import { ExcelDownloadService } from "@services/excel-download.service";

@Component({
  selector: "app-admin-withdrawal-list",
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
    NgbDropdownModule,
    SpinnerComponent,
    DatePipe,
    NgIf,
    TitleCasePipe,
    NgbNav,
    NgbNavItem,
    NgbNavLink,
    NgbNavContent,
  ],
  templateUrl: "./withdrawal-list.component.html",
  styleUrl: "./withdrawal-list.component.scss",
})
export class WithdrawalListComponent implements OnInit {
  page: PageWithdrawal; // Store all data from APIa
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  isLoading: boolean = false;
  userDto: any;
  filterSearch: string = "";
  filterType: string = "";
  filterStatus: string = "";
  filterPlatform: string = "";
  filterStartDate: string = "";
  filterEndDate: string = "";

  resubmittingMap: { [uuid: string]: boolean } = {};

  constructor(
    private router: Router,
    private sa: SweetAlertService,
    protected langService: LangService,
    private modalService: NgbModal,
    private translate: TranslateService,
    private withdrawalController2Service: WithdrawalController2Service,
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
    this.filterType = "";
    this.filterStatus = "";
    this.filterPlatform = "";
    this.filterStartDate = "";
    this.filterEndDate = "";
    this.getPage();
  }

  getCommand(): GetPagedWithdrawalQuery {
    return {
      filter: !this.filterSearch ? null : this.filterSearch,
      withdrawalType: !this.filterType ? null : this.filterType,
      withdrawalStatus: !this.filterStatus ? null : this.filterStatus,
      eClientPlatform: !this.filterPlatform ? null : this.filterPlatform,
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
    } as GetPagedWithdrawalQuery;
  }

  getPage() {
    this.isLoading = true;

    const command = this.getCommand();

    this.withdrawalController2Service
      .getPagedAdminWithdrawalPost(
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
    this.router.navigateByUrl("/admin/withdrawal/detail?uuid=" + data.uuid);
  }

  onPageSizeChange() {
    this.currentPage = 1;
    this.getPage();
  }

  onDelete(data: FaqDto) {}

  resubmit(data: Withdrawal) {
    const uuid = data?.uuid || data?.id; // Adjust if your ID key is different
    if (!uuid) return;

    this.resubmittingMap[uuid] = true;

    const command = {
      withdrawalUuid: data.uuid,
    };

    this.withdrawalController2Service
      .reSubmitWithdrawalPost(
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
    const withdrawalStatus = item.withdrawalStatus;
    if (withdrawalStatus) {
      if (withdrawalStatus === "PAID") {
        return "dashboard.status.paid";
      } else if (withdrawalStatus === "SUCCESS") {
        return "dashboard.status.success";
      } else if (withdrawalStatus === "SUBMITTED") {
        return "dashboard.status.inProcess";
      } else if (withdrawalStatus === "REJECTED") {
        return "dashboard.status.rejected";
      } else {
        return "dashboard.status.inProcess"; // generic status
      }
    } else {
      return "dashboard.status.inProcess"; // generic status
    }
  }

  getBadgeClass(item: any): string {
    if (item.withdrawalStatus) {
      if (item.withdrawalStatus === "PAID") {
        return "bg-primary";
      } else if (item.withdrawalStatus === "SUCCESS") {
        return "bg-success";
      } else if (item.withdrawalStatus === "REJECTED") {
        return "bg-danger";
      } else {
        return "bg-warning text-dark";
      }
    } else {
      return "bg-warning text-dark";
    }
  }

  getDisplayStatusLcms(item: any): string {
    switch (item) {
      case "APPROVED":
        return "dashboard.statusLcms.approved";
      case "SUBMITTED":
        return "dashboard.statusLcms.submitting";
      case "PAID":
        return "dashboard.statusLcms.paid";
      case "REJECTED":
        return "dashboard.statusLcms.rejected";
      case "REQUESTED":
        return "dashboard.statusLcms.requested";
      case "CANCELLED":
        return "dashboard.statusLcms.cancelled";
      case "REMOVED":
        return "dashboard.statusLcms.removed";
      case "IN_PROGRESS":
        return "dashboard.statusLcms.inProcess";
      case "PROCESSING":
        return "dashboard.statusLcms.processing";
      default:
        return "-"; // fallback/generic
    }
  }

  getBadgeClassLcms(item: any): string {
    switch (item) {
      case "PAID":
        return "bg-primary";
      case "APPROVED":
        return "bg-success";
      case "SUBMITTED":
        return "bg-warning text-dark";
      case "IN_PROGRESS":
        return "bg-info text-white";
      case "PROCESSING":
        return "bg-warning text-dark"; // fallback
      case "REQUESTED":
        return "bg-secondary text-white";
      case "REJECTED":
      case "CANCELLED":
      case "REMOVED":
        return "bg-danger";
      default:
        return ""; // fallback
    }
  }

  getWithdrawalTypeString(withdrawalType: EwithdrawalTypeEnum): string {
    switch (withdrawalType) {
      case EwithdrawalTypeEnum.Hajj:
        return "Haji";
      case EwithdrawalTypeEnum.Death:
        return "Kematian";
      case EwithdrawalTypeEnum.Disability:
        return "Hilang Upaya";
      case EwithdrawalTypeEnum.Housing:
        return "Perumahan";
      case EwithdrawalTypeEnum.Education:
        return "Pendidikan";
      case EwithdrawalTypeEnum.Voluntary:
        return "Sukarela";
      case EwithdrawalTypeEnum.FiftyYear:
        return "Umur 50 Tahun";
      case EwithdrawalTypeEnum.Eos:
        return "Tamat Perkhidmatan";
      case EwithdrawalTypeEnum.Dormant:
        return "Tidak Aktif (Dormant)";
      case EwithdrawalTypeEnum.Program:
        return "Program Khas";
      // Add here for other types in your enum
      default:
        return "Jenis Pengeluaran Tidak Diketahui";
    }
  }

  confirmResubmit(data: Withdrawal) {
    const titleKey = "admin.withdrawal.list.confirmTitle";
    const textKey = "admin.withdrawal.list.confirmResubmitMessage";
    const confirmBtnKey = "admin.withdrawal.list.yesResubmit";
    const cancelBtnKey = "admin.withdrawal.list.cancel";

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

    const apiUrl = "/withdrawal2/exportWithdrawalCsv"; // ✅ new API endpoint
    const filename = "Withdrawal_List.csv"; // ✅ include extension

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

  protected readonly GetPagedWithdrawalQuery = GetPagedWithdrawalQuery;
  protected readonly EClientPlatformEnum = EClientPlatformEnum;
}
