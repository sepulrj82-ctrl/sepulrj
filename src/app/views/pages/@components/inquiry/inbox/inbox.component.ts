import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import {
  NgbDropdownModule,
  NgbModal,
  NgbPagination,
} from "@ng-bootstrap/ng-bootstrap";
import {
  AppConfigControllerService,
  ColumnOptionDto,
  GetPagedInquiryQuery,
  GetUserByRoleQuery,
  Inquiry,
  InquiryControllerService,
  InquiryDto,
  InquiryMessage,
  InquiryMessageVsUser,
  PageInquiryDto,
  UserControllerService,
  UserDto,
} from "@services/gen";
import { AuthService } from "@services/auth-service";
import { DatePipe, NgClass, NgForOf, NgIf } from "@angular/common";
import { SpinnerComponent } from "@views/pages/@shared/spinner/spinner.component";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { BtnSpinnerComponent } from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import { LocalStorageService } from "@services/local-storage.service";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { ExcelDownloadService } from "@services/excel-download.service";
import { SweetAlertService } from "@services/sweet-alert.service";
import { forkJoin, interval, of, Subscription, switchMap } from "rxjs";
import { ExportColumnModalComponent } from "@views/pages/@shared/export-column-modal/export-column-modal.component";
import TypeEnum = InquiryDto.TypeEnum;

@Component({
  selector: "app-inbox",
  standalone: true,
  imports: [
    NgbDropdownModule,
    DatePipe,
    SpinnerComponent,
    NgForOf,
    NgbPagination,
    ReactiveFormsModule,
    FormsModule,
    NgClass,
    NgIf,
    BtnSpinnerComponent,
    TranslatePipe,
  ],
  templateUrl: "./inbox.component.html",
  styleUrl: "./inbox.component.scss",
})
export class InboxComponent implements OnInit, OnDestroy {
  page: PageInquiryDto; // Store all data from API
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  totalItems = 0;
  isLoading: boolean = false;
  userDto: any;
  filterSearch: string = "";
  filterStatus: string = "";
  filterAssignee;
  filterStartDate: string | null = null;
  filterEndDate: string | null = null;
  filterType: string = "";
  types: { key: string; value: string }[] = [];
  userList: UserDto[];
  stars = [];
  endOfTheDay;
  typeEnum: InquiryDto.TypeEnum;
  private lastRefresh: string | null = null;
  pollingSubscription: Subscription;

  constructor(
    private inquiryControllerService: InquiryControllerService,
    private authService: AuthService,
    private router: Router,
    private ls: LocalStorageService,
    private userControllerService: UserControllerService,
    private tl: TranslateService,
    private appConfigControllerService: AppConfigControllerService,
    private route: ActivatedRoute,
    private excelDownloadService: ExcelDownloadService,
    private sweetAlertService: SweetAlertService,
    private modalService: NgbModal,
  ) {
    this.types = Object.entries(TypeEnum)
      .map(([key, value]) => ({ key, value }))
      .reverse();
  }

  ngOnInit() {
    this.userDto = this.authService.getUser();

    const allowedTypes = [
      TypeEnum.Inquiry,
      TypeEnum.Feedback,
      TypeEnum.Complaint,
      TypeEnum.Inbox,
    ] as const;

    this.getEndOfTheDayConfig();

    this.route.queryParams.subscribe((params) => {
      const typeParam = params["type"];
      this.typeEnum = allowedTypes.includes(typeParam)
        ? (typeParam as InquiryDto.TypeEnum)
        : InquiryDto.TypeEnum.Inbox;

      if (
        this.userDto.roles == UserDto.RoleEnum.RoleAdmin ||
        this.userDto.roles == UserDto.RoleEnum.RoleMsd
      ) {
        this.filterType = this.typeEnum;
      } else {
        this.filterType = null;
      }

      const refresh = params["refresh"];
      if (refresh !== this.lastRefresh) {
        this.lastRefresh = refresh;
      }

      this.getStarSetting();
      this.getInquiryPageState();
      this.getUserByRole();
      this.getPage();

      this.startInquiryPolling();
    });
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

  ngOnDestroy() {
    this.stopInquiryPolling();
  }

  getCommand() {
    return {
      filter: this.filterSearch,
      filterStatus:
        this.filterStatus && this.filterStatus != "null"
          ? this.filterStatus
          : null,
      filterAssignee: this.filterAssignee,
      filterStartDate: this.filterStartDate
        ? new Date(this.filterStartDate + "T00:00:00").toISOString()
        : null,
      filterEndDate: this.filterEndDate
        ? new Date(this.filterEndDate + "T23:59:59").toISOString()
        : null,
      filterType: this.filterType,
      userUuid: this.userDto.uuid,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [{ property: "id", direction: "DESC" }],
      },
    } as GetPagedInquiryQuery | any;
  }

