import { Component, OnInit, ViewChild } from "@angular/core";
import {
  ApiResponseDto,
  CommonControllerService,
  CountryCode,
  StateCode,
  UpsertUserProfileCommand,
  UserControllerService,
  UserDto,
  UserProfileDto,
} from "../../../../../../@services/gen";
import {
  FormBuilder,
  FormsModule,
  NgForm,
  ReactiveFormsModule,
} from "@angular/forms";
import { AuthService } from "../../../../../../@services/auth-service";
import { NgClass, NgIf, UpperCasePipe } from "@angular/common";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { TranslatePipe } from "@ngx-translate/core";
import { OtpComponent } from "../../../../@shared/otp/otp.component";
import { NgbTooltipModule } from "@ng-bootstrap/ng-bootstrap";
import Swal from "sweetalert2";
import { LangService } from "../../../../../../@services/lang.service";
import { AddressComponent } from "../../../../@shared/address/address.component";
import { CurrentUserDto } from "../../../../../../@models/current-user.dto";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-profile-edit",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    NgIf,
    NgClass,
    SpinnerComponent,
    TranslatePipe,
    OtpComponent,
    NgbTooltipModule,
    UpperCasePipe,
    AddressComponent,
    BtnProcessComponent,
  ],
  templateUrl: "./profile-edit.component.html",
  styleUrl: "./profile-edit.component.scss",
})
export class ProfileEditComponent implements OnInit {
  currentUser: CurrentUserDto;
  userDto: UserDto;
  action: String = "view";
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  states: StateCode[] = [];
  countries: CountryCode[] = [];
  methods: any[] = [];
  currentVerifiedPhoneNo;
  currentVerifiedEmail;

  isPhoneEditable = false;
  isEmailEditable = false;

  phoneWithoutPrefix: string = "";

  @ViewChild(OtpComponent) otpModal: OtpComponent;
  @ViewChild("addressComponent") addressComponent: AddressComponent;

  constructor(
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private fb: FormBuilder,
    private commonControllerService: CommonControllerService,
    private sweetAlertService: SweetAlertService,
    private langService: LangService,
  ) {
    this.getState();
    this.getCountry();
  }

  ngOnInit(): void {
    this.isLoading = true;
    this.currentUser = this.authService.getCurrentUser();
    this.getUserProfile();
  }

  getUserProfile() {
    this.userControllerService
      .getUserByUuidGet(this.currentUser.uuid)
      .subscribe(
        (res) => {
          this.userDto = res;
          if (this.userDto.userProfile.isEmailVerified == true) {
            this.currentVerifiedEmail = this.userDto.userProfile.email;
          }

          if (this.userDto.userProfile.isPhoneVerified === true) {
            this.currentVerifiedPhoneNo = this.userDto.userProfile.phone;
          }

          // const phone = this.userDto.userProfile.phone || "";
          // if (phone.startsWith("+60")) {
          //   this.userDto.userProfile.phone = phone.substring(3);
          // } else if (phone.startsWith("60")) {
          //   this.userDto.userProfile.phone = phone.substring(2);
          // } else if (phone.startsWith("0")) {
          //   this.userDto.userProfile.phone = phone.substring(1);
          // } else {
          //   this.userDto.userProfile.phone = phone;
          // }

          this.changeEmail();
          this.changePhone();
          this.isLoading = false;
        },
        (error) => {
          console.log(error);
        },
      );
  }

  prepare(): UpsertUserProfileCommand {
    let _model = { ...this.userDto.userProfile } as UserProfileDto;

    if (_model.email != this.currentVerifiedEmail) {
      _model.isEmailVerified = false;
    }
    if (_model.phone != this.currentVerifiedPhoneNo) {
      _model.isPhoneVerified = false;
    }

    if (_model.stateId) {
      _model.stateName = this.getStateById(_model.stateId)?.description;
    }

    if (_model.countryId) {
      _model.countryName = this.getCountryById(_model.countryId)?.description;
    }

    return { dto: _model, userUuid: this.userDto.uuid };
  }

  onView(): void {
    this.getUserProfile();
    this.action = "view";
  }

  onEdit(): void {
    this.action = "edit";
  }

  onSubmit(form: NgForm) {
    this.methods = [];

    this.methods.push("EMAIL");
    this.methods.push("SMS");

    this.methods.push("UPDATE");

    if (this.isSubmitting) {
      return;
    }

    const isChildValid = this.addressComponent.validateForm();

    if (!form.form.valid || !isChildValid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      this.errorMessage("C000", true);
      return;
    }

    this.sweetAlertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        this.openOtpModal();
      } else {
        this.isSubmitting = false;
      }
    });
  }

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

  openOtpModal() {
    console.log(this.userDto);
    this.otpModal.open();
  }

  handleOtp(otpResult: ApiResponseDto) {
    this.isSubmitting = false;

    console.log("API", otpResult);

    if (otpResult.status) {
      if (this.methods.includes("UPDATE")) {
        const _command = this.prepare();

        if (otpResult?.data) {
          console.log(otpResult?.data);
          _command.dto.isPhoneVerified = otpResult?.data["isPhoneVerified"];
          _command.dto.isEmailVerified = otpResult?.data["isEmailVerified"];
        }
        this.userControllerService.upsertUserProfilePost(_command).subscribe(
          (res) => {
            this.userDto = res;
            this.getUserProfile();
            this.isSubmitting = false;
            this.onView();
            this.sweetAlertService.successMessage("update");
          },
          (error) => {
            this.isSubmitting = false;
            this.sweetAlertService.errorMessage(
              "update",
              error?.error?.message,
            );
          },
        );
      } else {
        this.getUserProfile();
      }
      this.resetMethodOptions();
    }
  }

  onVerifyEmail() {
    this.methods.push("EMAIL", "SECUREWORD");
    console.log(this.methods);
    this.openOtpModal();
  }

  onVerifyPhone() {
    this.methods.push("SMS", "SECUREWORD");
    this.openOtpModal();
  }

  handleOtpCancel() {
    this.isSubmitting = false;
    this.resetMethodOptions();
  }

  resetMethodOptions() {
    this.methods = [];
  }

  changeEmail() {
    if (this.userDto?.userProfile?.email != this.currentVerifiedEmail) {
      this.userDto.userProfile.isEmailVerified = false;
      this.isPhoneEditable = false;
    } else {
      this.userDto.userProfile.isEmailVerified = true;
      this.isPhoneEditable = true;
    }
  }

  changePhone() {
    if (this.userDto.userProfile.phone != this.currentVerifiedPhoneNo) {
      this.userDto.userProfile.isPhoneVerified = false;
      this.isEmailEditable = false;
    } else {
      this.userDto.userProfile.isPhoneVerified = true;
      this.isEmailEditable = true;
    }
  }

  errorMessage(errorCode, isModal?) {
    const errorMessage = this.langService.getBackendErrorMessage(errorCode);

    if (isModal) {
      Swal.fire(
        this.langService.getBackendErrorMessage("error"),
        errorMessage,
        "error",
      );
    }

    return errorMessage;
  }
}
