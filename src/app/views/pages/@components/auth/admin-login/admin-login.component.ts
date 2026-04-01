import {CommonModule} from "@angular/common";
import {Component, OnInit} from "@angular/core";
import {ActivatedRoute, Router, RouterLink} from "@angular/router";
import {
  AuthControllerService,
  ContributorAccountDto,
  ContributorControllerService,
  LoginRequestDto,
  UserControllerService,
  UserDto,
} from "@services/gen";
import {FormsModule} from "@angular/forms";
import {AuthService} from "@services/auth-service";
import {SweetAlert2Module} from "@sweetalert2/ngx-sweetalert2";
import {BtnSpinnerComponent} from "../../../@shared/btn-spinner/btn-spinner.component";
import {LocalStorageService} from "@services/local-storage.service";
import {NgbDropdown, NgbDropdownMenu, NgbDropdownToggle,} from "@ng-bootstrap/ng-bootstrap";
import {LangService, LanguageData, LanguageType,} from "@services/lang.service";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {GoogleAnalyticsService} from "@services/google-analytics.service";

@Component({
  selector: "app-admin-login",
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    CommonModule,
    SweetAlert2Module,
    BtnSpinnerComponent,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle,
    TranslatePipe,
  ],
  templateUrl: "./admin-login.component.html",
  styleUrl: "./admin-login.component.scss",
})
export class AdminLoginComponent implements OnInit {
  returnUrl: any;
  loginRequest: LoginRequestDto = {
    username: "",
    password: "",
  };
  user: UserDto = {};
  loading = {
    secureWord: false,
    login: false,
    save: false,
  };
  isSecureWord: boolean;
  showPasswordStage: boolean;
  showErrorMessage: boolean = false;
  errorLogin: boolean = false;
  errorLoginMessage: string = "";
  passwordVisible1: boolean = false;
  lblNextBtn: string;
  lblLoginBtn: string;
  errorLoginMsg: string;
  currentLocale: string = "";
  languageList: LanguageData[] = [
    { code: "en", flag: "uk", label: "EN", value: LanguageType.English },
    { code: "ms", flag: "my", label: "BM", value: LanguageType.Malay },
  ];
  selectedContributorAccount: ContributorAccountDto;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private cas: AuthService,
    private us: UserControllerService,
    private ls: LocalStorageService,
    private as: AuthControllerService,
    private cs: ContributorControllerService,
    protected langService: LangService,
    private tl: TranslateService,
    private gas: GoogleAnalyticsService
  ) {}

  ngOnInit(): void {
    // get return url from route parameters or default to '/'
    this.returnUrl = this.route.snapshot.queryParams["returnUrl"] || "/";

    this.translateLabel();
  }

  translateLabel() {
    this.tl.stream("init.token").subscribe((res: string) => {
      const translation = this.tl.instant([
        "auth.login.detail.btnNext",
        "auth.login.detail.btnLogin",
        "error.auth.accountNotActive",
      ]);
      this.lblNextBtn = translation["auth.login.detail.btnNext"];
      this.lblLoginBtn = translation["auth.login.detail.btnLogin"];
      this.errorLoginMsg = translation["error.auth.accountNotActive"];
    });
  }

  getSecureWord() {
    if (this.loading.secureWord || this.loginRequest.username === "") {
      return;
    }

    this.loading.secureWord = true;
    this.us.getUserByUsernameGet(this.loginRequest.username).subscribe(
      (data) => {
        this.user = data;
        if (this.user.id != null) {
          this.showPasswordStage = true;
          this.loading.secureWord = false;
          this.showPasswordStage = true;
        } else {
          this.loading.secureWord = false;
          this.showPasswordStage = false;
        }
      },
      (error) => {
        this.loading.secureWord = false;
        this.showPasswordStage = false;
      }
    );
  }

  adminLogin(e: Event) {
    this.gas.trackEvent("login", {
      username: this.loginRequest.username,
      password:
        this.loginRequest.password.length > 0
          ? this.loginRequest.password.substring(0, 2) +
            "****" +
            this.loginRequest.password.substring(
              this.loginRequest.password.length - 2
            )
          : "",
    });

    if (
      this.loading.login ||
      this.loginRequest.password === "" ||
      this.loginRequest.password.length < 3
    ) {
      return;
    }

    this.loading.login = true;

    this.as
      .authenticateUserPost({
        username: this.loginRequest.username,
        password: this.loginRequest.password,
      })
      .subscribe(
        async (data) => {
          // call contributor account
          await this.getContributorAccount();
          this.handleSuccessLogin(e, data);
        },
        (res) => {
          if (res.error) {
            if (res.error.errorCode === "U020") {
              // user is inactive
              this.errorLoginMessage = this.errorLoginMsg;
            } else {
              this.errorLoginMessage = res.error.message;
            }
          }

          this.loading.login = false;
          this.errorLogin = true;
          this.showErrorMessage = true;
        }
      );
  }

  async getContributorAccount() {
    return this.cs
      .getPagedContributorAccountGet(this.user.uuid, "")
      .toPromise()
      .then((res) => {
        let activeAccounts = res.filter((re) => re.active);
        if (activeAccounts) {
          if (activeAccounts.length > 0) {
            this.selectedContributorAccount = activeAccounts[0];
          } else {
            // todo : sort by apa kalau takde active account
            this.selectedContributorAccount = res[0];
          }
          this.ls.setItem(
            "contributorAccount",
            JSON.stringify(this.selectedContributorAccount)
          );
        }
      });
  }

  private handleSuccessLogin(e: Event, data: object) {
    // Save to localstorage
    this.loading.login = false;
    e.preventDefault();

    // Save using AuthService
    this.cas.setToken(data["token"]);
    this.router.navigate(["/"]);
  }

  back() {
    window.location.reload();
  }
}
