import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  DatePipe,
  NgClass,
  NgForOf,
  NgIf,
  TitleCasePipe,
} from "@angular/common";
import { Router } from "@angular/router";
import {
  ColumnOptionDto,
  GetPagedUserQuery,
  PageUserDto,
  UserControllerService,
  UserDto,
} from "../../../../../../@services/gen";
import {
  NgbDropdown,
  NgbDropdownMenu,
  NgbDropdownToggle,
  NgbModal,
  NgbPagination,
} from "@ng-bootstrap/ng-bootstrap";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { TranslateRegistrationStatusPipe } from "../../../../../../core/pipe/translate-registration-status.pipe";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { ExportColumnModalComponent } from "../../../../@shared/export-column-modal/export-column-modal.component";
import { ExcelDownloadService } from "../../../../../../@services/excel-download.service";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { getLocalDateString } from "@core/utils/date-utils";

@Component({
  selector: "app-admin-users-list",
  standalone: true,
  imports: [
    FormsModule,
    NgForOf,
    NgClass,
    NgbPagination,
    BtnSpinnerComponent,
    SpinnerComponent,
    CardComponent,
    CardContentComponent,
    TranslateRegistrationStatusPipe,
    TranslatePipe,
    TitleCasePipe,
    NgIf,
    NgbDropdown,
    NgbDropdownToggle,
    NgbDropdownMenu,
    DatePipe,
  ],
  templateUrl: "./users-list.component.html",
  styleUrl: "./users-list.component.scss",
})
export class UsersListComponent implements OnInit {
  page: PageUserDto; // Store all data from API
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  isLoading: boolean = false;
  filterSearch: string = "";
  filterActiveStatus: string = "true";
  filterRegistrationStatus: string = "APPROVED";
  registrationStatuses = [
    {
      value: UserDto.RegistrationStatusEnum.Approved,
      label: "admin.user.detail.regStatus.approved",
    },
    {
      value: UserDto.RegistrationStatusEnum.PendingApproval,
      label: "admin.user.detail.regStatus.pendingApproval",
    },
    {
      value: UserDto.RegistrationStatusEnum.Rejected,
      label: "admin.user.detail.regStatus.rejected",
    },
    {
      value: UserDto.RegistrationStatusEnum.New,
      label: "admin.user.detail.regStatus.new",
    },
  ];
  filterStartDate: string = "";
  filterEndDate: string = "";

  constructor(
    private us: UserControllerService,
    private router: Router,
    private tl: TranslateService,
    private excelDownloadService: ExcelDownloadService,
    private sweetAlertService: SweetAlertService,
    private modalService: NgbModal,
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

  getCommand() {
    const command = {
      filter: this.filterSearch,
      startDate: this.filterStartDate
        ? new Date(`${this.filterStartDate}T00:00:00`).toISOString()
        : undefined,
      endDate: this.filterEndDate
        ? new Date(`${this.filterEndDate}T23:59:59`).toISOString()
        : undefined,
      filterRoles: ["ROLE_ADMIN", "ROLE_MSD"],
      filterActiveStatus:
        this.filterActiveStatus === "true"
          ? true
          : this.filterActiveStatus === "false"
            ? false
            : null,
      filterRegistrationStatus:
        this.filterRegistrationStatus && this.filterRegistrationStatus != "null"
          ? this.filterRegistrationStatus
          : null,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [{ property: "id", direction: "ASC" }],
      },
    } as GetPagedUserQuery | any;

    return command;
  }

  getPage() {
    this.isLoading = true;

    let command = this.getCommand();

    this.us.getPagedUserPost(command).subscribe(
      (res) => {
        this.page = res;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  onSearch() {
    if (this.isLoading) {
      return;
    }

    this.getPage();
  }

  onPageSizeChange() {
    this.currentPage = 1;
    this.getPage();
  }
  viewUser(user: UserDto) {
    this.router.navigateByUrl("/admin/users/view?userUuid=" + user.uuid);
  }

  onReset() {
    this.filterSearch = "";
    this.filterActiveStatus = "true";
    this.filterRegistrationStatus = "APPROVED";
    this.filterStartDate = "";
    this.filterEndDate = "";
    this.getPage();
  }

  protected readonly UserDto = UserDto;

  onCreateAccount() {
    this.router.navigateByUrl("/admin/users/create");
  }

  getExportColumn() {
    return [
      {
        key: "username",
        label: this.tl.instant("admin.user.list.lblColUsername"),
        selected: true,
      },
      {
        key: "icNo",
        label: this.tl.instant("admin.user.list.lblColIcNo"),
        selected: true,
      },
      {
        key: "fullname",
        label: this.tl.instant("admin.user.list.lblColName"),
        selected: true,
      },
      {
        key: "userRole",
        label: this.tl.instant("admin.user.list.lblAccStatus"),
        selected: true,
      },
      {
        key: "registrationStatus",
        label: this.tl.instant("admin.user.list.lblColRegStatus"),
        selected: true,
      },
      {
        key: "accountStatus",
        label: this.tl.instant("admin.user.list.lblColAccStatus"),
        selected: true,
      },
      {
        key: "phoneNo",
        label: this.tl.instant("admin.user.list.lblColPhoneNo"),
        selected: true,
      },
      {
        key: "address",
        label: this.tl.instant("admin.user.list.lblColAddress"),
        selected: true,
      },
      {
        key: "postcode",
        label: this.tl.instant("admin.user.list.lblColPostcode"),
        selected: true,
      },
      {
        key: "city",
        label: this.tl.instant("admin.user.list.lblColCity"),
        selected: true,
      },
      {
        key: "state",
        label: this.tl.instant("admin.user.list.lblColState"),
        selected: true,
      },
      {
        key: "registrationDate",
        label: this.tl.instant("admin.user.list.lblColRegistrationDate"),
        selected: true,
      },
    ];
  }

  exportCsv(): void {
    if (this.isLoading || this.page.empty) {
      return;
    }

    const availableColumns = this.getExportColumn();

    const modalRef = this.modalService.open(ExportColumnModalComponent, {
      size: "md",
    });

    modalRef.componentInstance.columns = availableColumns;

    modalRef.result.then((selectedKeys: ColumnOptionDto[]) => {
      if (!selectedKeys?.length) return;

      const command = this.getCommand();
      command.selectedColumns = selectedKeys;

      const apiUrl = "/user/exportUserCsv"; // ✅ new API endpoint
      const filename = "User_List.csv"; // ✅ include extension

      this.isLoading = true;

      this.excelDownloadService
        .downloadFileCSV(apiUrl, command) // ✅ new method
        .subscribe({
          next: (blob) => {
            this.excelDownloadService.triggerDownload(blob, filename); // reuse
            this.isLoading = false;
          },
          error: () => {
            this.sweetAlertService.errorMessage("download");
            this.isLoading = false;
          },
        });
    });
  }
}
