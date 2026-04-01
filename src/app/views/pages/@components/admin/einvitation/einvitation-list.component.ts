import {Component, OnInit} from '@angular/core';
import {RouterModule} from '@angular/router';
import {CommonModule, DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {NgbDropdownModule, NgbPaginationModule, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {TranslatePipe} from '@ngx-translate/core';
import {HttpClient} from '@angular/common/http';
import {EInvitationControllerService} from '@services/gen/api/eInvitationController.service';
import {EInvitationAdminListDto} from '@services/gen/model/eInvitationAdminListDto';
import {CardComponent} from "@views/pages/@shared/card/card/card.component";
import {CardContentComponent} from "@views/pages/@shared/card/card-content/card-content.component";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";
import {EInvitation, GetPagedEInvitationQuery} from "@services/gen";
import StatusEnum = EInvitation.StatusEnum;

@Component({
    selector: 'app-einvitation-list',
    templateUrl: './einvitation-list.component.html',
    styleUrls: ['./einvitation-list.component.scss'],
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, NgbDropdownModule, NgbPaginationModule, DatePipe, TranslatePipe, CardComponent, CardContentComponent, BtnSpinnerComponent, SpinnerComponent]
})
export class EInvitationListComponent implements OnInit {

    exportColumns = [
        { id: 'createdDate', labelKey: 'admin.einvitation.list.columnCreationTime', selected: true },
        { id: 'referenceNo', labelKey: 'admin.einvitation.list.columnReferenceNo', selected: true },
        { id: 'eventName', labelKey: 'admin.einvitation.list.columnEventName', selected: true },
        { id: 'requesterName', labelKey: 'admin.einvitation.list.columnName', selected: true },
        { id: 'position', labelKey: 'admin.einvitation.detail.position', selected: true },
        { id: 'militaryNo', labelKey: 'admin.einvitation.list.columnMilitaryNo', selected: true },
        { id: 'email', labelKey: 'admin.einvitation.detail.email', selected: true },
        { id: 'phoneNumber', labelKey: 'admin.einvitation.detail.phoneNo', selected: true },
        { id: 'startDate', labelKey: 'admin.einvitation.list.columnStartDate', selected: true },
        { id: 'endDate', labelKey: 'admin.einvitation.list.columnEndDate', selected: true },
        { id: 'status', labelKey: 'admin.einvitation.list.columnStatus', selected: true },
        { id: 'organizer', labelKey: 'admin.einvitation.list.columnOrganizer', selected: true }
    ];

    filteredStatusOptions = [
        {value: '', label: 'Semua Status'},
        {value: 'PENDING_APPROVER_1', label: 'Menunggu Kelulusan 1'},
        {value: 'PENDING_APPROVER_2', label: 'Menunggu Kelulusan 2'},
        {value: 'APPROVED', label: 'Diluluskan'},
        {value: 'COMPLETED', label: 'Selesai'},
        {value: 'REJECTED', label: 'Ditolak'},
        {value: 'CANCELLED', label: 'Dibatalkan'},
    ];

    filterStatus = '';
    filterStartDate: string = '';
    filterEndDate: string = '';
    invitations: EInvitationAdminListDto[] = [];
    loading = false;
    exportLoading = false;
    error: string | null = null;
    currentPage = 1;
    pageSize = 10;
    total = 0;
    pageSizes = [10, 20, 30];
    filter = '';
    currentExportType: 'pdf' | 'csv' = 'pdf';

    constructor(
        private invitationService: EInvitationControllerService,
        private http: HttpClient,
        private modalService: NgbModal
    ) {}

    ngOnInit() {
        this.loadData();
    }

    openExportModal(content: any, type: 'pdf' | 'csv') {
        this.currentExportType = type;
        this.modalService.open(content, { centered: true, scrollable: true });
    }

    toggleAll(event: any) {
        const checked = event.target.checked;
        this.exportColumns.forEach(col => col.selected = checked);
    }

    isAllSelected(): boolean {
        return this.exportColumns.every(col => col.selected);
    }

    onColumnChange(): void {
        // Trigger change detection for Select All checkbox
    }

    loadData() {
        this.loading = true;
        this.error = null;
        const query: GetPagedEInvitationQuery = {
            referenceNo: this.filter,
            eventName: this.filter,
            requesterName: this.filter,
            militaryNo: this.filter,
            pageRequest: {
                page: this.currentPage - 1,
                size: this.pageSize,
                orders: [{ property: 'creationTime', direction: 'DESC' }]
            }
        };

        if (this.filterStatus && this.filterStatus.trim()) {
            query.status = this.filterStatus as StatusEnum;
        }

        if (this.filterStartDate) query.startDate = this.filterStartDate;
        if (this.filterEndDate) query.endDate = this.filterEndDate;

        this.invitationService.getPagedEInvitationPost(query).subscribe({
            next: (res) => {
                this.invitations = res?.content || [];
                this.total = res?.totalElements || 0;
                this.loading = false;
            },
            error: () => {
                this.error = 'Gagal memuat data.';
                this.loading = false;
            }
        });
    }

    onPageChange(page: number) {
        this.currentPage = page;
        this.loadData();
    }

    onPageSizeChange() {
        this.currentPage = 1;
        this.loadData();
    }

    onFilterChange() {
        this.currentPage = 1;
        this.loadData();
    }

    onReset() {
        this.filter = '';
        this.filterStatus = '';
        this.filterStartDate = '';
        this.filterEndDate = '';
        this.currentPage = 1;
        this.loadData();
    }

    confirmExport() {
        const selectedFields = this.exportColumns
            .filter(c => c.selected)
            .map(c => c.id);

        if (selectedFields.length === 0) {
            alert("Sila pilih sekurang-kurangnya satu ruangan.");
            return;
        }

        const endpoint = this.currentExportType === 'pdf' ? 'exportPdf' : 'exportCsv';
        const ext = this.currentExportType === 'pdf' ? 'pdf' : 'csv';
        this.runExportProcess(endpoint, ext, selectedFields);
    }

    private runExportProcess(endpoint: string, ext: string, fields: string[]) {
        this.exportLoading = true;
        const query: any = {
            referenceNo: this.filter,
            eventName: this.filter,
            requesterName: this.filter,
            militaryNo: this.filter,
            fields: fields
        };

        if (this.filterStatus && this.filterStatus.trim()) query.status = this.filterStatus;
        if (this.filterStartDate) query.startDate = this.filterStartDate;
        if (this.filterEndDate) query.endDate = this.filterEndDate;

        const apiUrl = `${this.invitationService.configuration.basePath}/eInvitation/${endpoint}`;
        this.http.post(apiUrl, query, {
            responseType: 'blob',
            withCredentials: this.invitationService.configuration.withCredentials,
            headers: { 'Content-Type': 'application/json' }
        }).subscribe({
            next: (blob: Blob) => {
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
                link.download = `einvitation-export-${timestamp}.${ext}`;
                link.click();
                window.URL.revokeObjectURL(url);
                this.exportLoading = false;
                this.modalService.dismissAll();
            },
            error: () => {
                this.error = `Gagal mengeksport data ke ${ext.toUpperCase()}.`;
                this.exportLoading = false;
            }
        });
    }

    getStatusBadgeClass(status: string | undefined): string {
        if (!status) return 'bg-secondary';
        switch (status) {
            case 'PENDING_APPROVER_1': return 'bg-warning';
            case 'PENDING_APPROVER_2': return 'bg-info';
            case 'APPROVED': case 'COMPLETED': return 'bg-success';
            case 'REJECTED': return 'bg-danger';
            case 'CANCELLED': return 'bg-dark';
            default: return 'bg-secondary';
        }
    }

    getStatusLabel(status: string | undefined): string {
        if (!status) return 'Tidak Diketahui';
        switch (status) {
            case 'PENDING_APPROVER_1': return 'Menunggu Kelulusan 1';
            case 'PENDING_APPROVER_2': return 'Menunggu Kelulusan 2';
            case 'APPROVED': return 'Diluluskan';
            case 'COMPLETED': return 'Selesai';
            case 'REJECTED': return 'Ditolak';
            case 'CANCELLED': return 'Dibatalkan';
            default: return 'Tidak Diketahui';
        }
    }
}