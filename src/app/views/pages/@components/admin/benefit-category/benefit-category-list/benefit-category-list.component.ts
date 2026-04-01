import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgForOf, NgIf } from "@angular/common";
import { Router } from "@angular/router";
import { HttpClient } from "@angular/common/http";
import {
    BenefitProgramCategoryDto,
    BenefitProgramControllerService
} from "@services/gen";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import {
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle,
    NgbPagination,
    NgbTooltipModule,
} from "@ng-bootstrap/ng-bootstrap";
import { environment } from "@env/environment";

interface ExportColumn {
    key: string;
    label: string;
    selected: boolean;
}

@Component({
    selector: "app-benefit-category-list",
    standalone: true,
    imports: [
        FormsModule,
        NgForOf,
        TranslatePipe,
        BtnSpinnerComponent,
        CardComponent,
        CardContentComponent,
        DatePipe,
        NgIf,
        NgbDropdown,
        NgbDropdownMenu,
        NgbDropdownToggle,
        NgbTooltipModule,
        NgbPagination,
    ],
    templateUrl: "./benefit-category-list.component.html",
    styleUrl: "./benefit-category-list.component.scss",
})
export class BenefitCategoryListComponent implements OnInit {
    categories: BenefitProgramCategoryDto[] = [];
    filteredCategories: BenefitProgramCategoryDto[] = [];
    displayedCategories: BenefitProgramCategoryDto[] = [];

    isLoading: boolean = false;
    filterSearch: string = "";

    currentPage = 1;
    pageSize = 10;
    pageSizes: number[] = [10, 20, 30];

    // Export modal properties
    showExportModal: boolean = false;
    exportFormat: string = 'csv';
    isExporting: boolean = false;
    isAllSelected: boolean = true;

    availableColumns: ExportColumn[] = [
        { key: 'name', label: 'admin.benefitCategory.list.columnName', selected: true },
        { key: 'description', label: 'admin.benefitCategory.list.columnDescription', selected: true },
        { key: 'creationTime', label: 'admin.benefitCategory.list.columnCreated', selected: true }
    ];

    constructor(
        private http: HttpClient,
        private benefitProgramControllerService: BenefitProgramControllerService,
        private router: Router,
        private sweetAlertService: SweetAlertService,
        private tl: TranslateService,
    ) {}

    ngOnInit() {
        this.getCategories();
    }

    getCategories() {
        this.isLoading = true;
        this.benefitProgramControllerService
            .getBenefitProgramCategoryListGet()
            .subscribe({
                next: (res) => {
                    this.categories = Array.isArray(res) ? res : [];
                    this.onSearch();
                    this.isLoading = false;
                },
                error: (error) => {
                    this.isLoading = false;
                },
            });
    }

    onSearch() {
        if (!this.filterSearch.trim()) {
            this.filteredCategories = [...this.categories];
        } else {
            const searchTerm = this.filterSearch.toLowerCase().trim();
            this.filteredCategories = this.categories.filter(
                (category) =>
                    category.name?.toLowerCase().includes(searchTerm) ||
                    category.description?.toLowerCase().includes(searchTerm)
            );
        }

        this.currentPage = 1;
        this.updatePagedList();
    }

    onReset() {
        this.filterSearch = "";
        this.onSearch();
    }

    updatePagedList() {
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        this.displayedCategories = this.filteredCategories.slice(startIndex, endIndex);
    }

    onPageSizeChange() {
        this.currentPage = 1;
        this.updatePagedList();
    }

    edit(category: BenefitProgramCategoryDto) {
        this.router.navigateByUrl("/admin/benefit-category/edit?id=" + category.id);
    }

    create() {
        this.router.navigateByUrl("/admin/benefit-category/create");
    }

    onDelete(category: BenefitProgramCategoryDto) {
        this.sweetAlertService.confirmAction("delete").then((result) => {
            if (result.isConfirmed) {
                this.benefitProgramControllerService
                    .deleteBenefitProgramCategoryPost(category.id!)
                    .subscribe({
                        next: () => {
                            this.sweetAlertService.successMessage(
                                "delete",
                                this.tl.instant("admin.benefitCategory.list.deleteSuccess")
                            );
                            this.getCategories();
                        },
                        error: (error) => {
                            this.sweetAlertService.errorMessage(
                                "delete",
                                error?.error?.message
                            );
                        },
                    });
            }
        });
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

        // TUKAR: Guna /benefitProgram sebab semua endpoint ada dalam BenefitProgramController
        const endpoint = this.exportFormat === 'csv'
            ? '/benefitProgram/exportBenefitCategoryCsv'  // ← TUKAR INI
            : '/benefitProgram/exportBenefitCategoryPdf';  // ← TUKAR INI

        const url = `${environment.apiUrl}${endpoint}`;

        this.http.post(url, payload, {
            responseType: 'blob',
            observe: 'response'
        }).subscribe({
            next: (response) => {
                this.downloadFile(response.body as Blob, response.headers);
                this.isExporting = false;
                this.closeExportModal();
                this.sweetAlertService.successMessage("download");
            },
            error: (err) => {
                this.isExporting = false;
                this.sweetAlertService.errorMessage("download", "Ralat memproses fail.");
            }
        });
    }

    private downloadFile(blob: Blob, headers: any): void {
        if (!blob) return;

        let filename = `Export_${new Date().getTime()}.${this.exportFormat}`;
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
        document.body.appendChild(link); // Tambah ni sikit bagi stable kat browser
        link.click();

        // Cleanup
        setTimeout(() => {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        }, 100);
    }
}