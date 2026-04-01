import { Component, OnInit } from "@angular/core";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { NgClass, NgIf, NgSwitch, NgSwitchCase } from "@angular/common";
import { ActivatedRoute, Router } from "@angular/router";
import {
  ChangeUserPasswordCommand,
  CommonControllerService,
  ContributorControllerService,
  CountryCode,
  StateCode,
  UpsertUserCommand,
  User,
  UserControllerService,
  UserDto,
  UserProfileDto,
} from "../../../../../../@services/gen";
import { FormsModule, NgForm } from "@angular/forms";
import { AuthService } from "../../../../../../@services/auth-service";
import { validatePassword } from "../../../../../../core/validators/password-validator";
import { validateSecureWord } from "../../../../../../core/validators/secure-word-validator";
import { salutationModel } from "../../../../../../@models/salutation.model";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import RoleEnum = User.RoleEnum;
import RegistrationStatusEnum = User.RegistrationStatusEnum;
import { BtnProcessComponent } from "@views/pages/@shared/btn-process/btn-process.component";

@Component({
  selector: "app-users-edit",
  standalone: true,
  imports: [
    BtnSpinnerComponent,
    CardComponent,
    CardContentComponent,
    CardFooterComponent,
    CardHeaderComponent,
    NgIf,
    FormsModule,
    NgClass,
    TranslatePipe,
    NgSwitch,
    NgSwitchCase,
    BtnProcessComponent,
  ],
  templateUrl: "./users-edit.component.html",
  styleUrl: "./users-edit.component.scss",
})
export class UsersEditComponent implements OnInit {
  uuid: string | null = null;
  isEditMode: boolean = false;
  userDto: UserDto;
  isSubmitting: boolean = false;
  isLoading: boolean = false;
  passwordVisible2: boolean = false;
  passwordVisible3: boolean = false;
  passwordMismatch: boolean = false;
  passwordErrors: string[] = [];
  secureWordError: string[] = [];
  roles: { key: string; value: string }[] = [];
  states: StateCode[] = [];
  countries: CountryCode[] = [];

  password: ChangeUserPasswordCommand = {
    newPassword: "",
    confirmPassword: "",
  };

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private sweetAlertService: SweetAlertService,
    private userControllerService: UserControllerService,
    private commonControllerService: CommonControllerService,
    private contributorControllerService: ContributorControllerService,
    private tl: TranslateService,
  ) {
    this.roles = Object.entries(RoleEnum).map(([key, value]) => ({
      key,
      value,
    }));

    this.getState();
    this.getCountry();
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.uuid = params["userUuid"] ? params["userUuid"] : null;
      if (this.uuid) {
        this.isEditMode = true;
        this.getUser();
        this.getContributorAccount(this.uuid);
      } else {
        this.isEditMode = false;
        this.initUser();
      }
    });
  }

  initUser() {
    this.userDto = {
      registrationStatus: UserDto?.RegistrationStatusEnum?.New,
    } as UserDto;

    this.userDto.userProfile = {} as UserProfileDto;
  }

  getUser() {
    this.isLoading = true;
    this.userControllerService.getUserByUuidGet(this.uuid).subscribe(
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

  prepare(): UpsertUserCommand {
    let _model: User = { ...this.userDto } as User;

    if (_model.userProfile.stateId) {
      _model.userProfile.stateName = this.getStateById(
        _model.userProfile.stateId,
      )?.description;
    }

    if (_model.userProfile.countryId) {
      _model.userProfile.countryName = this.getCountryById(
        _model.userProfile.countryId,
      )?.description;
    }

    if (this.password.newPassword) {
      _model.password = this.password.newPassword;
    }

    //If Create
    if (!this.isEditMode) {
      _model.active = false;
      _model.registrationStatus = RegistrationStatusEnum.PendingApproval;
    }

    return { appUser: _model };
  }

  onSubmit(form: NgForm) {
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

        const _command = this.prepare();

        this.userControllerService.upsertAdminUserPost(_command).subscribe(
          (res) => {
            this.userDto = res;
            this.isSubmitting = false;
            this.sweetAlertService.successMessage(
              this.isEditMode ? "update" : "create",
            );
            this.router.navigateByUrl(
              "/admin/users/view?userUuid=" + this.userDto.uuid,
            );
          },
          (error) => {
            this.isSubmitting = false;
            this.sweetAlertService.errorMessage(
              this.isEditMode ? "update" : "create",
              error?.error?.message,
            );
          },
        );
      } else {
        this.isSubmitting = false;
      }
    });
  }

  protected readonly UserDto = UserDto;

  onBack() {
    if (this.uuid) {
      this.router.navigateByUrl("/admin/users/view?userUuid=" + this.uuid);
    } else {
      this.router.navigateByUrl("/admin/users/list");
    }
  }

  validatePasswords() {
    this.passwordMismatch =
      this.password.newPassword !== this.password.confirmPassword;
  }

  validateNewPassword() {
    if (!this.isEditMode) {
      this.validatePasswords();
      this.passwordErrors = validatePassword(
        this.tl,
        this.password.newPassword,
      );
    } else {
      if (this.password.newPassword || this.password.newPassword != "") {
        this.validatePasswords();
        this.passwordErrors = validatePassword(
          this.tl,
          this.password.newPassword,
        );
      }
    }
  }

  validateNewSecureWord() {
    this.secureWordError = validateSecureWord(this.tl, this.userDto.secureWord);
  }

  protected readonly salutations = salutationModel;
  isLcmsLink: boolean = false;

  getState() {
    this.commonControllerService.getStatesGet().subscribe(
      (res) => {
        this.states = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getStateById(id): StateCode {
    return this.states.find((s) => s.id == id);
  }

  getCountry() {
    this.commonControllerService.getCountriesGet().subscribe(
      (res) => {
        this.countries = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getCountryById(id): CountryCode {
    return this.countries.find((s) => s.id == id);
  }

  getContributorAccount(userUuid: string) {
    this.contributorControllerService
      .getPagedContributorAccountGet(
        userUuid,
        this.userDto.userProfile.militaryNo,
      )
      .subscribe(
        (res) => {
          console.log(res);
          this.isLcmsLink = res.length > 0;

          console.log(this.isLcmsLink);
        },
        (error) => {},
      );
  }
}
