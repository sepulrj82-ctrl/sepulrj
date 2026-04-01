import {Component, OnInit} from "@angular/core";
import {FormsModule} from "@angular/forms";
import {DatePipe, DecimalPipe, NgClass, NgForOf, NgIf} from "@angular/common";
import {NgbDropdownModule, NgbModal, NgbPagination, NgbTooltip} from "@ng-bootstrap/ng-bootstrap";
import {TranslatePipe} from "@ngx-translate/core";
import {
    GetPagedProfileCompletionTaskQuery,
    PageProfileCompletionTaskDto,
    ProfileCompletionTaskDto,
    UserControllerService
} from "@services/gen";
import {Router} from "@angular/router";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";
import {CardComponent} from "@views/pages/@shared/card/card/card.component";
import {CardContentComponent} from "@views/pages/@shared/card/card-content/card-content.component";
import {getLocalDateString} from "@core/utils/date-utils";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import {ExcelDownloadService} from "@services/excel-download.service";
import {SweetAlertService} from "@services/sweet-alert.service";
import { ProfileCompletionDetailModalComponent } from "@views/pages/@shared/profile-completion-detail-modal/profile-completion-detail-modal.component";

@Component({
    selector: "app-profile-completion-list",
    standalone: true,
    imports: [
        FormsModule,
        NgForOf,
        NgbPagination,
        NgbDropdownModule,
        SpinnerComponent,
        CardComponent,
        CardContentComponent,
        TranslatePipe,
        NgClass,
        NgIf,
        DatePipe,
    DecimalPipe,
    BtnSpinnerComponent,
    NgbTooltip
    ],
    templateUrl: "./profile-completion-list.component.html",
    styleUrl: "./profile-completion-list.component.scss",
})
export class ProfileCompletionListComponent implements OnInit {
    today = getLocalDateString(new Date());
    firstDayOfMonth = getLocalDateString(new Date(new Date().getFullYear(), new Date().getMonth() - 2, 1));
    page: PageProfileCompletionTaskDto = {};
    currentPage = 1;
    pageSizes: number[] = [10, 20, 30];
    pageSize = 10;
    isLoading: boolean = false;
    isExporting: boolean = false;
    filterSearch: string = "";
    filterProcessStatus: string = "";
    filterStartDate: string = "";
    filterEndDate: string = "";
    filterDateField: "creationTime" | "verifiedDate" = "creationTime";
    sortProperty: "creationTime" | "verifiedDate" = "creationTime";
    sortDirection: "ASC" | "DESC" = "DESC";

    constructor(
        private userService: UserControllerService,
        private router: Router,
        private modalService: NgbModal,
        private excelDownloadService: ExcelDownloadService,
        private sweetAlertService: SweetAlertService
    ) {
    }

    ngOnInit() {
        this.filterStartDate = this.firstDayOfMonth;
        this.filterEndDate = this.today;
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

        const query: GetPagedProfileCompletionTaskQuery = {
            militaryNo: this.filterSearch || undefined,
            processStatus: this.filterProcessStatus ? this.filterProcessStatus as GetPagedProfileCompletionTaskQuery.ProcessStatusEnum : undefined,
            startDate: this.filterStartDate ? new Date(`${this.filterStartDate}T00:00:00`).toISOString() : undefined,
            endDate: this.filterEndDate ? new Date(`${this.filterEndDate}T23:59:59`).toISOString() : undefined,
            dateFilterField: this.filterDateField,
            pageRequest: {
                page: this.currentPage - 1,
                size: this.pageSize,
                orders: [{
                    property: this.sortProperty,
                    direction: this.sortDirection as any
                }]
            }
        };

        this.userService.getPagedProfileCompletionTaskPost(query).subscribe(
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
        if (this.isLoading) return;
        this.currentPage = 1;
        this.getPage();
    }

    onPageSizeChange() {
        this.currentPage = 1;
        this.getPage();
    }

    onReset() {
        this.filterSearch = "";
        this.filterProcessStatus = "";
        this.filterStartDate = this.firstDayOfMonth;
        this.filterEndDate = this.today;
        this.filterDateField = "creationTime";
        this.sortProperty = "creationTime";
        this.sortDirection = "DESC";
        this.currentPage = 1;
        this.getPage();
    }

    onSortChange(property: "creationTime" | "verifiedDate") {
        if (this.sortProperty === property) {
            this.sortDirection = this.sortDirection === "DESC" ? "ASC" : "DESC";
        } else {
            this.sortProperty = property;
            this.sortDirection = "DESC";
        }
        this.currentPage = 1;
        this.getPage();
    }

    getProcessStatusLabel(status?: string): string {
        switch (status) {
            case 'NEW':
                return 'admin.profileCompletionTask.list.processStatus.new';
            case 'IN_PROGRESS':
                return 'admin.profileCompletionTask.list.processStatus.inProgress';
            case 'COMPLETED':
                return 'admin.profileCompletionTask.list.processStatus.completed';
            default:
                return status || '-';
        }
    }

    getCommand(): any {
        return {
            militaryNo: this.filterSearch || null,
            processStatus: this.filterProcessStatus || null,
            startDate: this.filterStartDate ? new Date(`${this.filterStartDate}T00:00:00`).toISOString() : undefined,
            endDate: this.filterEndDate ? new Date(`${this.filterEndDate}T23:59:59`).toISOString() : undefined,
            dateFilterField: this.filterDateField,
            pageRequest: {
                page: 0,
                size: 200000
            }
        };
    }

    exportCsv(): void {
        if (this.isExporting || !this.page || this.page.totalElements === 0) {
            return;
        }

        const command = this.getCommand();
        const apiUrl = "/user/exportProfileCompletionTaskCsv";
        const filename = "ProfileCompletionTask_Export.csv";

        this.isExporting = true;

        this.excelDownloadService.downloadFileCSV(apiUrl, command).subscribe({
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

    viewDetail(task: ProfileCompletionTaskDto): void {
        const modalRef = this.modalService.open(ProfileCompletionDetailModalComponent, {
            size: 'xl',
            centered: true,
            scrollable: true
        });
        modalRef.componentInstance.task = task;
    }
}
