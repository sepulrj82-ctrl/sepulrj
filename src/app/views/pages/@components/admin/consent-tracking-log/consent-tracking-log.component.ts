import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgForOf, NgIf } from "@angular/common";
import { NgbPagination, NgbDropdownModule } from "@ng-bootstrap/ng-bootstrap";
import { TranslatePipe } from "@ngx-translate/core";
import { HttpClient } from "@angular/common/http";



// Shared Components

import { BtnSpinnerComponent } from "../../../@shared/btn-spinner/btn-spinner.component";
import { SpinnerComponent } from "../../../@shared/spinner/spinner.component";
import { CardComponent } from "../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../@shared/card/card-content/card-content.component";



import {
    GetPagedUserConsentLogQuery,
    PageUserConsentLogDto,
} from "@services/gen";

import { UserControllerService } from "@services/gen/api/userController.service";
import { SweetAlertService } from "@services/sweet-alert.service";



@Component({
    selector: "app-consent-tracking-log",
    standalone: true,
    imports: [

        FormsModule,
        NgForOf,
        NgIf,
        NgbPagination,
        NgbDropdownModule,
        BtnSpinnerComponent,
        SpinnerComponent,
        CardComponent,
        CardContentComponent,
        TranslatePipe,
        DatePipe,
        NgClass,
    ],

    templateUrl: "./consent-tracking-log.component.html",
    styleUrl: "./consent-tracking-log.component.scss",

})

export class ConsentTrackingLogComponent implements OnInit {

    page: PageUserConsentLogDto;
    currentPage = 1;
    pageSizes: number[] = [10, 20, 30];
    pageSize = 10;
    isLoading: boolean = false;
    filter: string = "";
    filterStartDate: string = "";
    filterEndDate: string = "";
    filterPlatform: string | null = null;
    selectedActivity: any;
    sortProperty: "creationTime" = "creationTime";
    sortDirection: "ASC" | "DESC" = "DESC";



    platformOptions = [
        { value: null, label: "platformAll" },
        { value: "Web", label: "platformWeb" },
        { value: "Android", label: "platformAndroid" },
        { value: "Ios", label: "platformIos" }
    ];



// Export modal variables

    showExportModal: boolean = false;
    isAllSelected: boolean = true;
    showExportModalPdf: boolean = false;
    isExportingPdf: boolean = false;
    allColumnsSelected: boolean = true;



// Export columns - CHANGED TO USE TRANSLATION KEYS

    exportColumns = [
        { label: 'admin.consentLogs.exportMilitaryNo', key: 'militaryNo', selected: true },
        { label: 'admin.consentLogs.exportName', key: 'fullName', selected: true },
        { label: 'admin.consentLogs.exportConsentDate', key: 'creationTime', selected: true },
        { label: 'admin.consentLogs.exportPlatform', key: 'clientPlatform', selected: true },
        { label: 'admin.consentLogs.exportStatus', key: 'isChecked', selected: true }
    ];



    private readonly API_BASE = "http://localhost:9999/api/user";



    constructor(
        private userService: UserControllerService,
        private http: HttpClient,
        private sweetAlertService: SweetAlertService
    ) {}



    ngOnInit() {

        this.getPage();

    }



    get resultStart(): number {
        if (!this.page || this.page.totalElements === 0) return 0;
        return (this.currentPage - 1) * this.pageSize + 1;
    }



    get resultEnd(): number {
        if (!this.page || this.page.totalElements === 0) return 0;
        const end = this.currentPage * this.pageSize;
        return Math.min(end, this.page.totalElements);
    }



