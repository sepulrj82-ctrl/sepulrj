import { Component, OnInit, ViewChild, TemplateRef } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { HttpResponse } from "@angular/common/http";

import { TranslatePipe } from "@ngx-translate/core";

import {
    FaqControllerService,
    FaqDto,
    GetPagedFaqQuery,
    PageFaqDto,
} from "../../../../../../@services/gen";

import {
    NgbPagination,
    NgbDropdown,
    NgbDropdownButtonItem,
    NgbDropdownItem,
    NgbDropdownMenu,
    NgbDropdownToggle,
    NgbModal,
} from "@ng-bootstrap/ng-bootstrap";

import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";

import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { LangService } from "../../../../../../@services/lang.service";

// ✅ Define our own platform type (match backend values)
type Platform = "BOTH" | "MOBILE" | "PORTAL";

@Component({
    selector: "app-faq-list",
    standalone: true,
    imports: [
        FormsModule,
        CommonModule,
        RouterLink,
        RouterLinkActive,
        TranslatePipe,

        BtnSpinnerComponent,
        BtnProcessComponent,
        CardComponent,
        CardContentComponent,
        SpinnerComponent,

        NgbPagination,
        NgbDropdown,
        NgbDropdownButtonItem,
        NgbDropdownItem,
        NgbDropdownMenu,
        NgbDropdownToggle,
    ],
    templateUrl: "./faq-list.component.html",
    styleUrl: "./faq-list.component.scss",
})
export class FaqListComponent implements OnInit {
    @ViewChild("exportModal") exportModal!: TemplateRef<any>;

    page!: PageFaqDto;
    currentPage = 1;

    pageSizes: number[] = [10, 20, 30];
    pageSize = 10;

    isLoading = false;

    filterSearch = "";

    // ✅ null = All
    filterPlatform: Platform | null = null;

    platformOptions: { value: Platform | null; label: string }[] = [
        { value: null, label: "All Platforms" },
        { value: "BOTH", label: "Both" },
        { value: "MOBILE", label: "Mobile" },
        { value: "PORTAL", label: "Portal" },
    ];

    totalElements = 0;
    resultStart = 0;
    resultEnd = 0;

    // Export
    isExporting = false;
    isExportingPdf = false;

    exportColumns = [
        { key: "categoryMs", label: "admin.faq.list.category", selected: true },
        { key: "questionMy", label: "admin.faq.list.col1", selected: true },
        { key: "answerMy", label: "admin.faq.list.col2", selected: true },
        { key: "questionEn", label: "admin.faq.list.col3", selected: true },
        { key: "answerEn", label: "admin.faq.list.col4", selected: true },
    ];

    constructor(
        private router: Router,
        private sa: SweetAlertService,
        protected langService: LangService,
        private fs: FaqControllerService,
        private modalService: NgbModal
    ) {}

    ngOnInit(): void {
        this.getPage();
    }

    getPlatformLabel(value?: string | null): string {
        switch (value) {
            case "MOBILE":
                return "Mobile";
            case "PORTAL":
                return "Portal";
            case "BOTH":
                return "Both";
            default:
                return "-";
        }
    }

    onSearch(): void {
        if (this.isLoading) return;
        this.currentPage = 1;
        this.getPage();
    }

    onReset(): void {
        this.filterSearch = "";
        this.filterPlatform = null;
        this.currentPage = 1;
        this.getPage();
    }

    onPageSizeChange(): void {
        this.currentPage = 1;
        this.getPage();
    }

    getPage(): void {
        this.isLoading = true;

        const command: GetPagedFaqQuery = {
            filter: this.filterSearch,
            // ✅ cast to satisfy generated enum type without importing it
            platform: (this.filterPlatform ?? undefined) as any,
            pageRequest: {
                page: this.currentPage - 1,
                size: this.pageSize,
                orders: [{ property: "id", direction: "ASC" }],
            },
        };

        this.fs.getPagedFaqPost(command).subscribe({
            next: (res) => {
                this.page = res;

                this.totalElements = (res as any)?.totalElements ?? 0;
                const contentLength = (res as any)?.content?.length ?? 0;

                if (this.totalElements === 0) {
                    this.resultStart = 0;
                    this.resultEnd = 0;
                } else {
                    this.resultStart = (this.currentPage - 1) * this.pageSize + 1;
                    this.resultEnd =
                        (this.currentPage - 1) * this.pageSize + contentLength;
                }

                this.isLoading = false;
            },
            error: (error) => {
                this.isLoading = false;
                const msg = error?.error?.message || "Unhandled error";
                this.sa.errorMessage("update", msg);
            },
        });
    }

