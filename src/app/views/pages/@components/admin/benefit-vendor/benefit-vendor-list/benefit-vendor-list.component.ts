import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';

import { BenefitProgramControllerService } from "@gen/api/benefitProgramController.service";
// Kalau masih merah, cuba buang .service tu:
// import { BenefitProgramControllerService } from "@gen/api/benefitProgramController";
import { SweetAlertService } from '../../../../../../@services/sweet-alert.service';
import { TranslatePipe } from "@ngx-translate/core";
import { CardComponent } from '../../../../@shared/card/card/card.component';
import { CardContentComponent } from '../../../../@shared/card/card-content/card-content.component';
import { environment } from "@env/environment";

interface Vendor {
    id?: number;
    name?: string;
    description?: string;
    link?: string;
    createdAt?: Date;
}

interface ExportColumn {
    key: string;
    label: string;
    selected: boolean;
}

@Component({
    selector: 'app-benefit-vendor-list',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        NgbModule,
        RouterModule,
        TranslatePipe,
        CardComponent,
        CardContentComponent,
    ],
    templateUrl: './benefit-vendor-list.component.html',
    styleUrls: ['./benefit-vendor-list.component.scss']
})
export class BenefitVendorListComponent implements OnInit {

    vendorList: Vendor[] = [];
    searchKeyword: string = '';

    page: number = 0;
    totalElements: number = 0;
    isLoading: boolean = false;

    pageSize: number = 10;
    pageSizes: number[] = [10, 20, 30];

    currentPage: number = 1;

    resultStart: number = 0;
    resultEnd: number = 0;

    // Export modal properties
    showExportModal: boolean = false;
    exportFormat: string = 'csv';
    isExporting: boolean = false;
    isAllSelected: boolean = true;

    availableColumns: ExportColumn[] = [
        { key: 'name', label: 'admin.vendor.list.columnName', selected: true },
        { key: 'description', label: 'admin.vendor.list.columnDescription', selected: true },
        { key: 'createdAt', label: 'admin.vendor.list.columnCreated', selected: true }
    ];

    constructor(
        private http: HttpClient,
        private bpService: BenefitProgramControllerService,
        private alertService: SweetAlertService,
        private router: Router,
        private route: ActivatedRoute,
    ) {}

    ngOnInit(): void {
        this.loadData();
    }

    loadData() {
        this.isLoading = true;

        this.page = this.currentPage - 1;

        const query: any = {
            page: this.page,
            size: this.pageSize,
            search: this.searchKeyword
        };

        this.bpService.getPagedVendorPost(query).subscribe(res => {
            this.vendorList = (res as any).content || [];
            this.totalElements = (res as any).totalElements || 0;
            this.isLoading = false;

            this.updateResultSummary();
        }, error => {
            this.isLoading = false;
        });
    }

    onSearch() {
        this.currentPage = 1;
        this.loadData();
    }

    openAdd() {
        this.router.navigate(['../add'], { relativeTo: this.route });
    }

    deleteVendor(id: number) {
        this.alertService.confirmAction('delete').then(res => {
            if(res.isConfirmed) {
                this.bpService.deleteVendorPost(id).subscribe(() => {
                    this.alertService.successMessage('delete', 'Deleted successfully');
                    this.loadData();
                }, () => this.alertService.errorMessage('delete', 'Cannot delete. Likely in use.'));
            }
        });
    }

    getPage() {
        this.loadData();
    }

    onPageSizeChange() {
        this.currentPage = 1;
        this.loadData();
    }

    resetSearch() {
        this.searchKeyword = '';
        this.currentPage = 1;
        this.loadData();
    }

    updateResultSummary() {
        if (this.totalElements === 0) {
            this.resultStart = 0;
            this.resultEnd = 0;
            return;
        }

        this.resultStart = (this.currentPage - 1) * this.pageSize + 1;

        const calculatedEnd = this.currentPage * this.pageSize;
        this.resultEnd = calculatedEnd > this.totalElements
            ? this.totalElements
            : calculatedEnd;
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
            search: this.searchKeyword,
            selectedColumns: selectedColumns
        };

        // TUKAR: Guna /benefitProgram sebab semua endpoint ada dalam BenefitProgramController
        const endpoint = this.exportFormat === 'csv'
            ? '/benefitProgram/exportBenefitVendorCsv'  // ← TUKAR INI
            : '/benefitProgram/exportBenefitVendorPdf';  // ← TUKAR INI

        const url = `${environment.apiUrl}${endpoint}`;

        this.http.post(url, payload, {
            responseType: 'blob',
            observe: 'response'
        }).subscribe({
            next: (response) => {
                this.downloadFile(response.body as Blob, response.headers);
                this.isExporting = false;
                this.closeExportModal();
                this.alertService.successMessage("download");
            },
            error: (err) => {
                this.isExporting = false;
                this.alertService.errorMessage("download", "Ralat memproses fail.");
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