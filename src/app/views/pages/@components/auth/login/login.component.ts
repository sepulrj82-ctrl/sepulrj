import { CommonModule } from "@angular/common";
import { Component, OnInit } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import {
  AppConfigControllerService,
  AuthControllerService,
  ContributorAccountDto,
  ContributorControllerService, LogActivityRequestDto,
  LoginRequestDto, UserActivityLogControllerService,
  UserControllerService,
  UserDto,
} from "@services/gen";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { AuthService } from "@services/auth-service";
import { SweetAlert2Module } from "@sweetalert2/ngx-sweetalert2";
import { BtnSpinnerComponent } from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import { LocalStorageService } from "@services/local-storage.service";
import {
  NgbDropdown,
  NgbDropdownItem,
  NgbDropdownMenu,
  NgbDropdownToggle,
} from "@ng-bootstrap/ng-bootstrap";
import {
  LangService,
  LanguageData,
  LanguageType,
} from "@services/lang.service";
import { TranslatePipe } from "@ngx-translate/core";
import { GoogleAnalyticsService } from "@services/google-analytics.service";
import { IdleService } from "@services/idle.service";
import Swal from "sweetalert2";
import ver from "../../../../../../../version.json";
import { TourManagerService } from "@services/tour-manager.service";
import { CarouselModule } from "ngx-owl-carousel-o";
import {
  MyDidAuthOperation,
  MyDidService,
} from "@services/mydid-service";
import { EncryptionService } from "@services/encryption.service";
import { UserGuideComponent } from "../../../@shared/user-guide/user-guide.component";

