import {NgClass, NgForOf, NgIf} from "@angular/common";
import {Component, OnInit} from "@angular/core";
import {ActivatedRoute, Router, RouterLink} from "@angular/router";
import {AuthControllerService} from "@services/gen";
import {FormsModule, NgForm} from "@angular/forms";
import Swal from "sweetalert2";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";
import {ErrorCodeConstants} from "./error-code.constants";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {NgbDropdown, NgbDropdownMenu, NgbDropdownToggle,} from "@ng-bootstrap/ng-bootstrap";
import {LangService, LanguageData, LanguageType,} from "@services/lang.service";
import {validatePassword} from "@core/validators/password-validator";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";

@Component({
  selector: "app-reset-password",
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    NgClass,
    NgForOf,
    NgIf,
    BtnSpinnerComponent,
    SpinnerComponent,
    TranslatePipe,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle,
  ],
  templateUrl: "./reset-password.component.html",
  styleUrl: "./reset-password.component.scss",
})
export class ResetPasswordComponent implements OnInit {
  reset: any = {
    password: "",
    confirmPassword: "",
    token: "",
  };
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  passwordVisible1: boolean = false;
  passwordVisible2: boolean = false;
  passwordMismatch: boolean = false;
  passwordErrors: string[] = [];
  errorMessage: string;
  token: string;
  showForm: boolean;
  lblResetBtn: string;
  currentLocale: string = "";
  languageList: LanguageData[] = [
    { code: "en", flag: "uk", label: "EN", value: LanguageType.English },
    { code: "ms", flag: "my", label: "BM", value: LanguageType.Malay },
  ];
  // Errors
  errorTitle: string;
  successTitle: string;
  minimumCharErr: string;
  minimumUpperCharErr: string;
  minimumSmallCharErr: string;
  minimumDigitsErr: string;
  minimumSpecialCharErr: string;
  easyPatternCharErr: string;
  resetMsg: string;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private as: AuthControllerService,
    private tl: TranslateService,
    protected ls: LangService,
  ) {}

  ngOnInit(): void {
    this.showForm = false;
    this.route.queryParams.subscribe((params) => {
      let token = params["token"];

      if (!token) {
        this.errorMessage = this.ls.getBackendErrorMessage("U001");

        Swal.fire(
          this.ls.getBackendErrorMessage("error"),
          this.errorMessage,
          "error",
        );

        this.router.navigate(["/auth/login"]);
        return;
      } else {
        this.token = token;
      }

      this.as.forgotPasswordValidateTokenPost(token).subscribe(
        (data) => {
          this.showForm = true;
        },
        (error) => {
          this.showForm = false;

          this.errorMessage = this.ls.getBackendErrorMessage(
            error.error.errorCode,
          );

          Swal.fire(
            this.ls.getBackendErrorMessage("error"),
            this.errorMessage,
            "error",
          );

          this.router.navigate(["/auth/login"]);
          return;
        },
      );
    });

    this.translateLabel();
  }

  translateLabel() {
    this.tl.stream("init.token").subscribe((res: string) => {
      const translation = this.tl.instant([
        "auth.resetPassword.detail.btnReset",
        "error.title",
        "error.auth.password.minimumChar",
        "error.auth.password.minimumUpperChar",
        "error.auth.password.minimumSmallChar",
        "error.auth.password.minimumDigits",
        "error.auth.password.minimumSpecialChar",
        "error.auth.password.easyPatternChar",
        "error.success",
        "error.auth.password.resetSuccess",
      ]);
      this.errorTitle = translation["error.title"];
      this.lblResetBtn = translation["auth.resetPassword.detail.btnReset"];
      this.successTitle = translation["error.success"];
      this.minimumCharErr = translation["error.password.minimumChar"];
      this.minimumUpperCharErr = translation["error.password.minimumUpperChar"];
      this.minimumSmallCharErr = translation["error.password.minimumSmallChar"];
      this.minimumDigitsErr = translation["error.password.minimumDigits"];
      this.minimumSpecialCharErr =
        translation["error.password.minimumSpecialChar"];
      this.easyPatternCharErr = translation["error.password.easyPatternChar"];
      this.resetMsg = translation["error.auth.password.resetSuccess"];
    });
  }

  validatePasswords() {
    this.passwordMismatch = this.reset.password !== this.reset.confirmPassword;
  }

  validateNewPassword() {
    this.validatePasswords();
    this.passwordErrors = validatePassword(this.tl, this.reset.password);
  }

  prepare(): any {
    let _model: any = {
      password: this.reset.password,
      confirmPassword: this.reset.confirmPassword,
      token: this.token,
    };
    return _model;
  }

  onSubmit(form: NgForm) {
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
      return;
    }

    const _data = this.prepare();

    console.log(this.isSubmitting);
    this.isSubmitting = true;
    this.as
      .forgotPasswordResetGet(
        _data.token,
        _data.password,
        _data.confirmPassword,
      )
      .subscribe(
        (res) => {
          this.isSubmitting = false;
          Swal.fire(this.successTitle, this.resetMsg, "success");
          this.router.navigate(["/auth/login"]);
        },
        (error) => {
          this.errorMessage = ErrorCodeConstants.getErrorMessage(
            error.error.errorCode,
          );

          this.isSubmitting = false;

          this.errorMessage = this.ls.getBackendErrorMessage(
            error.error.errorCode,
          );

          Swal.fire(
            this.ls.getBackendErrorMessage("error"),
            this.errorMessage,
            "error",
          );
          // this.router.navigate(["/auth/forgot-password"]);
        },
      );
  }

  onReset(form: NgForm) {
    this.reset = {
      password: "",
      confirmPassword: "",
      token: "",
    };

    form.form.markAsUntouched();
  }
}
