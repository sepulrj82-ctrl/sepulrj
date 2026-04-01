import {Component, OnDestroy, OnInit} from "@angular/core";
import {
  AppConfigControllerService,
  Inquiry, InquiryAction,
  InquiryControllerService,
  InquiryDto,
  InquiryMessage,
  UpsertInquiryCommand, User,
  UserControllerService,
  UserDto,
} from "../../../../../@services/gen";
import {SweetAlertService} from "../../../../../@services/sweet-alert.service";
import {ActivatedRoute, NavigationStart, Router} from "@angular/router";
import {AuthService} from "../../../../../@services/auth-service";
import {DatePipe, NgClass, NgForOf, NgIf, TitleCasePipe,} from "@angular/common";
import {FormsModule, NgForm} from "@angular/forms";
import {BtnSpinnerComponent} from "../../../@shared/btn-spinner/btn-spinner.component";
import {SpinnerComponent} from "../../../@shared/spinner/spinner.component";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {forkJoin, Subscription} from "rxjs";
import {FeedbackModalService} from "../../../../../@services/feedback-modal.service";
import TypeEnum = InquiryDto.TypeEnum;

@Component({
  selector: "app-read",
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    NgIf,
    NgForOf,
    BtnSpinnerComponent,
    SpinnerComponent,
    NgClass,
    TitleCasePipe,
    TranslatePipe,
  ],
  templateUrl: "./read.component.html",
  styleUrl: "./read.component.scss",
})
export class ReadComponent implements OnInit, OnDestroy {
  uuid: any;
  inquiryDto: InquiryDto;
  userDto: any;
  isSubmitting: boolean = false;
  isLoading: boolean = false;
  statuses: { key: string; value: string }[] = [];
  tempStatus: InquiryDto.StatusEnum;
  tempType: InquiryDto.TypeEnum;
  tempAssignee: number;
  userList: UserDto[];
  stars = [];
  typeEnum: InquiryDto.TypeEnum;
  zoomedImageUrl: string | null = null;
  activeTab: string = "messages";

  private routerSubscription: Subscription;

  constructor(
    private inquiryControllerService: InquiryControllerService,
    private sweetAlertService: SweetAlertService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private tl: TranslateService,
    private appConfigControllerService: AppConfigControllerService,
    private fm: FeedbackModalService,
  ) {
    this.statuses = Object.entries(InquiryDto.StatusEnum).map(
      ([key, value]) => ({
        key,
        value,
      }),
    );
  }