    getPage() {

        this.isLoading = true;



        const query: GetPagedUserConsentLogQuery = {
            filter: this.filter || undefined,
            startDate: this.filterStartDate
                ? new Date(`${this.filterStartDate}T00:00:00`).toISOString()
                : undefined,
            endDate: this.filterEndDate
                ? (() => {
                    const d = new Date(this.filterEndDate);
                    d.setDate(d.getDate() + 1);
                    d.setHours(0, 0, 0, 0);
                    return d.toISOString();
                })()
                : undefined,
            clientPlatform: this.filterPlatform || undefined,
            pageRequest: {
                page: this.currentPage - 1,
                size: this.pageSize,
                orders: [{
                    property: this.sortProperty,
                    direction: this.sortDirection as any
                }]
            }
        };



        this.userService.getPagedUserConsentLogPost(query).subscribe({

            next: (res) => {
                this.page = res;
                this.isLoading = false;
            },

            error: (error) => {
                console.error("Error fetching Consent logs:", error);
                this.isLoading = false;
            }

        });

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

        this.filter = "";
        this.filterStartDate = "";
        this.filterEndDate = "";
        this.filterPlatform = null;
        this.sortProperty = "creationTime";
        this.sortDirection = "DESC";
        this.currentPage = 1;
        this.getPage();

    }



    openDetails(activity: any) {

        this.selectedActivity = activity;

    }



    closeDetails() {

        this.selectedActivity = null;

    }



    onSortChange(property: "creationTime") {

        if (this.sortProperty === property) {

            this.sortDirection = this.sortDirection === "ASC" ? "DESC" : "ASC";

        } else {

            this.sortProperty = property;

            this.sortDirection = "DESC";

        }

        this.currentPage = 1;

        this.getPage();

    }



// ========== EXPORT METHODS ==========



    openExportModal() {

        this.showExportModal = true;

    }



    toggleAllSelection() {

        this.exportColumns.forEach(c => c.selected = this.isAllSelected);

    }



    checkIfAllSelected() {

        this.isAllSelected = this.exportColumns.every(c => c.selected);

    }



    confirmExport() {

        const selectedFields = this.exportColumns.filter(c => c.selected).map(c => c.key);

        if (selectedFields.length === 0) {

            this.sweetAlertService.errorMessage("warning", "Sila pilih sekurang-kurangnya satu ruangan.");

            return;

        }



        this.isLoading = true;

        const body = { selectedColumns: selectedFields };



        this.http.post(`${this.API_BASE}/consent-log/exportExcel`, body, {

            responseType: 'blob',

            observe: 'response'

        }).subscribe({

            next: (response) => {

                const blob = new Blob([response.body as Blob], {

                    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

                });



                const downloadUrl = window.URL.createObjectURL(blob);

                const link = document.createElement('a');

                link.href = downloadUrl;

                link.download = `ConsentLog_Export_${new Date().getTime()}.xlsx`;

                document.body.appendChild(link);

                link.click();

                document.body.removeChild(link);

                window.URL.revokeObjectURL(downloadUrl);



                this.isLoading = false;

                this.showExportModal = false;

                this.sweetAlertService.successMessage("download");

            },

            error: (err) => {

                console.error("Export Excel error:", err);

                this.isLoading = false;

                this.sweetAlertService.errorMessage("error", "Gagal mengeksport Excel.");

            }

        });

    }



    exportPdf(): void {

        if (this.isExportingPdf) return;



        const selectedKeys = this.exportColumns

            .filter(c => c.selected)

            .map(c => c.key);



        if (selectedKeys.length === 0) {

            this.sweetAlertService.errorMessage("warning", "Sila pilih sekurang-kurangnya satu ruangan.");

            return;

        }



        this.isExportingPdf = true;



        const payload = {

            selectedColumns: selectedKeys

        };



        this.http.post(

            `${this.API_BASE}/consent-log/exportPdf`,

            payload,

            { responseType: 'blob' }

        ).subscribe({

            next: (blob: any) => {

                const url = window.URL.createObjectURL(blob);

                const link = document.createElement('a');

                link.href = url;

                link.download = `ConsentLog_Export_${new Date().getTime()}.pdf`;

                link.click();

                window.URL.revokeObjectURL(url);



                this.isExportingPdf = false;

                this.showExportModalPdf = false;

                this.sweetAlertService.successMessage("download");

            },

            error: (err) => {

                console.error('Export PDF error:', err);

                this.isExportingPdf = false;

                this.sweetAlertService.errorMessage("error", "Gagal mengeksport PDF.");

            }

        });

    }



    toggleAllColumns(event: any) {

        this.allColumnsSelected = event.target.checked;

        this.exportColumns.forEach(c => c.selected = this.allColumnsSelected);

    }



    get hasSelectedColumns() {

        return this.exportColumns.some(c => c.selected);

    }

}