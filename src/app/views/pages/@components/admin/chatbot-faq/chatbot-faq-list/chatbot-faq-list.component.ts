import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgForOf, NgIf } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import {
  FileUploadDto,
  ChatbotControllerService,
  GetPagedChatbotFaqQuery,
  PageChatbotFaqDto,
  ChatbotFaqDto,
  ExportCsvChatbotFaqCommand,
  ExportPdfChatbotFaqCommand,
} from "@services/gen";
import {
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle, NgbModal,
    NgbPagination,
} from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { LangService } from "../../../../../../@services/lang.service";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";

interface ExportColumn {
  key: string;
  label: string;
  selected: boolean;
}

@Component({
    selector: "app-chatbot-faq-list",
    standalone: true,
    imports: [
        FormsModule,
        NgForOf,
        NgClass,
        RouterLink,
        RouterLinkActive,
        TranslatePipe,
        BtnSpinnerComponent,
        CardComponent,
        CardContentComponent,
        NgbPagination,
        SpinnerComponent,
        DatePipe,
        BtnProcessComponent,
        NgIf,
        NgbDropdown,
        NgbDropdownMenu,
        NgbDropdownToggle,
    ],
    templateUrl: "./chatbot-faq-list.component.html",
    styleUrl: "./chatbot-faq-list.component.scss",
})
export class ChatbotFaqListComponent implements OnInit {
  page: PageChatbotFaqDto;
  currentPage = 1;
  pageSizes: number[] = [10, 20, 30];
  pageSize = 10;
  isLoading: boolean = false;
  userDto: any;
  filterSearch: string = "";
  uploadMessage: string = "";
  uploadSuccess: boolean = false;
  selectedFile: File | null = null;
  existingFiles: FileUploadDto[] = [];
  acceptFiles: string = ".csv,.xlsx,.xls,.txt,application/pdf,image/*";

  // Export modal properties
  showExportModal: boolean = false;
  exportFormat: string = 'csv';
  isExporting: boolean = false;
  isAllSelected: boolean = true;

  availableColumns: ExportColumn[] = [
    {key: 'no', label: 'No', selected: true},
    {key: 'category', label: 'admin.faq.list.category', selected: true},
    {key: 'questionMy', label: 'admin.faq.list.col1', selected: true},
    {key: 'answerMy', label: 'admin.faq.list.col2', selected: true},
    {key: 'questionEn', label: 'admin.faq.list.col3', selected: true},
    {key: 'answerEn', label: 'admin.faq.list.col4', selected: true},
    {key: 'active', label: 'Status', selected: true}
  ];

  constructor(
      private router: Router,
      private sa: SweetAlertService,
      protected langService: LangService,
      private modalService: NgbModal,
      private fs: ChatbotControllerService,
  ) {
  }

  ngOnInit() {
    this.getPage();
  }

  onSearch() {
    if (this.isLoading) return;
    this.getPage();
  }

  onReset() {
    this.filterSearch = "";
    this.getPage();
  }

  getPage() {
    this.isLoading = true;

    const command = {
      filter: this.filterSearch,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [{property: "id", direction: "ASC"}],
      },
    } as GetPagedChatbotFaqQuery;

    this.fs.getPagedChatbotFaqPost(command).subscribe(
        (res) => {
          this.page = res;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
        },
    );
  }

  view(data: ChatbotFaqDto) {
    this.router.navigateByUrl("/admin/chatbot-faq/edit?id=" + data.id);
  }

  onPageSizeChange() {
    this.currentPage = 1;
    this.getPage();
  }

  onDelete(data: ChatbotFaqDto) {
    this.sa.confirmAction("delete").then((result) => {
      if (!result.isConfirmed) return;

      this.fs.deleteChatbotFaqPost(data.id).subscribe(
          () => {
            this.sa.successMessage("delete");
            this.getPage();
          },
          (error) => {
            this.sa.errorMessage("delete", error?.error?.message);
          }
      );
    });
  }

  onActive(data: ChatbotFaqDto) {
    this.sa.confirmAction("update").then((result) => {
      if (!result.isConfirmed) return;

      const command = {id: data.id} as any;

      this.fs.activateChatbotFaqPost(command).subscribe(
          () => {
            this.sa.successMessage("update");
            this.getPage();
          },
          (error) => {
            this.sa.errorMessage("update", error?.error?.message);
          }
      );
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
    const selectedColumns = this.availableColumns
        .filter(col => col.selected)
        .map(col => col.key);

    const payload = {
      filter: this.filterSearch,
      selectedColumns: selectedColumns
    };

    // Use autogenerated service methods
    const exportObservable = this.exportFormat === 'csv'
        ? this.fs.exportChatbotFaqCsvPost(payload as ExportCsvChatbotFaqCommand, 'response', false, { httpHeaderAccept: 'text/csv' })
        : this.fs.exportChatbotFaqPdfPost(payload as ExportPdfChatbotFaqCommand, 'response', false, { httpHeaderAccept: 'application/pdf' });

    exportObservable.subscribe({
      next: (res: any) => {
        // Extract filename from Content-Disposition header
        let filename = `FAQ_Export_${new Date().getTime()}`;
        const contentDisposition = res.headers.get('Content-Disposition');

        if (contentDisposition) {
          const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(contentDisposition);
          if (matches != null && matches[1]) {
            filename = matches[1].replace(/['"]/g, '');
          }
        } else {
          // Default filename based on format
          filename = this.exportFormat === 'csv'
              ? `FAQ_Export_${new Date().getTime()}.csv`
              : `FAQ_Export_${new Date().getTime()}.pdf`;
        }

        // Create blob and download
        const blob = new Blob([res.body], {
          type: this.exportFormat === 'csv' ? 'text/csv' : 'application/pdf'
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        window.URL.revokeObjectURL(url);

        this.isExporting = false;
        this.closeExportModal();
        this.sa.successMessage("download");
      },
      error: (err) => {
        this.isExporting = false;
        this.sa.errorMessage("download", err?.error?.message || 'Error exporting data');
      }
    });
  }
}