import {Component, OnInit} from "@angular/core";
import {CommonModule} from "@angular/common";
import {FormsModule} from "@angular/forms";
import {Router, RouterLink, RouterLinkActive} from "@angular/router";
import {TranslatePipe} from "@ngx-translate/core";
import {BtnSpinnerComponent} from "../../../../@shared/btn-spinner/btn-spinner.component";
import {CardComponent} from "../../../../@shared/card/card/card.component";
import {CardContentComponent} from "../../../../@shared/card/card-content/card-content.component";
import {EInvitationControllerService} from '@gen/api/eInvitationController.service';
import {EInvitationOrganizerDto} from '@gen/model/eInvitationOrganizerDto';
import {DeleteOrganizerCommand} from '@gen/model/deleteOrganizerCommand';
import {SweetAlertService} from "@services/sweet-alert.service";
import {NgbDropdown, NgbDropdownMenu, NgbDropdownToggle, NgbModal} from "@ng-bootstrap/ng-bootstrap";
import {HttpClient} from "@angular/common/http";

@Component({
    selector: 'app-organizer-list',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterLink,
        CardComponent,
        CardContentComponent,
        BtnSpinnerComponent,
        TranslatePipe,
        NgbDropdownMenu,
        NgbDropdown,
        NgbDropdownToggle,
        RouterLinkActive,
    ],
    templateUrl: './organizer-list.component.html',
    styleUrls: ['./organizer-list.component.scss']
})
export class OrganizerListComponent implements OnInit {

    organizers: EInvitationOrganizerDto[] = [];
    loading = false;
    exportLoading = false;
    error: string | null = null;
    currentExportType: 'pdf' | 'csv' = 'pdf';

    exportColumns = [
        { id: 'sequence', labelKey: 'admin.organizer.list.sequence', selected: true },
        { id: 'name', labelKey: 'admin.organizer.list.name', selected: true },
        { id: 'showField', labelKey: 'admin.organizer.list.showField', selected: true }
    ];

    constructor(
        private invitationService: EInvitationControllerService,
        private router: Router,
        private sa: SweetAlertService,
        private modalService: NgbModal,
        private http: HttpClient
    ) {}

    ngOnInit(): void {
        this.loadOrganizers();
    }

    loadOrganizers() {
        this.loading = true;
        this.invitationService.getOrganizersGet().subscribe({
            next: (data) => {
                this.organizers = data;
                this.loading = false;
            },
            error: () => {
                this.error = 'Failed to load organizers';
                this.loading = false;
            }
        });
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
        // Trigger change detection
    }

    confirmExport() {
        const selectedFields = this.exportColumns
            .filter(c => c.selected)
            .map(c => c.id);

        if (selectedFields.length === 0) {
            this.sa.errorMessage("error", "Sila pilih sekurang-kurangnya satu ruangan.");
            return;
        }

        const endpoint = this.currentExportType === 'pdf' ? 'exportOrganizerPdf' : 'exportOrganizerCsv';
        const ext = this.currentExportType === 'pdf' ? 'pdf' : 'csv';
        this.runExportProcess(endpoint, ext, selectedFields);
    }

    private runExportProcess(endpoint: string, ext: string, fields: string[]) {
        this.exportLoading = true;
        const query = { fields: fields };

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
                link.download = `organizer-export-${timestamp}.${ext}`;
                link.click();
                window.URL.revokeObjectURL(url);
                this.exportLoading = false;
                this.modalService.dismissAll();
            },
            error: () => {
                this.sa.errorMessage("error", "Gagal mengeksport data.");
                this.exportLoading = false;
            }
        });
    }

    deleteOrganizer(id: number) {
        this.sa.confirmAction("delete").then((result) => {
            if (result.isConfirmed) {
                const command: DeleteOrganizerCommand = { id };
                this.invitationService.deleteOrganizerPost(command).subscribe({
                    next: () => {
                        this.sa.successMessage("delete");
                        this.loadOrganizers();
                    },
                    error: (error) => this.sa.errorMessage("delete", error?.error?.message)
                });
            }
        });
    }

    editOrganizer(id: number) {
        this.router.navigate(['/admin/organizer/edit'], { queryParams: { id } });
    }
}