@Component({
  selector: "app-login",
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
    NgbDropdownItem,
    CarouselModule,
    SweetAlert2Module,
    ReactiveFormsModule,
    UserGuideComponent,
  ],
  templateUrl: "./login.component.html",
  styleUrl: "./login.component.scss",
})
export class LoginComponent implements OnInit {
  returnUrl: any;
  selectedContributorAccount: ContributorAccountDto;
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
  translation: any;
  isLoading: false;
  isSecureWord: boolean;
  errorLogin: boolean = false;
  showPasswordStage: boolean = false;
  showErrorMessage: boolean = false;
  passwordVisible1: boolean = false;
  errorLoginMessage: string = "";
  currentLocale: string = "";
  languageList: LanguageData[] = [
    { code: "en", flag: "uk", label: "EN", value: LanguageType.English },
    { code: "ms", flag: "my", label: "BM", value: LanguageType.Malay },
  ];
  max_attempt_password = 5;
  buildVersion: string = ver.version;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private cas: AuthService,
    private us: UserControllerService,
    private ls: LocalStorageService,
    private as: AuthControllerService,
    private cs: ContributorControllerService,
    protected langService: LangService,
    private gas: GoogleAnalyticsService,
    private appConfigControllerService: AppConfigControllerService,
    private idleService: IdleService,
    private tourManager: TourManagerService,
    private mydidService: MyDidService,
    private es: EncryptionService,
    private ulas: UserActivityLogControllerService,
  ) {}

  ngOnInit(): void {
    this.getMaxAttemptPassword();
    // get return url from route parameters or default to '/'
    this.returnUrl = this.route.snapshot.queryParams["returnUrl"] || "/";

    this.route.queryParams.subscribe((params) => {
      const src = params["src"];
      const status = params["status"];
      const token = params["token"];
      if (src && status && token) {
        this.loginMydid(token);
      }
    });
  }

  errorMessage(errorCode) {
    const errorMessage = this.langService.getBackendErrorMessage(errorCode);

    Swal.fire(
      this.langService.getBackendErrorMessage("error"),
      errorMessage,
      "error",
    );
  }

  getSecureWord() {
    if (this.loading.secureWord || this.loginRequest.username === "") {
      return;
    }

    this.loading.secureWord = true;
    this.us.getUserByUsernameGet(this.loginRequest.username).subscribe(
      (data) => {
        if (data) {
          this.user = {
            ...data,
            secureWord: this.es.decrypt(data["secureWord"]),
          };
        } else {
          this.user = {};
        }

        setTimeout(() => {
          this.tourManager.startSectionTour("loginPassword");
        }, 300); // Adjust delay if needed

        if (this.user.uuid != null) {
          this.showPasswordStage = true;
          this.loading.secureWord = false;
          this.showPasswordStage = true;
        } else {
          this.loading.secureWord = false;
          this.showPasswordStage = false;

          Swal.fire(
            this.langService.getBackendErrorMessage("error"),
            this.langService.get("auth.login.detail.errorIcNo"),
            "error",
          );
        }
      },
      (error) => {
        this.loading.secureWord = false;
        this.showPasswordStage = false;
      },
    );
  }

  login(e: Event) {
    this.trackLoginEvent();

    if (this.isInvalidLogin()) return;

    this.loading.login = true;
    this.authenticateUser();
  }

  private authenticateUser() {
    this.as
      .authenticateUserPost({
        username: this.loginRequest.username,
        password: this.loginRequest.password,
      })
      .subscribe(
        async (data) => {
          await this.handleSuccessLogin(data);
        },
        (res) => {
          this.handleLoginError(res);

          this.ulas.logActivityPost({
            description: res.error.message,
            activityType: LogActivityRequestDto.ActivityTypeEnum.LoginFailed,
            userId: this.loginRequest.username,
          }).subscribe()

        },
      );
  }

  private loginMydid(token: string) {
    this.as.loginMydidPost({ token }).subscribe(
      async (data) => {
        this.user = data;
        await this.handleSuccessLogin(data);
      },
      (res) => {
        this.handleLoginError(res);

        this.ulas.logActivityPost({
          description: res.error.message,
          activityType: LogActivityRequestDto.ActivityTypeEnum.LoginMydidFailed,
          userId: this.loginRequest.username,
        }).subscribe()
      },
    );
  }

  async getContributorAccount(userUuid: string) {
    return this.cs
      .getPagedContributorAccountGet(userUuid, "")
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
            JSON.stringify(this.selectedContributorAccount),
          );

          if (this.selectedContributorAccount) {
            this.ls.setItem(
              "accountNo",
              this.selectedContributorAccount.accountNo,
            );
          }
        }
      });
  }

  private async handleSuccessLogin(data: any) {
    this.loading.login = false;
    this.cas.setToken(data["token"]);
    await this.getContributorAccount(this.cas.getUser().uuid);
    this.idleService.startIdle();
    this.router.navigate(["/"]);
  }

  getMaxAttemptPassword() {
    this.appConfigControllerService
      .getAppConfigByKeyGet("password.maxPasswordAttempt")
      .subscribe(
        (res) => {
          if (res) {
            this.max_attempt_password = +res.value;
          }
        },
        (error) => {},
      );
  }

  redirectToMydid() {
    const errorUrl = window.location.origin + `/`;

    this.mydidService.redirectToMydid(MyDidAuthOperation.login, null, errorUrl);
  }

  back() {
    window.location.reload();
  }

  private handleLoginError(res: any) {
    if (res.error) {
      this.processLoginError(res.error);
    }

    this.loading.login = false;
    this.errorLogin = true;
    this.showErrorMessage = true;
  }

  private processLoginError(error: any) {
    this.errorLoginMessage = this.langService.getBackendErrorMessage(
      error.errorCode,
    );

    console.log(error.errorCode);
    console.log(this.errorLoginMessage);

    if (error.errorCode === "U022") {
      this.handleMaxAttemptsError(error.message);
    }

    if (error.errorCode === "U023") {
      this.handleAccountLockedError(error.message);
    }

    if (error.errorCode === "FW999") {
      Swal.fire(
        this.langService.getBackendErrorMessage("error"),
        this.langService.get("auth.login.detail.errorIcNo"),
        "error",
      );
    } else {
      Swal.fire(
        this.langService.getBackendErrorMessage("error"),
        this.errorLoginMessage,
        "error",
      );
    }
  }

  private trackLoginEvent() {
    this.gas.trackEvent("login", {
      username: this.loginRequest.username,
      password: this.scrubPassword(this.loginRequest.password),
    });
  }

  private scrubPassword(password: string): string {
    if (password.length === 0) return "";
    return (
      password.substring(0, 2) +
      "****" +
      password.substring(password.length - 2)
    );
  }

  private isInvalidLogin(): boolean {
    return (
      this.loading.login ||
      this.loginRequest.password === "" ||
      this.loginRequest.password.length < 3
    );
  }

  private handleMaxAttemptsError(message: string) {
    const remainingAttempt = this.extractNumberFromMessage(message);
    if (remainingAttempt) {
      this.errorLoginMessage = this.errorLoginMessage?.replace(
        "[MAX_ATTEMPT]",
        remainingAttempt,
      );
    }
  }

  private handleAccountLockedError(message: string) {
    const unlockStr = this.extractDateFromMessage(message);
    if (!unlockStr) return;

    const minsLeft = this.calculateMinutesUntilUnlock(unlockStr);

    console.log("minsLeft", minsLeft);
    if (minsLeft > 0) {
      this.errorLoginMessage = this.errorLoginMessage!.replace(
        "[LOCKED_TIME]",
        minsLeft.toString(),
      );
    }
  }

  private extractNumberFromMessage(message: string): string | null {
    const match = message.match(/\d/);
    return match ? match[0] : null;
  }

  private extractDateFromMessage(message: string): string | null {
    const dateMatch = message.match(/\[(.*?)\]/);
    return dateMatch ? dateMatch[1] : null;
  }

  private calculateMinutesUntilUnlock(unlockTimeStr: string): number {
    // keep only up to 3 digits of fractional seconds
    let normalized = unlockTimeStr;
    if (unlockTimeStr.includes(".")) {
      const [base, frac] = unlockTimeStr.split(".");
      normalized = `${base}.${frac.slice(0, 3)}`;
    }

    const unlockTs = new Date(normalized).getTime();
    if (isNaN(unlockTs)) {
      console.warn("could not parse unlock time:", normalized);
      return 0;
    }

    const diffMin = Math.ceil((unlockTs - Date.now()) / 60000);
    return Math.max(0, diffMin);
  }
}
