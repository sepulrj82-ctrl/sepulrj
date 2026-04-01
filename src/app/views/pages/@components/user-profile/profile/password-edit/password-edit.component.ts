import { Component, OnInit, ViewChild } from "@angular/core";
import { FormBuilder, FormsModule, NgForm } from "@angular/forms";
import { NgClass, NgForOf, NgIf } from "@angular/common";
import {
  ChangeUserPasswordCommand,
  UserControllerService,
  UserDto,
} from "../../../../../../@services/gen";
import { AuthService } from "../../../../../../@services/auth-service";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { validatePassword } from "../../../../../../core/validators/password-validator";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { OtpComponent } from "../../../../@shared/otp/otp.component";
import { Router } from "@angular/router";
import Swal from "sweetalert2";
import { LangService } from "../../../../../../@services/lang.service";
import {BtnProcessComponent} from "../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-password-edit",
  standalone: true,
    imports: [
        FormsModule,
        NgClass,
        NgIf,
        BtnSpinnerComponent,
        NgForOf,
        TranslatePipe,
        OtpComponent,
        BtnProcessComponent,
    ],
  templateUrl: "./password-edit.component.html",
  styleUrl: "./password-edit.component.scss",
})
export class PasswordEditComponent implements OnInit {
  passwordVisible1: boolean = false;
  passwordVisible2: boolean = false;
  passwordVisible3: boolean = false;
  passwordMismatch: boolean = false;
  passwordErrors: string[] = [];
  methods: any[] = [];
  userDto: UserDto;
  action: String = "view";
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  password: ChangeUserPasswordCommand = {
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  };
  @ViewChild(OtpComponent) otpModal: OtpComponent;
  @ViewChild("form") form!: NgForm;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private sweetAlertService: SweetAlertService,
    private tl: TranslateService,
    private langService: LangService
  ) {}

  ngOnInit(): void {
    this.isLoading = true;
    this.userDto = this.authService.getUser();
    this.getUserProfile();
  }

  getUserProfile() {
    this.userControllerService.getUserByUuidGet(this.userDto.uuid).subscribe(
      (res) => {
        this.userDto = res;
        this.isLoading = false;
      },
      (error) => {
        console.log(error);
      }
    );
  }

  validatePasswords() {
    this.passwordMismatch =
      this.password.newPassword !== this.password.confirmPassword;
  }

  validateNewPassword() {
    this.validatePasswords();
    this.passwordErrors = validatePassword(this.tl, this.password.newPassword);
    console.log(this.passwordErrors);
  }

  prepare(): ChangeUserPasswordCommand {
    let _model: ChangeUserPasswordCommand = {
      ...this.password,
    } as ChangeUserPasswordCommand;
    _model.userUuid = this.userDto.uuid;

    return _model;
  }

  onSubmit(form: NgForm) {
    this.methods = [];
    if (this.userDto.userProfile.isEmailVerified) {
      this.methods.push("EMAIL");
    }
    if (this.userDto.userProfile.isPhoneVerified) {
      this.methods.push("SMS");
    }

    // Turn off secure word verification
    this.methods.push("SECUREWORD");

    if (this.isSubmitting) {
      return;
    }

    if (
      form.invalid ||
      this.passwordMismatch ||
      this.passwordErrors.length > 0
    ) {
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

  onReset(form: NgForm) {
    this.password = {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    };

    this.passwordErrors = [];
    form.form.markAsUntouched();
  }

  openOtpModal() {
    this.otpModal.open();
  }

  handleOtp(otpResult: boolean) {
    this.isSubmitting = false;

    if (otpResult) {
      const _command = this.prepare();
      this.userControllerService.changeUserPasswordPost(_command).subscribe(
        (res) => {
          this.isSubmitting = false;
          this.sweetAlertService.successMessage("update");
          this.onReset(this.form);
          this.router.navigateByUrl("/user-profile/profile/profile-edit");
        },
        (error) => {
          this.isSubmitting = false;
          this.sweetAlertService.errorMessage("update", error?.error?.message);
        }
      );
      this.resetMethodOptions();
    }
  }

  handleOtpCancel() {
    this.isSubmitting = false;
    this.resetMethodOptions();
  }

  resetMethodOptions() {
    this.methods = [];
  }

  errorMessage(errorCode, isModal?) {
    const errorMessage = this.langService.getBackendErrorMessage(errorCode);

    if (isModal) {
      Swal.fire(
        this.langService.getBackendErrorMessage("error"),
        errorMessage,
        "error"
      );
    }

    return errorMessage;
  }
}
