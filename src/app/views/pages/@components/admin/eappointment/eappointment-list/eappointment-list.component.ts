import { Component, ElementRef, OnInit, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  DatePipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
} from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { TranslateRegistrationStatusPipe } from "../../../../../../core/pipe/translate-registration-status.pipe";
import {
  FaqControllerService,
  FaqDto,
  GetPagedAnnouncementQuery,
  GetPagedFaqQuery,
  FileUploadDto,
  PageFaqDto,
  EAppointmentControllerService,
  PageEAppointmentDto,
  GetPagedEAppointmentQuery,
  EAppointmentDto,
  ColumnOptionDto,
} from "../../../../../../@services/gen";
import {
  NgbDropdown,
  NgbDropdownMenu,
  NgbDropdownToggle,
  NgbModal,
  NgbPagination,
} from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { LangService } from "../../../../../../@services/lang.service";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";
import { HttpClient } from "@angular/common/http";
import { FileUpload2Component } from "../../../../@shared/file-upload2/file-upload2.component";
import { ExportColumnModalComponent } from "@views/pages/@shared/export-column-modal/export-column-modal.component";
import { ExcelDownloadService } from "@services/excel-download.service";

@Component({
  selector: "app-eappointment-list",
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
    TranslateRegistrationStatusPipe,
    NgbPagination,
    SpinnerComponent,
    DatePipe,
    BtnProcessComponent,
    FileUpload2Component,
    NgIf,
    NgSwitchCase,
    NgSwitch,
    NgbDropdown,
    NgbDropdownToggle,
    NgbDropdownMenu,
  ],
  templateUrl: "./eappointment-list.component.html",
  styleUrl: "./eappointment-list.component.scss",
})
export class EappointmentListComponent implements OnInit {
  page: PageEAppointmentDto; // Store all data from API
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  isLoading: boolean = false;
  userDto: any;
  filterSearch: string = "";
  // Initialize to null to satisfy the interface, but will be set in ngOnInit
  filterStartDate: string | null = null;
  filterEndDate: string | null = null;
  sortColumn: string = 'creationTime';
  sortDirection: 'ASC' | 'DESC' = 'DESC';

  private readonly DEFAULT_MONTHS_BACK = 1;

  constructor(
    private router: Router,
    private sa: SweetAlertService,
    protected langService: LangService,
    private modalService: NgbModal,
    private as: EAppointmentControllerService,
    private excelDownloadService: ExcelDownloadService,
  ) {}

  ngOnInit() {
    this.setDefaultFilterDates(this.DEFAULT_MONTHS_BACK);
    this.getPage();
  }
  sortBy(column: string) {
      if (this.sortColumn === column) {
          this.sortDirection = this.sortDirection === 'ASC' ? 'DESC' : 'ASC';
      } else {
          this.sortColumn = column;
          this.sortDirection = 'DESC';
      }

      this.currentPage = 1;
      this.getPage();
  }

  /**
   * Sets the default start date to N months ago and the end date to today.
   * @param monthsAgo The number of months before today to set the start date.
   */
  setDefaultFilterDates(monthsAgo: number): void {
    const today = new Date();
    const startDate = new Date();

    // Set the start date N months ago
    startDate.setMonth(today.getMonth() - monthsAgo);

    // Function to format a Date object as 'YYYY-MM-DD' for the input type="date"
    const formatDate = (date: Date): string => {
      const yyyy = date.getFullYear();
      // Months are 0-indexed, so add 1 and pad
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const dd = String(date.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    };

    // Set the filter dates
    this.filterEndDate = formatDate(today);
    this.filterStartDate = formatDate(startDate);
  }

  onSearch() {
    if (this.isLoading) {
      return;
    }
    this.currentPage = 1; // Reset to the first page on a new search
    this.getPage();
  }

  onReset() {
    this.filterSearch = "";
    // Call the new method to reset the dates back to the default range
    this.setDefaultFilterDates(this.DEFAULT_MONTHS_BACK);
    this.getPage();
  }

  // --- END OF MODIFICATIONS ---

  getCommand(): GetPagedEAppointmentQuery | any {
    const startDate = new Date(this.filterStartDate);
    const endDate = new Date(this.filterEndDate);

    // Set End Date to the end of the day to ensure full day is included in the search
    endDate.setHours(23, 59, 59, 999);

    return {
      filter: this.filterSearch,
      filterStartDate: startDate.toISOString(),
      filterEndDate: endDate.toISOString(), // convert to string
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [{ property: this.sortColumn, direction: this.sortDirection }],
      },
    };
  }

  getPage() {
    this.isLoading = true;

    // We must ensure the dates are not null before creating Date objects
    if (!this.filterStartDate || !this.filterEndDate) {
      // Handle error or set a default range if the dates are missing somehow
      console.error("Filter dates are not set.");
      this.isLoading = false;
      return;
    }

    const command = this.getCommand();

    this.as.getPagedEAppointmentPost(command).subscribe(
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
    this.router.navigateByUrl("/admin/eappointment/edit?id=" + data.id);
  }

  onPageSizeChange() {
    this.getPage();
  }

  protected readonly EAppointmentDto = EAppointmentDto;

  getExportColumn() {
    return [
      {
        key: "appointmentNo",
        label: "No Rujukan",
        selected: true,
      },
      {
        key: "date",
        label: "Tarikh Cipta",
        selected: true,
      },
      {
        key: "militaryNo",
        label: "No Tentera",
        selected: true,
      },
      {
        key: "name",
        label: "Nama",
        selected: true,
      },
      {
        key: "category",
        label: "Kategori",
        selected: true,
      },
      {
        key: "appointmentDate",
        label: "Tarikh Temu Janji",
        selected: true,
      },
      {
        key: "appointmentTime",
        label: "Masa Temu Janji",
        selected: true,
      },
      {
        key: "appointmentLocation",
        label: "Lokasi",
        selected: true,
      },
      {
        key: "status",
        label: "Status",
        selected: true,
      },
    ];
  }

  exportExcel(): void {
    if (this.isLoading || this.page.empty) {
      return;
    }

    const availableColumns = this.getExportColumn();

    const modalRef = this.modalService.open(ExportColumnModalComponent, {
      size: "md",
    });

    modalRef.componentInstance.columns = availableColumns;

    modalRef.result.then((selectedKeys: ColumnOptionDto[]) => {
      if (!selectedKeys.length) return;

      const command = this.getCommand();
      command.selectedColumns = selectedKeys;

      const apiUrl = "/eAppointment/exportExcelAppointment"; // Your API endpoint
      const filename = "EAppointment_List.xlsx"; // The filename for download

      this.isLoading = true;

      this.excelDownloadService
        .downloadFileEXCEL(apiUrl, command, filename)
        .subscribe(
          (blob) => {
            this.excelDownloadService.triggerDownload(blob, filename);
            this.isLoading = false;
          },
          (error) => {
            this.sa.errorMessage("download");
            this.isLoading = false;
          },
        );
    });
  }
}
