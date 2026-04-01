import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgForOf, NgIf } from "@angular/common";
import { Router } from "@angular/router";
import { HttpClient } from "@angular/common/http";
import { TranslatePipe } from "@ngx-translate/core";
import {
  NgbPagination,
  NgbDropdown,
  NgbDropdownMenu,
  NgbDropdownToggle
} from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { LocalStorageService } from "../../../../../../../@services/local-storage.service";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";
import {
  GetPagedRolesQuery,
  PageRole,
  RoleControllerService,
} from "@services/gen";
import { environment } from "@env/environment";

interface ExportColumn {
  key: string;
  label: string;
  selected: boolean;
}

@Component({
  selector: "app-role-access-list",
  standalone: true,
  imports: [
    FormsModule,
    NgForOf,
    NgIf,
    TranslatePipe,
    NgbPagination,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle,
    SpinnerComponent,
    DatePipe,
  ],
  templateUrl: "./roles-access-list.component.html",
  styleUrl: "./roles-access-list.component.scss",
})
export class RolesAccessListComponent implements OnInit {
  page: PageRole;
  currentPage = 1;
  pageSizes: number[] = [10, 20, 30];
  pageSize = 10;
  isLoading: boolean = false;
  userDto: any;

  // Export modal properties
  showExportModal: boolean = false;
  exportFormat: string = 'csv';
  isExporting: boolean = false;
  isAllSelected: boolean = true;

  availableColumns: ExportColumn[] = [
    { key: '#', label: 'No', selected: true },
    { key: 'date', label: 'admin.roleAccess.date', selected: true },
    { key: 'name', label: 'admin.roleAccess.name', selected: true }
  ];

  constructor(
      private http: HttpClient,
      private roleControllerService: RoleControllerService,
      private ls: LocalStorageService,
      private router: Router,
      private sweetAlertService: SweetAlertService,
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

  getPage() {
    this.isLoading = true;

    const command = {
      filter: null,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [{ property: "id", direction: "ASC" }],
      },
    } as GetPagedRolesQuery;

    this.roleControllerService.getPagedRolePost(command).subscribe(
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
    this.router.navigateByUrl(
        "/admin/setting/rolesAccess/create?id=" + data.id,
    );
  }

  onPageSizeChange() {
    this.currentPage = 1;
    this.getPage();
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
    const selectedColumns = this.availableColumns.filter(c => c.selected).map(c => c.key);

    const payload = {
      filter: null,
      selectedColumns: selectedColumns
    };

    const endpoint = this.exportFormat === 'csv'
        ? '/role/exportRoleCsv'
        : '/role/exportRolePdf';

    const url = `${environment.apiUrl}${endpoint}`;

    this.http.post(url, payload, {
      responseType: 'blob',
      observe: 'response'
    }).subscribe({
      next: (response) => {
        this.downloadFile(response.body as Blob, response.headers);
        this.isExporting = false;
        this.closeExportModal();
        this.sweetAlertService.successMessage("download");
      },
      error: (err) => {
        this.isExporting = false;
        this.sweetAlertService.errorMessage("download", "Ralat memproses fail.");
      }
    });
  }

  private downloadFile(blob: Blob, headers: any): void {
    if (!blob) return;

    let filename = `Role_Access_Export_${new Date().getTime()}.${this.exportFormat}`;
    const contentDisposition = headers.get('Content-Disposition');

    if (contentDisposition) {
      const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(contentDisposition);
      if (matches?.[1]) {
        filename = matches[1].replace(/['"]/g, '');
      }
    }

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 100);
  }
}

