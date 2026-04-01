import {Component, OnInit} from "@angular/core";
import {FormsModule} from "@angular/forms";
import {DatePipe, NgForOf} from "@angular/common";
import {NgbDropdownModule, NgbPagination,} from "@ng-bootstrap/ng-bootstrap";
import {BtnSpinnerComponent} from "../../../@shared/btn-spinner/btn-spinner.component";
import {SpinnerComponent} from "../../../@shared/spinner/spinner.component";
import {CardComponent} from "../../../@shared/card/card/card.component";
import {CardContentComponent} from "../../../@shared/card/card-content/card-content.component";
import {TranslatePipe} from "@ngx-translate/core";
import {PageUserActivityLog} from "../../../../../@services/gen";
import {UserActivityLogControllerService} from "../../../../../@services/gen/api/userActivityLogController.service";
import {BtnProcessComponent} from "@views/pages/@shared/btn-process/btn-process.component";
import {ExcelDownloadService} from "@services/excel-download.service";
import {SweetAlertService} from "@services/sweet-alert.service";

@Component({
    selector: "app-user-activities",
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
        BtnProcessComponent,
    ],
    templateUrl: "./user-activities.component.html",
    styleUrl: "./user-activities.component.scss",
})
export class UserActivitiesComponent implements OnInit {
    page: PageUserActivityLog;
    currentPage = 1;
    pageSizes: number[] = [10, 20, 30];
    pageSize = 10;
    isLoading: boolean = false;
    filterUserId: string = "";
    private exportingCsv: boolean = false;

    constructor(
        private activityService: UserActivityLogControllerService,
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

    getPage() {
        this.isLoading = true;

        this.activityService.getAllActivitiesGet(
            this.filterUserId || undefined,
            this.currentPage - 1,
            this.pageSize
        ).subscribe(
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
        this.filterUserId = "";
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

    isExporting(): boolean {
        return this.exportingCsv;
    }

    exportCsv(): void {
        if (this.exportingCsv || !this.page || this.page.empty) {
            return;
        }

        const command = {
            filterUserId: this.filterUserId || null,
            pageRequest: {
                page: 0,
                size: this.pageSize,
            },
        };

        const apiUrl = "/admin/exportUserActivityLogCsv";
        const filename = "User_Activity_Log.csv";

        this.exportingCsv = true;

        this.excelDownloadService
            .downloadFileCSV(apiUrl, command)
            .subscribe({
                next: (blob) => {
                    this.excelDownloadService.triggerDownload(blob, filename);
                    this.exportingCsv = false;
                },
                error: (err) => {
                    this.sweetAlertService.errorMessage("download");
                    this.exportingCsv = false;
                },
            });
    }
}