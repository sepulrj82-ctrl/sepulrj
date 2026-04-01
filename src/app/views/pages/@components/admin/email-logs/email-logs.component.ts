import {Component, OnInit} from "@angular/core";
import {FormsModule} from "@angular/forms";
import {DatePipe, NgClass, NgForOf, NgIf} from "@angular/common";
import {NgbPagination, NgbDropdownModule} from "@ng-bootstrap/ng-bootstrap";
import {BtnSpinnerComponent} from "../../../@shared/btn-spinner/btn-spinner.component";
import {SpinnerComponent} from "../../../@shared/spinner/spinner.component";
import {CardComponent} from "../../../@shared/card/card/card.component";
import {CardContentComponent} from "../../../@shared/card/card-content/card-content.component";
import {TranslatePipe} from "@ngx-translate/core";
import {PageEmailLogDto, GetPagedEmailLogsQuery, CustomPageRequest, SortOrder} from "../../../../../@services/gen";
import {AdminControllerService} from "../../../../../@services/gen/api/adminController.service";
import {BtnProcessComponent} from "@views/pages/@shared/btn-process/btn-process.component";
import {ExcelDownloadService} from "@services/excel-download.service";
import {SweetAlertService} from "@services/sweet-alert.service";

@Component({
    selector: "app-email-logs",
    standalone: true,
    imports: [
        FormsModule,
        NgForOf,
        NgbPagination,
        NgbDropdownModule,
        BtnSpinnerComponent,
        SpinnerComponent,
        CardComponent,
        CardContentComponent,
        TranslatePipe,
        DatePipe,
        NgClass,
        BtnProcessComponent,
    ],
    templateUrl: "./email-logs.component.html",
    styleUrl: "./email-logs.component.scss",
})
export class EmailLogsComponent implements OnInit {
    page: PageEmailLogDto;
    currentPage = 1;
    pageSizes: number[] = [10, 20, 30];
    pageSize = 10;
    isLoading: boolean = false;
    isExporting: boolean = false;
    filterEmailAddress: string = "";

    constructor(
        private adminService: AdminControllerService,
        private excelDownloadService: ExcelDownloadService,
        private sweetAlertService: SweetAlertService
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

    getDisplayStatus(item: any): string {
        const status = item.emailStatus;
        if (status) {
            if (status === "SUCCESS") {
                return "SUCCESS";
            } else if (status === "FAILED" || status === "FAIL") {
                return "FAILED";
            } else if (status === "PENDING") {
                return "PENDING";
            } else {
                return status;
            }
        }
        return "-";
    }

  getBadgeClass(item: any): string {
    const status = item.emailStatus;
    if (status) {
      if (status === "SUCCESS") {
        return "bg-success";
      } else if (status === "FAILED" || status === "FAIL") {
        return "bg-danger";
      } else if (status === "PENDING") {
        return "bg-warning text-dark";
      } else {
        return "bg-secondary";
      }
    }
    return "bg-secondary";
  }

    get resultEnd(): number {
        if (!this.page || this.page.totalElements === 0) {
            return 0;
        }
        const end = this.currentPage * this.pageSize;
        return Math.min(end, this.page.totalElements);
    }

    getPage() {
        this.isLoading = true;

        const sortOrder: SortOrder = {
            direction: SortOrder.DirectionEnum.Desc,
            property: 'creationTime',
            ignoreCase: false
        };

        const pageRequest: CustomPageRequest = {
            page: this.currentPage - 1,
            size: this.pageSize,
            orders: [sortOrder]
        };

        const query: GetPagedEmailLogsQuery = {
            pageRequest: pageRequest,
            emailAddress: this.filterEmailAddress || undefined
        };

        this.adminService.getEmailLogsPost(query).subscribe(
            (res) => {
                this.page = res;
                this.isLoading = false;
            },
            (error) => {
                this.isLoading = false;
            }
        );
    }

    onSearch() {
        if (this.isLoading) {
            return;
        }
        this.currentPage = 1;
        this.getPage();
    }

  onPageSizeChange() {
    this.currentPage = 1;
    this.getPage();
  }

    onReset() {
        this.filterEmailAddress = "";
        this.currentPage = 1;
        this.getPage();
    }

    selectedActivity: any = null;

  openDetails(activity: any) {
    this.selectedActivity = activity;
  }

    closeDetails() {
        this.selectedActivity = null;
    }

    exportCsv(): void {
        if (this.isExporting || !this.page || !this.page.content || this.page.content.length === 0) {
            return;
        }

        const command = {
            emailAddress: this.filterEmailAddress || undefined,
            pageRequest: {
                page: 0,
                size: this.pageSize
            }
        };

        const apiUrl = "/admin/exportEmailLogCsv";
        const filename = "Email_Log_Export.csv";

        this.isExporting = true;

        this.excelDownloadService
            .downloadFileCSV(apiUrl, command)
            .subscribe({
                next: (blob) => {
                    this.excelDownloadService.triggerDownload(blob, filename);
                    this.isExporting = false;
                },
                error: () => {
                    this.sweetAlertService.errorMessage("download");
                    this.isExporting = false;
                },
            });
    }
}