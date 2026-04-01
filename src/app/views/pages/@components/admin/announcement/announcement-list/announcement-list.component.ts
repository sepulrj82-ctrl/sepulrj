import {Component, OnInit, ViewChild} from "@angular/core";
import {FormsModule} from "@angular/forms";
import {DatePipe, NgClass, NgForOf, NgIf} from "@angular/common";
import {Router, RouterLink} from "@angular/router";
import {TranslatePipe} from "@ngx-translate/core";
import {CardContentComponent} from "@views/pages/@shared/card/card-content/card-content.component";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import {CardComponent} from "@views/pages/@shared/card/card/card.component";
import {NgbDropdownModule, NgbModal, NgbPagination} from "@ng-bootstrap/ng-bootstrap";
import {
    AnnouncementControllerService,
    AnnouncementDto,
    GetPagedAnnouncementQuery,
    PageAnnouncementDto
} from "@services/gen";
import {SweetAlertService} from "@services/sweet-alert.service";
import {LangService} from "@services/lang.service";
import {HttpClient} from "@angular/common/http";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";


@Component({
    selector: "app-announcement-list",
    standalone: true,
    imports: [
        FormsModule,
        NgForOf,
        NgClass,
        RouterLink,
        TranslatePipe,
        BtnSpinnerComponent,
        CardComponent,
        CardContentComponent,
        NgbDropdownModule,
        DatePipe,
        SpinnerComponent,
        NgbPagination,
        NgIf,

    ],
    templateUrl: "./announcement-list.component.html",
    styleUrl: "./announcement-list.component.scss",
})
export class AnnouncementListComponent implements OnInit {
    @ViewChild('exportModal') exportModal: any;

    page: PageAnnouncementDto = {
        content: [], totalElements: 0, totalPages: 0, size: 10,
        number: 0, numberOfElements: 0, first: true, last: true, empty: true
    } as any;

    currentPage = 1;
    pageSizes: number[] = [10, 20, 30];
    pageSize = 10;
    isLoading: boolean = false;
    isExporting: boolean = false;
    isExportingPdf: boolean = false;
    filterSearch: string = "";
    filterStatus: string = "";
    filterStartDate: string = "";
    filterEndDate: string = "";
    fallbackImage = "images/logo/MyWIRA.png";

    exportColumns = [
        {key: "title", label: 'admin.announcement.list.col2', selected: true},
        {key: "publishDate", label: 'admin.announcement.list.col3', selected: true},
        {key: "expiryDate", label: 'admin.announcement.list.col4', selected: true},
        {key: "status", label: 'admin.announcement.list.col5', selected: true},
    ];

    constructor(
        private router: Router,
        private sa: SweetAlertService,
        protected langService: LangService,
        private announcementService: AnnouncementControllerService,
        private modalService: NgbModal,
        private http: HttpClient
    ) {
    }

    ngOnInit() {
        this.getPage();
    }

    goToDetail(data: AnnouncementDto): void {
        this.router.navigate(['/admin/announcement/edit'], {queryParams: {id: data.id}});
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

    onSearch() {
        this.currentPage = 1;
        this.getPage();
    }

    onReset() {
        this.filterSearch = "";
        this.filterStatus = "";
        this.filterStartDate = "";
        this.filterEndDate = "";
        this.currentPage = 1;
        this.getPage();
    }

  getCommand() {
    const command = {
      filter: this.filterSearch,
      isActive:
        this.filterStatus === "true"
          ? true
          : this.filterStatus === "false"
            ? false
            : null,
        startDate: this.filterStartDate ? new Date(this.filterStartDate).toISOString() : null,
        endDate: this.filterEndDate ? new Date(this.filterEndDate).toISOString() : null,
        pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [],
      },
    } as GetPagedAnnouncementQuery;

    return command;
    }

    getPage() {
        this.isLoading = true;
        this.announcementService.getPagedAnnouncementPost(this.getCommand()).subscribe({
            next: (res) => {
                this.page = res;
                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            }
        });
    }

