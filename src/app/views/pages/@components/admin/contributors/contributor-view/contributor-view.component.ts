import { Component, OnInit } from "@angular/core";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { FormsModule } from "@angular/forms";
import {
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
  DatePipe,
  JsonPipe,
} from "@angular/common";
import {
  NgbAlert,
  NgbNav,
  NgbNavContent,
  NgbNavItem,
  NgbNavLink,
  NgbNavOutlet,
} from "@ng-bootstrap/ng-bootstrap";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import {
  ActivateUserCommand,
  ApproveUserCommand,
  ContributorControllerService,
  SyncContributorServiceDto,
  UserControllerService,
  UserDto,
} from "../../../../../../@services/gen";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";
import { ContributorPreEligibilityTabComponent } from "./pre-eligibility-tab/contributor-pre-eligibility-tab.component";

@Component({
  selector: "app-contributor-edit",
  standalone: true,
  imports: [
    BtnSpinnerComponent,
    FormsModule,
    NgForOf,
    RouterLink,
    NgIf,
    CardHeaderComponent,
    CardComponent,
    CardContentComponent,
    CardFooterComponent,
    NgSwitch,
    NgSwitchCase,
    NgbAlert,
    TranslatePipe,
    BtnProcessComponent,
    NgbNav,
    NgbNavItem,
    NgbNavLink,
    NgbNavContent,
    NgbNavOutlet,
    DatePipe,
    JsonPipe,
    ContributorPreEligibilityTabComponent,
  ],
  templateUrl: "./contributor-view.component.html",
  styleUrl: "./contributor-view.component.scss",
})
export class ContributorViewComponent implements OnInit {
  userUuid: string | null = null;
  userDto: UserDto;
  isSubmitting: boolean = false;
  isLoading: boolean = false;
  isLcmsLink: boolean = false;
  activeTab: number = 1;
  contributorAccounts: any[] = [];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private userControllerService: UserControllerService,
    private contributorControllerService: ContributorControllerService,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.userUuid = params["userUuid"] ? params["userUuid"] : null;
      this.initSyncLcms();
      this.getContributorAccount(this.userUuid);
    });
  }

  initSyncLcms() {
    this.isLoading = true;
    this.contributorControllerService
      .syncLcmsContributorDataGet(this.userUuid)
      .subscribe(
        (res) => {
          this.getUser();
        },
        (error) => {
          this.getUser();
        },
      );
  }

  getUser() {
    this.isLoading = true;

    this.userControllerService.getUserByUuidGet(this.userUuid).subscribe(
      (res) => {
        this.userDto = res;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
        console.log(error);
      },
    );
  }

  prepareApprove(): ApproveUserCommand {
    const _command: ApproveUserCommand = {
      userUuid: this.userDto.uuid,
      registrationStatus: UserDto.RegistrationStatusEnum.Approved,
      active: true,
    };
    return _command;
  }

  prepareReject(reason: string): ApproveUserCommand {
    const _command: ApproveUserCommand = {
      userUuid: this.userDto.uuid,
      registrationStatus: UserDto.RegistrationStatusEnum.Rejected,
      active: false,
      reason: reason,
    };
    return _command;
  }

  onApprove() {
    if (this.isSubmitting) {
      return;
    }

    this.sweetAlertService.confirmApprovalAction().then((result) => {
      if (result.isConfirmed) {
        // Approve action
        this.isSubmitting = true;
        const _command = this.prepareApprove();

        this.userControllerService.approveUserPost(_command).subscribe(
          (res) => {
            this.userDto = res;
            this.isSubmitting = false;
            this.sweetAlertService.successMessage("approve");
          },
          (error) => {
            this.isSubmitting = false;
            this.sweetAlertService.errorMessage("approve");
          },
        );
      } else if (result.isDenied) {
        this.onReject();
      }
    });
  }

  onReject() {
    if (this.isSubmitting) {
      return;
    }

    this.sweetAlertService.rejectReason().then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        const _rejectCommand = this.prepareReject(result.value);

        this.userControllerService.approveUserPost(_rejectCommand).subscribe(
          (res) => {
            this.userDto = res;
            this.isSubmitting = false;
            this.sweetAlertService.successMessage("reject");
          },
          (error) => {
            this.isSubmitting = false;
            this.sweetAlertService.errorMessage("reject");
          },
        );
      }
    });
  }

  onActivate() {
    if (this.isSubmitting) {
      return;
    }

    if (this.userDto?.active) {
      this.deactivateAccount();
    } else {
      this.activateAccount();
    }
  }

  activateAccount() {
    this.sweetAlertService.confirmActivateAction("activate").then((result) => {
      this.userControllerService
        .activateUserPost({
          userUuid: this.userDto.uuid,
        })
        .subscribe(
          (res) => {
            this.userDto = res;
            this.isSubmitting = false;
            this.sweetAlertService.successMessage("update");
          },
          (error) => {
            this.isSubmitting = false;
            this.sweetAlertService.errorMessage("update");
          },
        );
    });
  }

  deactivateAccount() {
    this.sweetAlertService
      .confirmActivateAction("deactivate")
      .then((result) => {
        if (result.isConfirmed) {
          this.userControllerService
            .deactivateUserPost({
              userUuid: this.userDto.uuid,
            })
            .subscribe((res) => {
              this.userDto = res;
              this.isSubmitting = false;
            });
        }
      });
  }

  onEdit() {
    this.router.navigateByUrl("/admin/users/edit?id=" + this.userUuid);
  }

  getContributorAccount(userUuid: string) {
    this.contributorControllerService
      .getPagedContributorAccountGet(userUuid, "")
      .subscribe(
        (res) => {
          console.log(res);
          this.contributorAccounts = res;
          this.isLcmsLink = res.length > 0;

          console.log(this.isLcmsLink);
        },
        (error) => {},
      );
  }

  syncContributor() {
    this.sweetAlertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        // Approve action
        this.isSubmitting = true;

        this.contributorControllerService
          .syncLcmsContributorDataGet(this.userUuid)
          .subscribe(
            (res) => {
              this.isSubmitting = false;
              this.sweetAlertService.successMessage("update");
              this.getUser();
            },
            (error) => {
              this.isSubmitting = false;
              this.sweetAlertService.errorMessage("update");
            },
          );
      } else if (result.isDenied) {
        this.onReject();
      }
    });
  }

  protected readonly UserDto = UserDto;

  unlockAccount() {
    this.sweetAlertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.userControllerService
          .unlockUserPost({
            userUuid: this.userDto.uuid,
          })
          .subscribe((res) => {
            this.userDto = res;
            this.isSubmitting = false;
          });
      }
    });
  }

  protected readonly SyncContributorServiceDto = SyncContributorServiceDto;
}
