import {Component, OnInit} from "@angular/core";
import {FormsModule} from "@angular/forms";
import {DatePipe, NgClass, NgForOf, NgIf} from "@angular/common";
import {HttpClient} from "@angular/common/http";
import {NgbPagination, NgbDropdownModule, NgbModal} from "@ng-bootstrap/ng-bootstrap";
import {BtnSpinnerComponent} from "../../../@shared/btn-spinner/btn-spinner.component";
import {SpinnerComponent} from "../../../@shared/spinner/spinner.component";
import {CardComponent} from "../../../@shared/card/card/card.component";
import {CardContentComponent} from "../../../@shared/card/card-content/card-content.component";
import {TranslatePipe} from "@ngx-translate/core";
import {PageSmsLogDto, GetPagedSmsLogsQuery, CustomPageRequest, SortOrder} from "../../../../../@services/gen";
import {AdminControllerService} from "../../../../../@services/gen/api/adminController.service";
import {BtnProcessComponent} from "@views/pages/@shared/btn-process/btn-process.component";
import {ExcelDownloadService} from "@services/excel-download.service";
import {SweetAlertService} from "@services/sweet-alert.service";

@Component({
  selector: "app-sms-logs",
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
    BtnProcessComponent,
  ],
  templateUrl: "./sms-logs.component.html",
  styleUrl: "./sms-logs.component.scss",
})
export class SmsLogsComponent implements OnInit {
  page: PageSmsLogDto;
  currentPage = 1;
  pageSizes: number[] = [10, 20, 30];
  pageSize = 10;
  isLoading: boolean = false;
  isExporting: boolean = false;
  isExportingPdf: boolean = false;
  filterPhoneNumber: string = "";

  exportColumns = [
    { key: "createdDate", label: 'admin.smsLogs.list.lblColCreatedDate', selected: true },
    { key: "updatedDate", label: 'admin.smsLogs.list.lblColUpdatedDate', selected: true },
    { key: "recipient", label: 'admin.smsLogs.list.lblColRecipient', selected: true },
    { key: "sender", label: 'admin.smsLogs.list.lblColSender', selected: true },
    { key: "status", label: 'admin.smsLogs.list.lblColStatus', selected: true },
    { key: "detail", label: 'admin.smsLogs.list.lblColDetail', selected: true },
  ];

  constructor(
      private adminService: AdminControllerService,
      private excelDownloadService: ExcelDownloadService,
      private sweetAlertService: SweetAlertService,
      private modalService: NgbModal,
      private http: HttpClient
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

  getCommand(): GetPagedSmsLogsQuery {
    const sortOrder: SortOrder = {
      direction: SortOrder.DirectionEnum.Desc,
      property: 'updateTime',
      ignoreCase: false
    };

    const pageRequest: CustomPageRequest = {
      page: this.currentPage - 1,
      size: this.pageSize,
      orders: [sortOrder]
    };

    return {
      pageRequest: pageRequest,
      phoneNumber: this.filterPhoneNumber || undefined
    } as GetPagedSmsLogsQuery;
  }

  getPage() {
    this.isLoading = true;

    const query = this.getCommand();

    this.adminService.getSmsLogsPost(query).subscribe(
        (res) => {
          this.page = res;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
        }
    );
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
    this.filterPhoneNumber = "";
    this.currentPage = 1;
    this.getPage();
  }

  selectedActivity: any = null;

  openDetails(activity: any) {
    this.selectedActivity = activity;
  }

  closeDetails() {
    this.selectedActivity = null;
  }

  openExportDialog(content: any): void {
    this.modalService.open(content, { centered: true });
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
    if (this.isExporting || this.page.empty) {
      return;
    }

    const command = {
      ...this.getCommand(),
      pageSize: 200000
    };

    const apiUrl = "/admin/exportSmsLogsCsv";
    const filename = "SMS_Logs_List.csv";

    this.isExporting = true;

    this.excelDownloadService
        .downloadFileCSV(apiUrl, command)
        .subscribe({
          next: (blob) => {
            this.excelDownloadService.triggerDownload(blob, filename);
            this.isExporting = false;
            modal.close();
          },
          error: () => {
            this.sweetAlertService.errorMessage("download");
            this.isExporting = false;
          },
        });
  }

  exportPdf(modal: any): void {
    if (this.isExportingPdf || this.page.empty) {
      return;
    }

    // Build command object similar to CSV but with selected columns
    const command = {
      phoneNumber: this.filterPhoneNumber || null,
      selectedColumns: this.exportColumns.filter(c => c.selected).map(c => c.key),
      pageSize: 200000,
      pageRequest: null
    };

    const apiUrl = "/admin/exportSmsLogsPdf";
    const filename = "SMS_Logs_List.pdf";

    this.isExportingPdf = true;

    // Use the dedicated downloadFilePDF method with proper PDF headers
    this.excelDownloadService
        .downloadFilePDF(apiUrl, command, filename)
        .subscribe({
          next: (blob) => {
            this.excelDownloadService.triggerDownload(blob, filename);
            this.isExportingPdf = false;
            modal.close();
          },
          error: (error) => {
            console.error('PDF Export Error:', error);
            this.sweetAlertService.errorMessage("download");
            this.isExportingPdf = false;
          },
        });
  }
}