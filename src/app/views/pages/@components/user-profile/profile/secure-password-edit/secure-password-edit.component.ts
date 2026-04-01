import { Component, OnInit, ViewChild } from "@angular/core";
import { FormBuilder, FormsModule, NgForm } from "@angular/forms";
import { NgClass, NgForOf, NgIf } from "@angular/common";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import {
  ChangeUserSecureWordCommand,
  UserControllerService,
  UserDto,
} from "../../../../../../@services/gen";
import { AuthService } from "../../../../../../@services/auth-service";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { TranslatePipe } from "@ngx-translate/core";
import { OtpComponent } from "../../../../@shared/otp/otp.component";
import { Router } from "@angular/router";
import Swal from "sweetalert2";
import { LangService } from "../../../../../../@services/lang.service";
import {BtnProcessComponent} from "../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-secure-password-edit",
  standalone: true,
    imports: [
        FormsModule,
        NgClass,
        BtnSpinnerComponent,
        NgForOf,
        NgIf,
        TranslatePipe,
        OtpComponent,
        BtnProcessComponent,
    ],
  templateUrl: "./secure-password-edit.component.html",
  styleUrl: "./secure-password-edit.component.scss",
})
export class SecurePasswordEditComponent implements OnInit {
  passwordVisible1: boolean = false;
  secureWordError: string[] = [];
  userDto: UserDto;
  action: String = "view";
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  methods: any[] = [];
  secureWord: ChangeUserSecureWordCommand = {
    newSecureWord: "",
    password: "",
  };
  @ViewChild(OtpComponent) otpModal: OtpComponent;
  @ViewChild("form") form!: NgForm;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private sweetAlertService: SweetAlertService,
    private langService: LangService,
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
      },
    );
  }

  validateNewSecureWord() {
    const newSecureWord = this.secureWord.newSecureWord;
    this.secureWordError = [];
    if (newSecureWord.length < 8) {
      this.secureWordError.push(
        "U011: Kata Keselamatan mesti sekurang-kurangnya 8 aksara.",
      );
    }
    if (!/[a-z]/.test(newSecureWord)) {
      this.secureWordError.push(
        "U012: Kata Keselamatan mesti mengandungi sekurang-kurangnya satu huruf kecil.",
      );
    }
    if (!/[A-Z]/.test(newSecureWord)) {
      this.secureWordError.push(
        "U013: Kata Keselamatan mesti mengandungi sekurang-kurangnya satu huruf besar.",
      );
    }
    if (!/[0-9]/.test(newSecureWord)) {
      this.secureWordError.push(
        "U014: Kata Keselamatan mesti mengandungi sekurang-kurangnya satu nombor.",
      );
    }
    if (/[\W_]/.test(newSecureWord)) {
      // Checks for special characters
      this.secureWordError.push(
        "U015: Kata Keselamatan tidak boleh mengandungi aksara khas.",
      );
    }
  }

  prepare(): ChangeUserSecureWordCommand {
    let _model: ChangeUserSecureWordCommand = {
      ...this.secureWord,
    } as ChangeUserSecureWordCommand;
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

    if (form.invalid || this.secureWordError.length > 0) {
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
    this.secureWord = {
      newSecureWord: "",
      password: "",
    };

    this.secureWordError = [];

    form.form.markAsUntouched();
  }

  openOtpModal() {
    this.otpModal.open();
  }

  handleOtp(otpResult: boolean) {
    this.isSubmitting = false;

    if (otpResult) {
      const _command = this.prepare();

      this.userControllerService.changeUserSecureWordPost(_command).subscribe(
        (res) => {
          this.isSubmitting = false;
          this.sweetAlertService.successMessage("update");
          this.router.navigateByUrl("/user-profile/profile/profile-edit");
        },
        (error) => {
          this.isSubmitting = false;
          this.sweetAlertService.errorMessage("update", error?.error?.message);
        },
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
        "error",
      );
    }

    return errorMessage;
  }
}