    onPageSizeChange() {
        this.currentPage = 1;
        this.getPage();
    }

    onDelete(data: AnnouncementDto): void {
        this.sa.confirmAction("delete").then((result) => {
            if (result.isConfirmed) {
                const config = this.announcementService.configuration;
                const basePath = config.basePath || 'http://localhost:9999/api';

                fetch(`${basePath}/announcement/deleteAnnouncement`, {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(data.id?.toString() || '')
                }).then(() => {
                    this.sa.successMessage("delete");
                    this.getPage();
                }).catch((error: any) => {
                    this.sa.errorMessage("delete", error?.message);
                });
            }
        });
    }

    handleImgError(event: Event): void {
        const target = event.target as HTMLImageElement;

        // Avoid re-triggering error if fallback also fails
        if (target.src.indexOf(this.fallbackImage) === -1) {
            target.src = this.fallbackImage;
        }
    }

    isExpired(announcement: AnnouncementDto): boolean {
        if (!announcement.endDate) return false;
        return new Date(announcement.endDate) < new Date();
    }

    openExportDialog(content: any): void {
        this.modalService.open(content, {centered: true});
    }

    toggleAllColumns(event: any): void {
        this.exportColumns.forEach(c => c.selected = event.target.checked);
    }

    get allColumnsSelected(): boolean {
        return this.exportColumns.every(c => c.selected);
    }

    get hasSelectedColumns(): boolean {
        return this.exportColumns && this.exportColumns.some(c => c.selected);
    }

    exportCsv(modal: any): void {
        if (this.isExporting) return;
        this.isExporting = true;

        const payload: any = {
            filter: this.filterSearch || null,
            isActive: this.filterStatus === "true" ? true : (this.filterStatus === "false" ? false : null),
            startDate: this.filterStartDate ? new Date(this.filterStartDate).toISOString() : null,
            endDate: this.filterEndDate ? new Date(this.filterEndDate).toISOString() : null,
            selectedColumns: this.exportColumns.filter(c => c.selected).map(c => c.key),
            pageRequest: {page: 0, size: 200000}
        };

        const basePath = (this.announcementService as any).configuration?.basePath || 'http://localhost:9999/api';

        this.http.post(`${basePath}/announcement/exportAnnouncementCsv`, payload, {
            observe: 'response',
            responseType: 'blob'
        }).subscribe({
            next: (res: any) => {
                this.downloadFile(res.body, 'csv');
                this.isExporting = false;
                modal.close();
            },
            error: () => {
                this.isExporting = false;
                this.sa.errorMessage("error", "Gagal mengeksport fail CSV");
            }
        });
    }

    exportPdf(modal: any = null): void {
        if (this.isExportingPdf) return;
        this.isExportingPdf = true;

        const payload: any = {
            filter: this.filterSearch || null,
            isActive: this.filterStatus === "true" ? true : (this.filterStatus === "false" ? false : null),
            startDate: this.filterStartDate ? new Date(this.filterStartDate).toISOString() : null,
            endDate: this.filterEndDate ? new Date(this.filterEndDate).toISOString() : null,
            selectedColumns: this.exportColumns.filter(c => c.selected).map(c => c.key),
            pageRequest: {page: 0, size: 200000}
        };

        const basePath = (this.announcementService as any).configuration?.basePath || 'http://localhost:9999/api';

        this.http.post(`${basePath}/announcement/exportAnnouncementPdf`, payload, {
            observe: 'response',
            responseType: 'blob'
        }).subscribe({
            next: (res: any) => {
                this.downloadFile(res.body, 'pdf');
                this.isExportingPdf = false;
                if (modal) modal.close();
            },
            error: () => {
                this.isExportingPdf = false;
                this.sa.errorMessage("error", "Gagal mengeksport PDF");
            }
        });
    }

    private downloadFile(blob: Blob | null, extension: string) {
        if (!blob) return;
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Senarai_Pengumuman_${new Date().getTime()}.${extension}`;
        link.click();
        window.URL.revokeObjectURL(url);
    }
}
