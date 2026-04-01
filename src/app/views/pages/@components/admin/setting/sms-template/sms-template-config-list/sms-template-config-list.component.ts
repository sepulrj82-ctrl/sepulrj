import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgForOf, NgIf } from "@angular/common";
import { Router } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import {
  SmsTemplateConfigControllerService,
  GetPagedSmsTemplateConfigQuery,
  PageSmsTemplateConfig,
  SmsTemplateConfig,
  UpsertSmsTemplateConfigCommand,
  ExportCsvSmsTemplateConfigCommand,
  ExportPdfSmsTemplateConfigCommand,
} from "@services/gen";
import {
  NgbDropdown,
  NgbDropdownMenu,
  NgbDropdownToggle,
  NgbPagination,
} from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { LocalStorageService } from "../../../../../../../@services/local-storage.service";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";

interface ExportColumn {
  key: string;
  label: string;
  selected: boolean;
}

@Component({
  selector: "app-sms-template-config-list",
  standalone: true,
  imports: [
    FormsModule,
    NgForOf,
    TranslatePipe,
    NgbPagination,
    SpinnerComponent,
    DatePipe,
    NgIf,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle,
  ],
  templateUrl: "./sms-template-config-list.component.html",
  styleUrl: "./sms-template-config-list.component.scss",
})
export class SmsTemplateConfigListComponent implements OnInit {
  page: PageSmsTemplateConfig;
  currentPage = 1;
  pageSizes: number[] = [10, 20, 30];
  pageSize = 10;
  isLoading: boolean = false;
  userDto: any;
  filterSearch: string = "";

  // Export modal properties
  showExportModal: boolean = false;
  exportFormat: string = 'csv';
  isExporting: boolean = false;
  isAllSelected: boolean = true;

  availableColumns: ExportColumn[] = [
    { key: 'no', label: 'No', selected: true },
    { key: 'date', label: 'admin.smsTemplate.date', selected: true },
    { key: 'code', label: 'admin.smsTemplate.code', selected: true },
    { key: 'description', label: 'admin.smsTemplate.desc', selected: true }
  ];

  constructor(
      private smsTemplateConfigControllerService: SmsTemplateConfigControllerService,
      private ls: LocalStorageService,
      private router: Router,
      private sa: SweetAlertService,
  ) {}

  ngOnInit() {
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

  onSearch() {
    if (this.isLoading) {
      return;
    }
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
        orders: [{ property: "id", direction: "ASC" }],
      },
    } as GetPagedSmsTemplateConfigQuery;

    this.smsTemplateConfigControllerService
        .getPagedSmsTemplateConfigPost(command)
        .subscribe(
            (res) => {
              this.page = res;
              this.isLoading = false;
            },
            (error) => {
              this.isLoading = false;
            },
        );
  }

  view(data) {
    this.router.navigateByUrl("/admin/setting/smsConfig/create?id=" + data.id);
  }

  onPageSizeChange() {
    this.getPage();
  }

  prepare(data: SmsTemplateConfig): UpsertSmsTemplateConfigCommand {
    let _model: SmsTemplateConfig = { ...data } as SmsTemplateConfig;
    _model.deleted = true;
    return { smsTemplateConfig: _model };
  }

  onDelete(data: SmsTemplateConfig) {
    this.sa.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        const _command = this.prepare(data);

        this.smsTemplateConfigControllerService
            .upsertSmsTemplateConfigPost(_command)
            .subscribe(
                (res) => {
                  this.sa.successMessage("delete");
                  this.getPage();
                },
                (error) => {
                  this.sa.errorMessage(
                      "delete",
                      error?.error?.message,
                  );
                },
            );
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
    const selectedColumns = this.availableColumns
        .filter(col => col.selected)
        .map(col => col.key);

    const payload = {
      filter: this.filterSearch,
      selectedColumns: selectedColumns
    };

    const exportObservable = this.exportFormat === 'csv'
        ? this.smsTemplateConfigControllerService.exportSmsTemplateConfigCsvPost(
            payload as ExportCsvSmsTemplateConfigCommand,
            'response',
            false,
            { httpHeaderAccept: 'text/csv' }
        )
        : this.smsTemplateConfigControllerService.exportSmsTemplateConfigPdfPost(
            payload as ExportPdfSmsTemplateConfigCommand,
            'response',
            false,
            { httpHeaderAccept: 'application/pdf' }
        );

    exportObservable.subscribe({
      next: (res: any) => {
        let filename = `SMS_Template_Export_${new Date().getTime()}`;
        const contentDisposition = res.headers.get('Content-Disposition');

        if (contentDisposition) {
          const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(contentDisposition);
          if (matches != null && matches[1]) {
            filename = matches[1].replace(/['"]/g, '');
          }
        } else {
          filename = this.exportFormat === 'csv'
              ? `SMS_Template_Export_${new Date().getTime()}.csv`
              : `SMS_Template_Export_${new Date().getTime()}.pdf`;
        }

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