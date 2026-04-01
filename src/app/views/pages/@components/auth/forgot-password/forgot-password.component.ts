import {NgForOf, NgIf} from "@angular/common";
import {Component, OnInit} from "@angular/core";
import {ActivatedRoute, Router, RouterLink} from "@angular/router";
import {AuthControllerService, ForgotPasswordSubmitCommand,} from "@services/gen";
import {FormsModule} from "@angular/forms";
import Swal from "sweetalert2";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {NgbDropdown, NgbDropdownMenu, NgbDropdownToggle,} from "@ng-bootstrap/ng-bootstrap";
import {LangService, LanguageData, LanguageType,} from "@services/lang.service";

@Component({
  selector: "app-forgot-password",
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    NgIf,
    NgForOf,
    BtnSpinnerComponent,
    TranslatePipe,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle,
  ],
  templateUrl: "./forgot-password.component.html",
  styleUrl: "./forgot-password.component.scss",
})
export class ForgotPasswordComponent implements OnInit {
  forgotPassword: ForgotPasswordSubmitCommand = {
    clientType: "web",
    username: "",
  };
  loading = {
    sending: false,
  };
  passwordErrors: string[] = [];
  lblBtnSendEmail: string;
  currentLocale: string = "";
  emailSuccessTitle: string;
  emailSuccessMsg: string;
  backToHomeMsg: string;
  languageList: LanguageData[] = [
    { code: "en", flag: "uk", label: "EN", value: LanguageType.English },
    { code: "ms", flag: "my", label: "BM", value: LanguageType.Malay },
  ];

  constructor(
    private router: Router,
    private as: AuthControllerService,
    private tl: TranslateService,
    protected langService: LangService,
  ) {}

  ngOnInit(): void {
    this.validateUsername();
    this.translateLabel();
  }

  translateLabel() {
    this.tl.stream("init.token").subscribe((res: string) => {
      const translation = this.tl.instant([
        "auth.forgotPassword.detail.btnSendEmail",
        "error.auth.emailSuccessTitle",
        "error.auth.emailSuccessMsg",
        "error.auth.backToHome",
      ]);
      this.lblBtnSendEmail =
        translation["auth.forgotPassword.detail.btnSendEmail"];
      this.emailSuccessTitle = translation["error.auth.emailSuccessTitle"];
      this.emailSuccessMsg = translation["error.auth.emailSuccessMsg"];
      this.backToHomeMsg = translation["error.auth.backToHome"];
    });
  }

  validateUsername() {
    const username = this.forgotPassword.username;
    this.passwordErrors = [];
  }

  onSubmit(e: Event) {
    if (this.loading.sending || this.forgotPassword.username === "") {
      return;
    }

    this.loading.sending = true;

    this.as
      .forgotPasswordSubmitPost({
        clientType: this.forgotPassword.clientType,
        username: this.forgotPassword.username,
      })
      .subscribe(
        (res) => {
          if (res.data && Object.keys(res.data).length > 0) {
            e.preventDefault();
            this.loading.sending = false;
            Swal.fire(
              this.emailSuccessTitle,
              this.emailSuccessMsg +
                ` ${res.data["email"]}. <br>` +
                this.backToHomeMsg,
              "success",
            );
            this.router.navigate(["/auth/login"]);
          } else {
            this.loading.sending = false;
            Swal.fire(
              this.langService.getBackendErrorMessage("error"),
              this.langService.getBackendErrorMessage("U026"),
              "error",
            );
          }
        },
        (error) => {
          this.loading.sending = false;
          Swal.fire(
            this.langService.getBackendErrorMessage("error"),
            this.langService.getBackendErrorMessage(error.errorCode),
            "error",
          );
        },
      );
  }
}
