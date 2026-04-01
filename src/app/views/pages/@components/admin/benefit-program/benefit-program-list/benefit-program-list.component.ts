// benefit-program-list.component.ts

import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgForOf, NgIf } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { HttpClient } from "@angular/common/http";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import {
    BenefitProgramControllerService,
    BenefitProgramDto,
    GetPagedBenefitProgramQuery,
    PageBenefitProgramDto
} from "@services/gen";
import {
    NgbPagination,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle
} from "@ng-bootstrap/ng-bootstrap";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { LangService } from "../../../../../../@services/lang.service";
import { environment } from "@env/environment";

interface ExportColumn {
    key: string;
    label: string;
    selected: boolean;
}

@Component({
    selector: "app-benefit-program-list",
    standalone: true,
    imports: [
        FormsModule,
        NgForOf,
        NgIf,
        NgClass,
        RouterLink,
        RouterLinkActive,
        TranslatePipe,
        BtnSpinnerComponent,
        CardComponent,
        CardContentComponent,
        NgbPagination,
        NgbDropdown,
        NgbDropdownMenu,
        NgbDropdownToggle,
        DatePipe,
    ],
    templateUrl: "./benefit-program-list.component.html",
    styleUrl: "./benefit-program-list.component.scss",
})
export class BenefitProgramListComponent implements OnInit {
    page: PageBenefitProgramDto;
    currentPage = 1;
    pageSizes: number[] = [10, 20, 30];
    pageSize = 10;
    isLoading: boolean = false;
    filterStatus: boolean | null = null;
    filterSearch: string = "";

    // Export modal properties
    showExportModal: boolean = false;
    exportFormat: string = 'csv';
    isExporting: boolean = false;
    isAllSelected: boolean = true;

    availableColumns: ExportColumn[] = [
        { key: 'titleBm', label: 'admin.benefitProgram.list.col2', selected: true },
        { key: 'categoryName', label: 'admin.benefitProgram.list.col3', selected: true },
        { key: 'vendorName', label: 'admin.benefitProgram.list.col4', selected: true },
        { key: 'effectiveStartDate', label: 'admin.benefitProgram.list.col5', selected: true },
        { key: 'effectiveEndDate', label: 'admin.benefitProgram.list.col6', selected: true },
        { key: 'status', label: 'admin.benefitProgram.list.col7', selected: true }
    ];

    constructor(
        private http: HttpClient,
        private bpService: BenefitProgramControllerService,
        private router: Router,
        private sa: SweetAlertService,
        public langService: LangService,
    ) {}

    ngOnInit() {
        this.getPage();
    }

    get currentLangCode(): string {
        return this.langService.getLang() || 'en';
    }

    onSearch() {
        if (this.isLoading) {
            return;
        }
        this.currentPage = 1;
        this.getPage();
    }

    onReset() {
        this.filterSearch = "";
        this.filterStatus = null;
        this.getPage();
    }

    getPage() {
        this.isLoading = true;

        const command = {
            pageRequest: {
                page: this.currentPage - 1,
                size: this.pageSize,
                orders: [{ property: "id", direction: "ASC" }],
            },
            filter: {
                search: this.filterSearch,
                status: this.filterStatus,
            },
        } as GetPagedBenefitProgramQuery;

        this.bpService.getPagedBenefitProgramPost(command).subscribe(
            (res) => {
                this.page = res;
                this.isLoading = false;
            },
            (error) => {
                this.isLoading = false;
            },
        );
    }

    view(data: BenefitProgramDto) {
        this.router.navigateByUrl("/admin/benefit-program/edit?id=" + data.id);
    }

    onPageSizeChange() {
        this.currentPage = 1;
        this.getPage();
    }

    onDelete(data: BenefitProgramDto) {
        this.sa.confirmAction("delete").then((result) => {
            if (result.isConfirmed) {
                this.bpService.deleteBenefitProgramPost(data.id).subscribe(
                    (res) => {
                        this.sa.successMessage("delete");
                        this.getPage();
                    },
                    (error) => {
                        this.sa.errorMessage("delete", error?.error?.message);
                    },
                );
            }
        });
    }

    fallbackImage = "assets/images/logo/MyWIRA.png";

    handleImgError(event: Event): void {
        const target = event.target as HTMLImageElement;

        if (target.src.indexOf(this.fallbackImage) === -1) {
            target.src = this.fallbackImage;
        }
    }

    // Export modal functions
    openExportModal(format: string): void {
        this.exportFormat = format;
        this.showExportModal = true;
    }

    closeExportModal(): void {
        this.showExportModal = false;
    }

    onSelectAll(): void {
        this.isAllSelected = !this.isAllSelected;
        this.availableColumns.forEach(col => col.selected = this.isAllSelected);
    }

    toggleColumnSelection(column: ExportColumn): void {
        column.selected = !column.selected;
        this.isAllSelected = this.availableColumns.every(col => col.selected);
    }

    hasSelectedColumns(): boolean {
        return this.availableColumns.some(col => col.selected);
    }

    onExport(): void {
        this.isExporting = true;
        const selectedColumns = this.availableColumns.filter(c => c.selected).map(c => c.key);

        const payload = {
            search: this.filterSearch,
            selectedColumns: selectedColumns
        };

        // Kita bina URL guna environment (Ikut Firdaus)
        // tapi guna path yang sama macam dalam service (Ikut Syed)
        const endpoint = this.exportFormat === 'csv'
            ? '/benefitProgram/exportBenefitProgramCsv'
            : '/benefitProgram/exportBenefitProgramPdf';

        const url = `${environment.apiUrl}${endpoint}`;

        // Guna HttpClient secara direct supaya responseType: 'blob' berfungsi 100%
        this.http.post(url, payload, {
            responseType: 'blob',
            observe: 'response'
        }).subscribe({
            next: (response) => {
                // Settle ralat parsing sebab responseType 'blob' dihormati
                this.downloadFile(response.body as Blob, response.headers);
                this.isExporting = false;
                this.closeExportModal();
                this.sa.successMessage("download");
            },
            error: (err) => {
                this.isExporting = false;
                this.sa.errorMessage("download", "Ralat memproses fail.");
            }
        });
    }

    private downloadFile(blob: Blob, headers: any): void {
        if (!blob) return;

        let filename = `Benefit_Program_Export.${this.exportFormat}`;
        const contentDisposition = headers.get('Content-Disposition');

        if (contentDisposition) {
            const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(contentDisposition);
            if (matches?.[1]) {
                filename = matches[1].replace(/['"]/g, '');
            }
        }

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        window.URL.revokeObjectURL(url);
    }
}