  ngOnInit() {
    this.userDto = this.authService.getUser();
    this.getStarSetting();

    const allowedTypes = [
      TypeEnum.Inquiry,
      TypeEnum.Feedback,
      TypeEnum.Complaint,
      TypeEnum.Inbox,
    ] as const;

    this.route.queryParams.subscribe((params) => {
      this.uuid = params["id"];

      const typeParam = params["type"];
      this.typeEnum = allowedTypes.includes(typeParam)
        ? (typeParam as InquiryDto.TypeEnum)
        : InquiryDto.TypeEnum.Inbox;

      this.tempType = this.typeEnum;
      if (this.uuid) {
        this.getInquiry();
        this.getUserByRole();
      }
    });

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.handleLeave();
      }
    });
  }

  ngOnDestroy() {
    this.handleLeave();
    this.routerSubscription?.unsubscribe();
  }

  private handleLeave() {
    if (
      this.inquiryDto?.fromUser?.id == this.userDto.id &&
      this.inquiryDto?.status == InquiryDto.StatusEnum.Resolved &&
      !this.inquiryDto?.survey
    ) {
      this.fm
        .openFeedback(this.inquiryDto?.pointOfInterest?.id)
        .then((feedback) => {
          console.log(feedback);
          if (feedback) {
            console.log("submit", feedback);
            this.inquiryDto.survey = true;
            this.onUpdateSurvey();
          } else {
            console.log("cancelled");
          }
        });
    }
  }

  switchTab(tab: string): void {
    this.activeTab = tab;
  }

  getInquiry() {
    this.isLoading = true;
    this.inquiryControllerService
      .getInquiryByUuidGet(this.uuid, this.userDto.uuid)
      .subscribe(
        (res) => {
          this.inquiryDto = res;
          this.tempStatus = this.inquiryDto.status;
          this.tempAssignee = this.inquiryDto?.toUser?.id;

          // if (
          //   res.fromUser.id == this.userDto.id &&
          //   res.status == InquiryDto.StatusEnum.Resolved &&
          //   this.inquiryDto.survey == false
          // ) {
          //   this.fm
          //     .openFeedback(this.inquiryDto?.pointOfInterest?.id)
          //     .then((feedback) => {
          //       console.log(feedback);
          //       if (feedback) {
          //         console.log("submit", feedback);
          //         this.inquiryDto.survey = true;
          //
          //         this.onUpdateSurvey();
          //       } else {
          //         console.log("cancelled");
          //       }
          //     });
          // }

          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
        },
      );
  }

  onReply() {
    if (this.userDto.roles.includes(UserDto.RoleEnum.RoleAdmin.toString())) {
      this.router.navigateByUrl(
        "/admin/inquiry/compose?id=" + this.uuid + "&type=" + this.typeEnum,
      );
    } else {
      this.router.navigateByUrl(
        "/inquiry/compose?id=" + this.uuid + "&type=" + this.typeEnum,
      );
    }
  }

  prepareResolved(): UpsertInquiryCommand {
    let _model: Inquiry = { ...this.inquiryDto } as InquiryDto;

    //Update
    if (this.uuid) {
      _model.id = this.inquiryDto.id;
      delete _model.creationTime;

      _model.status = InquiryDto.StatusEnum.Resolved;
      _model.survey = true;

      let inquiryMessage = {
        message:
          this.userDto?.fullName +
          " has updated the issue status to " +
          this.getStatusBadge(_model.status),
        user: { id: this.userDto.id },
      } as InquiryMessage;

      _model.inquiryMessages.push(inquiryMessage);
    }

    return { inquiry: _model };
  }

  onResolve() {
    this.sweetAlertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        this.isLoading = true;
        const _command = this.prepareResolved();

        this.inquiryControllerService.upsertInquiryPost(_command).subscribe(
          (res) => {
            this.inquiryDto = res;
            this.uuid = res.uuid;
            this.isSubmitting = false;
            this.isLoading = false;

            this.sweetAlertService.successMessage("update");

            if (
              this.userDto.roles.includes(UserDto.RoleEnum.RoleAdmin.toString())
            ) {
              this.router.navigateByUrl(
                "/admin/inquiry/read?id=" +
                  this.uuid +
                  "&type=" +
                  this.typeEnum,
              );
            } else {
              this.router.navigateByUrl(
                "/inquiry/read?id=" + this.uuid + "&type=" + this.typeEnum,
              );
            }

            this.getInquiry();

            this.fm.openFeedback(this.inquiryDto?.pointOfInterest?.id);
          },
          (error) => {
            this.isSubmitting = false;
            this.isLoading = false;
            this.sweetAlertService.errorMessage("update");
          },
        );
      } else {
        this.isSubmitting = false;
      }
    });
  }

  getInitials(name: string): string {
    const nameParts = name.trim().split(/\s+/); // Split by spaces (handles multiple spaces)
    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase(); // First and second name initials
    }
    return nameParts[0][0].toUpperCase(); // If only one name exists
  }

  protected readonly InquiryDto = InquiryDto;

  prepare(reason?: String): UpsertInquiryCommand {
    let _model: Inquiry = { ...this.inquiryDto } as InquiryDto;

    _model.id = this.inquiryDto.id;
    delete _model.creationTime;

    if (this.tempStatus == InquiryDto.StatusEnum.New) {
      _model.status = InquiryDto.StatusEnum.InProgress;
    } else {
      _model.status = this.tempStatus;
    }

    _model.type = this.tempType;

    this.typeEnum = _model.type;

    if (this.tempStatus != this.inquiryDto.status) {
      let inquiryMessage = {
        message:
          this.userDto?.fullName +
          " has updated the issue status to " +
          this.getStatusBadge(_model.status),
        user: { id: this.userDto.id },
      } as InquiryMessage;

      _model.inquiryMessages.push(inquiryMessage);
    }

    if (reason) {
      let inquiryAction = {
        message: reason,
        user: { id: this.userDto.id },
      } as InquiryAction;

      _model.inquiryActions.push(inquiryAction);
    }

    if (this.tempAssignee) {
      _model.toUser = { id: this.tempAssignee } as User;
    }

    return { inquiry: _model };
  }

  getStatusBadge(status: string): string {
    const formattedStatus = status
      .toLowerCase()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase()); // Capitalize each word

    let badgeClass = "";
    switch (status) {
      case "NEW":
        badgeClass = "bg-primary";
        break;
      case "IN_PROGRESS":
        badgeClass = "bg-warning";
        break;
      default:
        badgeClass = "bg-success";
    }

    return `<span class="badge rounded-pill px-3 ${badgeClass}">${formattedStatus}</span>`;
  }

  onUpdateSurvey() {
    const _command = this.prepare();

    this.inquiryControllerService.upsertInquiryPost(_command).subscribe(
      (res) => {
        // this.getInquiry();
        window.location.reload();
      },
      (error) => {},
    );
  }

  onUpdateStatus(form: NgForm) {
    console.log(form);
    if (this.isSubmitting) {
      return;
    }

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    this.sweetAlertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        this.isLoading = true;

        const _command = this.prepare();

        this.inquiryControllerService.upsertInquiryPost(_command).subscribe(
          (res) => {
            this.inquiryDto = res;
            this.uuid = res.uuid;
            this.isSubmitting = false;
            this.isLoading = false;
            this.sweetAlertService.successMessage("update");

            if (
              this.userDto.roles.includes(UserDto.RoleEnum.RoleAdmin.toString())
            ) {
              this.router.navigateByUrl(
                "/admin/inquiry/read?id=" +
                  this.uuid +
                  "&type=" +
                  this.typeEnum,
              );
            } else {
              this.router.navigateByUrl(
                "/inquiry/read?id=" + this.uuid + "&type=" + this.typeEnum,
              );
            }

            this.getInquiry();
          },
          (error) => {
            this.isSubmitting = false;
            this.isLoading = false;
            this.sweetAlertService.errorMessage("update");
          },
        );
      } else {
        this.isSubmitting = false;
        this.isLoading = false;
      }
    });
  }

  getAllowUpdateStatus() {
    if (this.inquiryDto.id) {
      if (
        this.userDto.roles.includes(UserDto.RoleEnum.RoleAdmin.toString()) ||
        this.userDto.roles.includes(UserDto.RoleEnum.RoleMsd.toString())
      ) {
        return true;
      }
    }

    return false;
  }

  displayBtnResolved() {
    if (this.inquiryDto.id) {
      if (
        this.userDto.roles.includes(UserDto.RoleEnum.RoleContributor.toString())
      ) {
        return true;
      }
    }

    return false;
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

  getStarSetting() {
    this.appConfigControllerService
      .getAppConfigByKeyGet("feedback.totalStars")
      .subscribe((res) => {
        this.stars = Array(+res.value).fill(0);
      });
  }

  isImage(url: string): boolean {
    return /\.(jpeg|jpg|gif|png|webp|bmp)$/i.test(url);
  }

  openImageViewer(url: string): void {
    this.zoomedImageUrl = url;
  }

  userColorMap = new Map<string, string>();
  colorList = [
    "bg-primary",
    "bg-warning",
    "bg-secondary",
    "bg-danger",
    "bg-success",
    "bg-info",
  ];

  getUserColor(userId: string): string {
    if (!this.userColorMap.has(userId)) {
      const nextColor =
        this.colorList[this.userColorMap.size % this.colorList.length];
      this.userColorMap.set(userId, nextColor);
    }
    return this.userColorMap.get(userId)!;
  }

  onActionLog() {
    this.sweetAlertService.actionLog().then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        this.isLoading = true;

        const _command = this.prepare(result.value);

        this.inquiryControllerService.upsertInquiryPost(_command).subscribe(
          (res) => {
            this.inquiryDto = res;
            this.uuid = res.uuid;
            this.isSubmitting = false;
            this.isLoading = false;
            this.sweetAlertService.successMessage("update");

            if (
              this.userDto.roles.includes(UserDto.RoleEnum.RoleAdmin.toString())
            ) {
              this.router.navigateByUrl(
                "/admin/inquiry/read?id=" +
                  this.uuid +
                  "&type=" +
                  this.typeEnum,
              );
            } else {
              this.router.navigateByUrl(
                "/inquiry/read?id=" + this.uuid + "&type=" + this.typeEnum,
              );
            }

            this.getInquiry();
          },
          (error) => {
            this.isSubmitting = false;
            this.isLoading = false;
            this.sweetAlertService.errorMessage("update");
          },
        );
      } else {
        this.isSubmitting = false;
        this.isLoading = false;
      }
    });
  }

  protected readonly UserDto = UserDto;

  onRead(id) {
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

  openLink(link: string) {
    window.open(link, "_blank");
  }

  getDisabled(type: "COMPLAINT" | "FEEDBACK" | "INBOX" | "INQUIRY") {
    if (type == InquiryDto.TypeEnum.Inbox) {
      return true;
    } else {
      return false;
    }
  }

  get sortedMessages() {
    return this.inquiryDto?.inquiryMessages?.slice().sort((a, b) => {
      const dateDiff =
        new Date(b.creationTime).getTime() - new Date(a.creationTime).getTime();

      // If dates are equal, sort by id descending
      if (dateDiff === 0) {
        return b.id - a.id;
      }

      return dateDiff;
    });
  }
}