  getPage() {
    this.isLoading = true;

    const command = this.getCommand();

    this.ls.setItem("InquiryPage", command);

    if (this.filterAssignee == -1) {
      command.filterAssignee = this.userDto.uuid;
    }

    this.inquiryControllerService.getPagedInquiryPost(command).subscribe(
      (res) => {
        this.page = res;
        this.totalItems = res?.totalElements;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  get paginationText(): string {
    const startItem = (this.currentPage - 1) * this.pageSize + 1;
    const endItem = Math.min(this.currentPage * this.pageSize, this.totalItems);
    return `${startItem}-${endItem} of ${this.totalItems}`;
  }

  nextPage(): void {
    if (this.currentPage * this.pageSize < this.totalItems) {
      this.currentPage++;
      this.getPage();
    }
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.getPage();
    }
  }

  getEndOfTheDayConfig() {
    this.appConfigControllerService
      .getAppConfigByKeyGet("inquiry.endOfDayReplyTime")
      .subscribe((res) => {
        this.endOfTheDay = res.value;
      });
  }

  onRead(evt, id) {
    evt.preventDefault();

    if (this.userDto.roles.includes(UserDto.RoleEnum.RoleAdmin.toString())) {
      this.router.navigateByUrl(
        "/admin/inquiry/read?id=" + id + "&type=" + this.typeEnum,
      );
    } else {
      this.router.navigateByUrl(
        "/inquiry/read?id=" + id + "&type=" + this.typeEnum,
      );
    }
  }

  onPageSizeChange() {
    this.currentPage = 1;
    this.getPage();
  }

  getFromUser(data: InquiryDto) {
    if (data.fromUser.role == UserDto.RoleEnum.RoleMsd) {
      return Inquiry.RecipientGroupEnum.Msd;
    } else {
      return data.fromUser.userProfile.fullName;
    }
  }

  getMilitaryNoUser(data: InquiryDto) {
    if (data.fromUser.role == UserDto.RoleEnum.RoleMsd) {
      return Inquiry.RecipientGroupEnum.Msd;
    } else if (data.fromUser.role == UserDto.RoleEnum.RoleAdmin) {
      return "-";
    } else {
      return data.fromUser.userProfile.militaryNo;
    }
  }

  getToUser(data: InquiryDto) {
    if (
      this.userDto.roles.includes(UserDto.RoleEnum.RoleContributor.toString())
    ) {
      if (data.fromUser.role == UserDto.RoleEnum.RoleContributor) {
        return data.recipientGroup;
      } else {
        if (data.recipientGroup == Inquiry.RecipientGroupEnum.AllContributor) {
          return data.recipientGroup;
        } else {
          return data.fromUser.userProfile.fullName;
        }
      }
    } else {
      if (data.toUser) {
        return data.toUser.userProfile?.fullName;
      } else {
        return "Unassigned";
      }
    }
  }

  onSearch() {
    if (this.isLoading) {
      return;
    }

    this.getPage();
  }

  activeTab: string = "inquiry";

  setActiveTab(tab: string) {
    this.activeTab = tab;
    this.getPage(); // Refresh Data
  }

  protected readonly InquiryDto = InquiryDto;

  diplayIfAdmin() {
    if (
      this.userDto.roles.includes(UserDto.RoleEnum.RoleContributor.toString())
    ) {
      return false;
    }

    return true;
  }

  getInquiryPageState() {
    const command = this.ls.getItem("InquiryPage");

    if (command) {
      this.filterSearch = command.filter;
      this.filterStatus = command.filterStatus;
      this.filterAssignee = command.filterAssignee;
      // this.filterType = command.filterType;

      this.filterStartDate = command.filterStartDate
        ? new Date(command.filterStartDate).toISOString().split("T")[0]
        : null;

      this.filterEndDate = command.filterStartDate
        ? new Date(command.filterEndDate).toISOString().split("T")[0]
        : null;
      this.currentPage = command.pageRequest.page + 1;
      this.pageSize = command.pageRequest.size;
    }

    console.log(this.filterStartDate);
    console.log(this.filterEndDate);
  }

  onReset() {
    this.filterSearch = "";
    this.filterStatus = "";
    this.currentPage = 1;
    this.filterAssignee = null;
    this.filterStartDate = null;
    this.filterEndDate = null;

    this.getPage();
  }

  getUserByRole() {
    const msdUsers$ = this.userControllerService.getUserByRolePost({
      userRole: UserDto.RoleEnum.RoleMsd,
    });
    const adminUsers$ = this.userControllerService.getUserByRolePost({
      userRole: UserDto.RoleEnum.RoleAdmin,
    });

    forkJoin([msdUsers$, adminUsers$]).subscribe(
      ([msdUsers, adminUsers]) => {
        this.userList = [...msdUsers, ...adminUsers];
      },
      (error) => {
        console.error("Error fetching users by role", error);
      },
    );
  }

  getAllowUpdateAssignee() {
    if (
      this.userDto.roles.includes(UserDto.RoleEnum.RoleAdmin.toString()) ||
      this.userDto.roles.includes(UserDto.RoleEnum.RoleMsd.toString())
    ) {
      return true;
    }

    return false;
  }

  getStarSetting() {
    this.appConfigControllerService
      .getAppConfigByKeyGet("feedback.totalStars")
      .subscribe((res) => {
        this.stars = Array(+res.value).fill(0);
      });
  }

  calculateDaysToFirstReply(inquiry: Inquiry): number {
    if (!inquiry.creationTime || !inquiry.fromUser?.id) {
      return 0;
    }

    const createdTime = new Date(inquiry.creationTime);
    const creatorId = inquiry.fromUser.id;

    // Parse hour and minute from endOfTheDay (e.g., "17:45")
    const [endHourStr, endMinuteStr] = this.endOfTheDay.split(":");
    const endHour = parseInt(endHourStr, 10);
    const endMinute = parseInt(endMinuteStr, 10);

    // Adjust created time
    const startDate = new Date(createdTime);
    if (
      startDate.getHours() > endHour ||
      (startDate.getHours() === endHour && startDate.getMinutes() >= endMinute)
    ) {
      startDate.setDate(startDate.getDate() + 1);
    }
    startDate.setHours(0, 0, 0, 0);

    // Find first reply from a different user
    const firstReply = inquiry.inquiryMessages?.length
      ? inquiry.inquiryMessages
          .filter(
            (msg) =>
              msg.user?.id !== creatorId && msg.creationTime && !msg.autoReply,
          )
          .sort(
            (a, b) =>
              new Date(a.creationTime!).getTime() -
              new Date(b.creationTime!).getTime(),
          )[0]
      : null;

    // Determine end time
    let endDate = firstReply?.creationTime
      ? new Date(firstReply.creationTime)
      : new Date();

    if (
      endDate.getHours() > endHour ||
      (endDate.getHours() === endHour && endDate.getMinutes() >= endMinute)
    ) {
      endDate.setDate(endDate.getDate() + 1);
    }
    endDate.setHours(0, 0, 0, 0);

    const diffTime = endDate.getTime() - startDate.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  }

  isUnread(inquiryMessageVsUser: InquiryMessageVsUser[]): boolean {
    return inquiryMessageVsUser
      ? inquiryMessageVsUser.some((res) => !res.viewed)
      : false;
  }

  getExportColumn() {
    return [
      {
        key: "ticketNo",
        label: this.tl.instant("inquiry.ticketNo"),
        selected: true,
      },
      {
        key: "creationTime",
        label: this.tl.instant("inquiry.date"),
        selected: true,
      },
      {
        key: "status",
        label: this.tl.instant("inquiry.statusInquiry"),
        selected: true,
      },
      { key: "type", label: this.tl.instant("inquiry.type"), selected: true },
      {
        key: "fromUser.name",
        label: this.tl.instant("inquiry.from"),
        selected: true,
      },
      {
        key: "toUser.name",
        label: this.tl.instant("inquiry.to"),
        selected: true,
      },
      {
        key: "subject",
        label: this.tl.instant("inquiry.subject"),
        selected: true,
      },
      { key: "rate", label: this.tl.instant("inquiry.rating"), selected: true },
      {
        key: "replyDate",
        label: this.tl.instant("inquiry.replyDate"),
        selected: true,
      },
      {
        key: "receiveDays",
        label: this.tl.instant("inquiry.receiveDays"),
        selected: true,
      },
      {
        key: "message",
        label: this.tl.instant("inquiry.message"),
        selected: true,
      },
      {
        key: "action",
        label: this.tl.instant("inquiry.action"),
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

      const apiUrl = "/inquiry/exportInquiryExcel"; // Your API endpoint

      const filename = this.typeEnum.toString() + ".xlsx"; // The filename for download

      this.isLoading = true;

      this.excelDownloadService
        .downloadFileEXCEL(apiUrl, command, filename)
        .subscribe(
          (blob) => {
            this.excelDownloadService.triggerDownload(blob, filename);
            this.isLoading = false;
          },
          (error) => {
            this.sweetAlertService.errorMessage("download");
            this.isLoading = false;
          },
        );
    });
  }

  exportPdf(): void {
    if (this.isLoading || this.page.empty) {
      return;
    }

    const availableColumns = this.getExportColumn();

    const modalRef = this.modalService.open(ExportColumnModalComponent, {
      size: "md",
    });

    modalRef.componentInstance.columns = availableColumns;

    modalRef.result.then((selectedKeys: string[]) => {
      if (!selectedKeys.length) return;

      const command = this.getCommand();
      command.selectedColumns = selectedKeys;

      const apiUrl = "/inquiry/exportInquiryPdf"; // make sure endpoint is PDF one

      this.isLoading = true;

      const filename = this.typeEnum.toString(); // The filename for download

      this.excelDownloadService
        .downloadFilePDF(apiUrl, command, filename)
        .subscribe(
          (blob: Blob) => {
            // Create a Blob URL from the response
            const fileURL = URL.createObjectURL(blob);

            // Open PDF in new tab for preview
            window.open(fileURL);

            this.isLoading = false;
          },
          (error) => {
            this.sweetAlertService.errorMessage("download");
            this.isLoading = false;
          },
        );
    });
  }

  protected readonly GetUserByRoleQuery = GetUserByRoleQuery;
  protected readonly UserDto = UserDto;

  getFirstReply(inquiry: InquiryDto): InquiryMessage | null {
    const createdTime = new Date(inquiry.creationTime);
    const creatorId = inquiry.fromUser?.id;

    if (!inquiry.inquiryMessages || !creatorId) return null;

    const sortedReplies = inquiry.inquiryMessages
      .filter(
        (msg) =>
          msg.user &&
          msg.user.id !== creatorId &&
          msg.creationTime &&
          !msg.autoReply,
      )
      .sort(
        (a, b) =>
          new Date(a.creationTime).getTime() -
          new Date(b.creationTime).getTime(),
      );

    return sortedReplies.length > 0 ? sortedReplies[0] : null;
  }

  startInquiryPolling() {
    this.pollingSubscription = interval(60000) // every 10 seconds
      .pipe(
        switchMap(() =>
          document.visibilityState === "visible"
            ? this.inquiryControllerService.getPagedInquiryPost(
                this.getCommand(),
              )
            : of(null),
        ),
      )
      .subscribe(
        (res) => {
          if (res) {
            this.updateInquiryInbox(res);
          }
        },
        (error) => {
          console.error("Error fetching inquiry count:", error);
        },
      );
  }

  stopInquiryPolling() {
    if (this.pollingSubscription) {
      this.pollingSubscription.unsubscribe();
    }
  }

  updateInquiryInbox(res) {
    this.page = res;
    this.totalItems = res?.totalElements;
  }
}