    goToEdit(data: FaqDto): void {
        this.router.navigate(["/admin/faq/edit"], { queryParams: { id: data.id } });
    }

    onDelete(data: FaqDto): void {
        this.sa.confirmAction("delete").then((result) => {
            if (!result.isConfirmed) return;

            this.fs.deleteFaqPost(data.id).subscribe({
                next: () => {
                    this.sa.successMessage("delete");
                    this.getPage();
                },
                error: (error) => {
                    const msg = error?.error?.message || "Unhandled error";
                    this.sa.errorMessage("delete", msg);
                },
            });
        });
    }

    // ==================== EXPORT ====================

    openExportDialog(content: any): void {
        this.modalService.open(content, { centered: true });
    }

    toggleAllColumns(event: Event): void {
        const checked = (event.target as HTMLInputElement).checked;
        this.exportColumns.forEach((c) => (c.selected = checked));
    }

    get allColumnsSelected(): boolean {
        return this.exportColumns.every((c) => c.selected);
    }

    get hasSelectedColumns(): boolean {
        return this.exportColumns.some((c) => c.selected);
    }

    exportCsv(modal: any): void {
        if (this.isExporting) return;

        if (!this.hasSelectedColumns) {
            this.sa.errorMessage("error", "Sila pilih sekurang-kurangnya 1 kolum");
            return;
        }

        const selectedKeys = this.exportColumns
            .filter((c) => c.selected)
            .map((c) => c.key);

        this.isExporting = true;

        const payload: any = {
            filter: this.filterSearch,
            platform: (this.filterPlatform ?? "BOTH") as any,
            selectedColumns: selectedKeys,
            pageSize: 200000,
        };

        this.fs
            .exportFaqCsvPost(payload, "response", false, {
                httpHeaderAccept: "text/csv",
            } as any)
            .subscribe({
                next: (response: HttpResponse<Blob>) => {
                    const blob = new Blob([response.body as Blob], { type: "text/csv" });
                    const url = window.URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `Senarai_FAQ_${new Date().getTime()}.csv`;
                    link.click();
                    window.URL.revokeObjectURL(url);

                    this.isExporting = false;
                    modal.close();
                    this.sa.successMessage("success");
                },
                error: () => {
                    this.isExporting = false;
                    this.sa.errorMessage("error", "Gagal mengeksport fail");
                },
            });
    }

    exportPdf(modal: any = null): void {
        if (this.isExportingPdf) return;

        if (!this.hasSelectedColumns) {
            this.sa.errorMessage("error", "Sila pilih sekurang-kurangnya 1 kolum");
            return;
        }

        this.isExportingPdf = true;

        const payload: any = {
            filter: this.filterSearch,
            platform: (this.filterPlatform ?? "BOTH") as any,
            selectedColumns: this.exportColumns
                .filter((c) => c.selected)
                .map((c) => c.key),
            title: "Senarai FAQ",
            language: this.langService.currentLocale === "Malay" ? "ms" : "en",
        };

        this.fs
            .exportFaqPdfPost(payload, "response", false, {
                httpHeaderAccept: "application/pdf",
            } as any)
            .subscribe({
                next: (response: HttpResponse<Blob>) => {
                    const blob = new Blob([response.body as Blob], {
                        type: "application/pdf",
                    });
                    const url = window.URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `Senarai_FAQ_${new Date().getTime()}.pdf`;
                    link.click();
                    window.URL.revokeObjectURL(url);

                    this.isExportingPdf = false;
                    if (modal) modal.close();
                    this.sa.successMessage("success");
                },
                error: () => {
                    this.isExportingPdf = false;
                    this.sa.errorMessage("error", "Gagal mengeksport PDF");
                },
            });
    }
}
