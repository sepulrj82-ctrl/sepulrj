import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgForOf, NgIf } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import { HttpClient } from "@angular/common/http";
import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { NgbPagination, NgbDropdownModule } from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";

// FIX: Guna 7 tingkat (../) untuk sampai ke @services dari folder point-of-interest-list kau
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";
import { environment } from "@env/environment";
import {
  PointOfInterestControllerService,
  PointOfInterestDto,
  UpsertPointOfinterestCommand,
} from "@services/gen";

@Component({
  selector: "app-point-of-interest-list",
  standalone: true,
  imports: [
    FormsModule,
    NgForOf,
    NgIf,
    RouterLink,
    RouterLinkActive,
    TranslatePipe,
    BtnSpinnerComponent,
    NgbPagination,
    NgbDropdownModule,
    SpinnerComponent,
  ],
  templateUrl: "./point-of-interest-list.component.html",
  styleUrl: "./point-of-interest-list.component.scss",
})
export class PointOfInterestListComponent implements OnInit {
  page: any;
  currentPage = 1;
  pageSize = 10;
  pageSizes: number[] = [10, 20, 30];
  isLoading: boolean = false;
  filterSearch: string = "";

  // FIX: Tambah variable ni untuk setelkan ralat TS2339 kat HTML kau
  get resultStart() {
    return (this.currentPage - 1) * this.pageSize + 1;
  }
  get resultEnd() {
    const end = this.currentPage * this.pageSize;
    return this.page?.totalElements < end ? this.page?.totalElements : end;
  }

  showExportModal: boolean = false;
  isAllSelected: boolean = true;
  showExportModalPdf: boolean = false;
  isExportingPdf: boolean = false;
  allColumnsSelected: boolean = true;

  // AKU UBAH SINI JE: Pakai poiConfig supaya match dengan ms.json kau
  exportColumns = [
    { label: "common.menu.admin.poiConfig.type", key: "type", selected: true },
    {
      label: "common.menu.admin.poiConfig.descMy",
      key: "descriptionMs",
      selected: true,
    },
    {
      label: "common.menu.admin.poiConfig.descEn",
      key: "descriptionEn",
      selected: true,
    },
  ];

  private readonly API_BASE = environment.apiUrl + "/pointOfInterest";

  constructor(
    private http: HttpClient,
    private router: Router,
    private sweetAlertService: SweetAlertService,
    private pointOfInterestControllerService: PointOfInterestControllerService,
  ) {}

  ngOnInit() {
    this.getPage();
  }

  getPage() {
    this.isLoading = true;
    const query = {
      filter: this.filterSearch,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [{ property: "id", direction: "ASC" }],
      },
    };

    this.http
      .post<any>(`${this.API_BASE}/getPagedPointOfInterest`, query)
      .subscribe({
        next: (res) => {
          this.page = res;
          this.isLoading = false;
        },
        error: () => {
          this.isLoading = false;
        },
      });
  }

  // --- LOGIK MODAL & EXPORT (TAK SENTUH) ---
  openExportModal() {
    this.showExportModal = true;
  }
  toggleAllSelection() {
    this.exportColumns.forEach((c) => (c.selected = this.isAllSelected));
  }
  checkIfAllSelected() {
    this.isAllSelected = this.exportColumns.every((c) => c.selected);
  }

  confirmExport() {
    const selectedFields = this.exportColumns
      .filter((c) => c.selected)
      .map((c) => c.key);
    if (selectedFields.length === 0) {
      this.sweetAlertService.errorMessage(
        "warning",
        "Sila pilih sekurang-kurangnya satu ruangan.",
      );
      return;
    }
    this.isLoading = true;
    this.http
      .post(
        `${this.API_BASE}/exportPointOfInterest`,
        { selectedColumns: selectedFields },
        { responseType: "blob", observe: "response" },
      )
      .subscribe({
        next: (response) => {
          const blob = new Blob([response.body as Blob], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `POI_Excel_${new Date().getTime()}.xlsx`;
          link.click();
          window.URL.revokeObjectURL(url);
          this.isLoading = false;
          this.showExportModal = false;
          this.sweetAlertService.successMessage("download");
        },
        error: () => {
          this.isLoading = false;
          this.sweetAlertService.errorMessage("error", "Gagal eksport Excel.");
        },
      });
  }

  exportPdf() {
    if (this.isExportingPdf) return;
    this.isExportingPdf = true;
    const selectedKeys = this.exportColumns
      .filter((c) => c.selected)
      .map((c) => c.key);

    this.http
      .post(
        `${this.API_BASE}/exportPointOfInterestPdf`,
        {
          filter: this.filterSearch,
          selectedColumns: selectedKeys,
          format: "pdf",
        },
        { observe: "response", responseType: "blob" },
      )
      .subscribe({
        next: (response: any) => {
          const blob = new Blob([response.body], { type: "application/pdf" });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `POI_PDF_${new Date().getTime()}.pdf`;
          link.click();
          this.isExportingPdf = false;
          this.showExportModalPdf = false;
          this.sweetAlertService.successMessage("download");
        },
        error: () => {
          this.isExportingPdf = false;
          this.sweetAlertService.errorMessage("error", "Gagal eksport PDF");
        },
      });
  }

  toggleAllColumns(event: any) {
    this.allColumnsSelected = event.target.checked;
    this.exportColumns.forEach((c) => (c.selected = this.allColumnsSelected));
  }

  get hasSelectedColumns() {
    return this.exportColumns.some((c) => c.selected);
  }
  onPageSizeChange() {
    this.currentPage = 1;
    this.getPage();
  }
  view(data: any) {
    this.router.navigateByUrl("/admin/setting/poi/create?id=" + data.id);
  }

  prepare(data: PointOfInterestDto): UpsertPointOfinterestCommand {
    let _model: PointOfInterestDto = { ...data } as PointOfInterestDto;

    _model.deleted = true;

    return { pointOfInterest: _model };
  }

  onDelete(data: PointOfInterestDto) {
    this.sweetAlertService.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        const _command = this.prepare(data);

        this.pointOfInterestControllerService
          .upsertPointOfInterestPost(_command)
          .subscribe(
            (res) => {
              this.sweetAlertService.successMessage("delete");
              this.getPage();
            },
            (error) => {
              this.sweetAlertService.errorMessage(
                "delete",
                error?.error?.message,
              );
            },
          );
      } else {
      }
    });
  }
}
