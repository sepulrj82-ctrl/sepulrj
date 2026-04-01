import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgForOf } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import {
  BroadcastControllerService,
  PageBroadcastDto,
  BroadcastDto,
  Broadcast,
  GetPagedBroadcastQuery,
} from "../../../../../../@services/gen";
import {
  NgbDropdownModule,
  NgbModal,
  NgbPagination,
} from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { LangService } from "../../../../../../@services/lang.service";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";
import { ExcelDownloadService } from "@services/excel-download.service";

@Component({
  selector: "app-broadcast-list",
  standalone: true,
  imports: [
    FormsModule,
    NgForOf,
    RouterLink,
    RouterLinkActive,
    TranslatePipe,
    BtnSpinnerComponent,
    CardComponent,
    CardContentComponent,
    NgbPagination,
    NgbDropdownModule,
    SpinnerComponent,
    DatePipe,
    BtnProcessComponent,
  ],
  templateUrl: "./broadcast-list.component.html",
  styleUrl: "./broadcast-list.component.scss",
})
export class BroadcastListComponent implements OnInit {
  page: PageBroadcastDto;
  currentPage = 1;
  pageSizes: number[] = [10, 20, 30];
  pageSize = 10;
  isLoading: boolean = false;
  isExporting: boolean = false; // ✅ ADDED
  userDto: any;
  filterSearch: string = "";

  resultStart: number = 0;
  resultEnd: number = 0;

  constructor(
    private router: Router,
    private sa: SweetAlertService,
    protected langService: LangService,
    private modalService: NgbModal,
    private bs: BroadcastControllerService,
    private excelDownloadService: ExcelDownloadService,
  ) {}

  ngOnInit() {
    this.getPage();
  }

  onSearch() {
    if (this.isLoading) {
      return;
    }
    this.currentPage = 1;
    this.getPage();
  }

  onReset() {
    this.filterSearch = "";
    this.currentPage = 1;
    this.getPage();
  }

  getCommand(): GetPagedBroadcastQuery {
    return {
      filter: this.filterSearch,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [{ property: "creationTime", direction: "DESC" }],
      },
    } as GetPagedBroadcastQuery;
  }

  getPage() {
    this.isLoading = true;

    const command = this.getCommand();

    this.bs
      .getPagedBroadcastPost(
        command,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.page = res;
          this.isLoading = false;
          this.calculateResultRange(res);
        },
        (error) => {
          this.isLoading = false;
        },
      );
  }

  private calculateResultRange(pageData: PageBroadcastDto): void {
    if (!pageData || pageData.totalElements === 0) {
      this.resultStart = 0;
      this.resultEnd = 0;
      return;
    }

    this.resultStart = pageData.number * pageData.size + 1;
    const calculatedEnd =
      pageData.number * pageData.size + pageData.content.length;
    this.resultEnd = calculatedEnd;

    if (this.resultEnd > pageData.totalElements) {
      this.resultEnd = pageData.totalElements;
    }
  }

  view(data) {
    this.router.navigateByUrl("/admin/broadcast/edit?id=" + data.id);
  }

  onPageSizeChange() {
    this.currentPage = 1;
    this.getPage();
  }

  onDelete(data: BroadcastDto) {
    this.sa.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        this.bs.deleteBroadcastPost(data.id).subscribe(
          (res) => {
            this.sa.successMessage("delete");
            this.getPage();
          },
          (error) => {
            this.sa.errorMessage("delete", error?.error?.message);
          },
        );
      }
    });
  }

  getBroadcastStatus(status: Broadcast.StatusEnum) {
    if (status) {
      switch (status) {
        case Broadcast.StatusEnum.Drafted:
          return "info";
        case Broadcast.StatusEnum.Scheduled:
          return "warning";
        case Broadcast.StatusEnum.Published:
          return "success";
        case Broadcast.StatusEnum.Expired:
          return "danger";
        default:
          return "";
      }
    }
    return "";
  }

  // ✅ CORRECTED: Use isExporting instead of isLoading
  exportCsv(): void {
    if (this.isExporting || this.page?.empty) {
      // ✅ Changed from isLoading
      return;
    }

    const command = this.getCommand();

    const apiUrl = "/broadcast/exportCsvBroadcastCommand";
    const filename = "Broadcast_List.csv";

    this.isExporting = true; // ✅ Changed from isLoading

    this.excelDownloadService.downloadFileCSV(apiUrl, command).subscribe({
      next: (blob) => {
        this.excelDownloadService.triggerDownload(blob, filename);
        this.isExporting = false; // ✅ Changed from isLoading
      },
      error: () => {
        this.sa.errorMessage("download");
        this.isExporting = false; // ✅ Changed from isLoading
      },
    });
  }

  protected readonly Broadcast = Broadcast;
}
