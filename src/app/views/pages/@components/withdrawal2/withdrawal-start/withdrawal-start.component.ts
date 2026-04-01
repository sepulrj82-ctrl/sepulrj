import {Component, OnDestroy, OnInit, ViewChild} from "@angular/core";
import {TranslatePipe} from "@ngx-translate/core";
import {BtnSpinnerComponent} from "../../../@shared/btn-spinner/btn-spinner.component";
import {NgForOf, NgIf, NgSwitch, NgSwitchCase,} from "@angular/common";
import {FormsModule, NgForm, ReactiveFormsModule} from "@angular/forms";
import {SpinnerComponent} from "../../../@shared/spinner/spinner.component";
import {ActivatedRoute, Router} from "@angular/router";
import {AuthService} from "../../../../../@services/auth-service";
import {SweetAlertService} from "../../../../../@services/sweet-alert.service";
import {
  ContributorAccount,
  ContributorControllerService,
  EducationWithdrawal,
  SyncCurrentBalanceDto,
  UserControllerService,
  UserDto,
  WithdrawalConfigDto,
  WithdrawalController2Service,
  WithdrawalEducation,
  WithdrawalHajj,
  WithdrawalHistory,
  Withdrawal,
} from "../../../../../@services/gen";
import {ContributorService} from "../../../../../@services/contributor.service";
import {WithdrawalProfileComponent} from "../component/withdrawal-profile/withdrawal-profile.component";
import {WithdrawalDocumentComponent} from "../component/withdrawal-document/withdrawal-document.component";
import {WithdrawalSummaryComponent} from "../component/withdrawal-summary/withdrawal-summary.component";
import {EducationFormComponent} from "../component/withdrawal-form/education-form/education-form.component";
import {HajjFormComponent} from "../component/withdrawal-form/hajj-form/hajj-form.component";
import {HousingFormComponent} from "../component/withdrawal-form/housing-form/housing-form.component";
import {VoluntaryFormComponent} from "../component/withdrawal-form/voluntary-form/voluntary-form.component";
import {FiftyYearFormComponent} from "../component/withdrawal-form/fifty-year-form/fifty-year-form.component";
import {DisabilityFormComponent} from "../component/withdrawal-form/disability-form/disability-form.component";
import {EosFormComponent} from "../component/withdrawal-form/eos-form/eos-form.component";
import {DormantFormComponent} from "../component/withdrawal-form/dormant-form/dormant-form.component";
import {ProgramFormComponent} from "../component/withdrawal-form/program-form/program-form.component";
import {MyDidAuthOperation, MyDidService,} from "../../../../../@services/mydid-service";
import {environment} from "../../../../../../environments/environment";
import {fromEvent, Subscription} from "rxjs";
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;
import WithdrawalStatusEnum = Withdrawal.WithdrawalStatusEnum;

@Component({
  selector: "app-withdrawal-start",
  standalone: true,
  imports: [
    TranslatePipe,
    BtnSpinnerComponent,
    FormsModule,
    NgForOf,
    NgIf,
    NgSwitchCase,
    ReactiveFormsModule,
    SpinnerComponent,
    NgSwitch,
    WithdrawalProfileComponent,
    WithdrawalDocumentComponent,
    WithdrawalSummaryComponent,
    EducationFormComponent,
    HajjFormComponent,
    HousingFormComponent,
    VoluntaryFormComponent,
    FiftyYearFormComponent,
    DisabilityFormComponent,
    EosFormComponent,
    DormantFormComponent,
    ProgramFormComponent,

  ],
  templateUrl: "./withdrawal-start.component.html",
  styleUrl: "./withdrawal-start.component.scss",
})
export class WithdrawalStartComponent implements OnInit, OnDestroy {
  isLoading = false;
  isSubmitting = false;
  isProd = environment.production;
  withdrawalDto: WithdrawalHajj | WithdrawalEducation;

  currentStep = 1;
  stepHeaders = [
    { title: "Butiran Ahli", subtitle: "Sila sahkan maklumat peribadi" },
    { title: "Permohonan", subtitle: "Sila isi butiran permohonan" },
    { title: "Dokumen Sokongan", subtitle: "Muat naik fail sokongan" },
    { title: "Ringkasan", subtitle: "Semak permohonan" },
  ];

  pageDisplay: {
    type: string;
    title: string;
    withdrawalEntitlement: number;
    withdrawalEntitlementHtml: string;
    term: string;
  } = {
    type: "",
    title: "",
    withdrawalEntitlement: 0,
    withdrawalEntitlementHtml: "",
    term: "",
  };

  userDto: UserDto;
  uuid: string;

  isConfirmed = false;

  @ViewChild(WithdrawalProfileComponent)
  withdrawalProfileComponent!: WithdrawalProfileComponent;

  // @ViewChild(WithdrawalFormComponent)
  // withdrawalFormComponent!: WithdrawalFormComponent;
  @ViewChild("withdrawalForm") withdrawalFormComponent:
    | HajjFormComponent
    | EducationFormComponent
    | HousingFormComponent
    | VoluntaryFormComponent
    | FiftyYearFormComponent
    | DisabilityFormComponent
    | EosFormComponent
    | DormantFormComponent
    | ProgramFormComponent;

  @ViewChild(WithdrawalDocumentComponent)
  withdrawalDocumentComponent!: WithdrawalDocumentComponent;

  @ViewChild(WithdrawalSummaryComponent)
  withdrawalSummaryComponent!: WithdrawalSummaryComponent;

  withdrawalConfig: WithdrawalConfigDto[];
  openingBalance: SyncCurrentBalanceDto;

  // @ViewChild("confirmationModal") confirmationModal!: TemplateRef<any>;
  private popstateSub: Subscription;

  constructor(
      private router: Router,
      private authService: AuthService,
      private route: ActivatedRoute,
      private sweetAlertService: SweetAlertService,
      private userControllerService: UserControllerService,
      private withdrawalControllerService: WithdrawalController2Service,
      private contributorControllerService: ContributorControllerService,
      private cs: ContributorService,
      private mydid: MyDidService
  ) {
    this.route.queryParams.subscribe((params) => {
      const typeParam = params["type"];
      const idParam = params["id"];
      const stepParam = params["step"];

      if (typeParam != null) {
        this.setPageDisplay(typeParam);
      }
      if (idParam != null) {
        this.uuid = idParam;
        this.getWithdrawal();
      } else {
        this.initWithdrawal();
      }

      if (stepParam != null) {
        const step = parseInt(stepParam, 10);
        if (step >= 1 && step <= 4) {
          this.currentStep = step;
        }
      }
    });

    this.getUser(this.authService.getUser().uuid);

    this.getWithdrawalConfig();
  }

  ngOnInit() {
    const urlParams = new URLSearchParams(window.location.search);
    if (!urlParams.has('step')) {
      const url = new URL(window.location.href);
      url.searchParams.set('step', this.currentStep.toString());
      history.replaceState({ step: this.currentStep }, '', url.toString());
    }

    this.popstateSub = fromEvent(window, 'popstate').subscribe(_ => {
      const urlParams = new URLSearchParams(window.location.search);
      const stepParam = urlParams.get('step');

      if (stepParam) {
        const step = parseInt(stepParam, 10);
        if (step >= 1 && step <= 4) {
          this.currentStep = step;
        } else {
          // luar range, pergi ke menu
          this.redirectToWithdrawalMenu();
        }
      } else {
        // missing step, pergi ke menu
        this.redirectToWithdrawalMenu();
      }
    });
  }

  ngOnDestroy(){
    this.popstateSub.unsubscribe()
  }

  setPageDisplay(type: string): void {
    this.pageDisplay.type = type;

    if (this.pageDisplay.type == EwithdrawalTypeEnum.Hajj.toString()) {
      this.pageDisplay.title = "Haji";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Education.toString()
    ) {
      this.pageDisplay.title = "Pendidikan";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      this.pageDisplay.title = "Perumahan";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Voluntary.toString()
    ) {
      this.pageDisplay.title = "Sukarela";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.FiftyYear.toString()
    ) {
      this.pageDisplay.title = "50 Tahun";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Program.toString()
    ) {
      this.pageDisplay.title = "Program";
    } else if (this.pageDisplay.type == EwithdrawalTypeEnum.Eos.toString()) {
      this.pageDisplay.title = "Tamat Perkhidmatan";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Disability.toString()
    ) {
      this.pageDisplay.title = "Hilang Upaya";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Dormant.toString()
    ) {
      this.pageDisplay.title = "Dormant";
    }
  }

  getUser(userUuid: string) {
    this.userControllerService.getUserByUuidGet(userUuid).subscribe(
      (res) => {
        this.userDto = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  toWithdrawalTypeEnum(raw: string): EwithdrawalTypeEnum | undefined {
    return (Object.values(EwithdrawalTypeEnum) as string[]).includes(raw)
      ? (raw as EwithdrawalTypeEnum)
      : undefined;
  }

  initWithdrawal() {
    this.withdrawalDto = {
      id: 0,
      withdrawalType: this.toWithdrawalTypeEnum(this.pageDisplay.type),
    };
  }

  getWithdrawal() {
    this.withdrawalControllerService
      .getWithdrawalByUuidGet(
        this.uuid,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe((res) => {
        this.withdrawalDto = res;
        this.checkForSubmittedApplication(res);
      });
  }

  nextStep(form: NgForm) {
    if (this.isSubmitting == true) {
      return;
    }

    this.isSubmitting = true;

    if (this.currentStep == 1) {
      this.onDraft();
    } else if (this.currentStep == 2) {
      this.onDraft();
    } else if (this.currentStep == 3) {
      this.onDraft();
    }
  }

  private updateUrlWithStep(step: number) {
    const url = new URL(window.location.href);
    url.searchParams.set('step', step.toString());
    history.pushState({ step }, '', url.toString());
  }

  previousStep() {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.updateUrlWithStep(this.currentStep);
    }
  }

  prepareSaveDraft() {
    let _model = {
      ...this.withdrawalDto,
    } as any;

    delete _model.creationTime;
    delete _model.updateTime;

    _model.withdrawalStatus = EducationWithdrawal.StatusEnum.Drafted;
    _model.contributorAccount = {
      id: this.cs.getContributorAccountFromLS().id,
    } as ContributorAccount;

    return { withdrawal: _model };
  }

  onDraft() {
    this.isSubmitting = true;

    if (this.currentStep == 1) {
      this.sweetAlertService.confirmUpdateBank().then(
        (result) => {
          if (result.isConfirmed) {
            this.withdrawalProfileComponent.onSubmit();
          } else {
            //Update Bank
            this.router.navigateByUrl("/user-profile/profile/bank-info");
          }
        },
        (error) => {
          this.isSubmitting = false;
        },
      );
    } else {
      this.sweetAlertService.confirmAction("submit").then((result) => {
        if (result.isConfirmed) {
          //Save profile
          if (this.currentStep == 2) {
            this.withdrawalFormComponent.onSubmit();
          } else if (this.currentStep == 3) {
            this.withdrawalDocumentComponent.onSubmit();
          }
        } else {
          this.isSubmitting = false;
        }
      });
    }
  }

  onSaveDraft() {
    const command = this.prepareSaveDraft();

    if (this.pageDisplay.type == EwithdrawalTypeEnum.Hajj.toString()) {
      this.withdrawalControllerService
        .upsertWithdrawalHajjPost(
          command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (res) => {
            this.withdrawalDto = res;
            this.currentStep++;
            this.isSubmitting = false;
            this.redirectDraft(this.currentStep);
          },
          (error) => {
            this.isSubmitting = false;
          },
        );
    }else if (this.pageDisplay.type == EwithdrawalTypeEnum.Education.toString()) {
      this.withdrawalControllerService
          .upsertWithdrawalEducationPost(
              command,
              "body",
              false,
              // bypass the literal-type check
              { httpHeaderAccept: "application/json" as any },
          )
          .subscribe(
              (res) => {
                this.withdrawalDto = res;
                this.currentStep++;
                this.isSubmitting = false;
                this.redirectDraft(this.currentStep);
              },
              (error) => {
                this.isSubmitting = false;
              },
          );
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      this.withdrawalControllerService
        .upsertWithdrawalHousingPost(
          command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (res) => {
            this.withdrawalDto = res;
            this.currentStep++;
            this.isSubmitting = false;
            this.redirectDraft(this.currentStep);
          },
          (error) => {
            this.isSubmitting = false;
          },
        );
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Voluntary.toString()
    ) {
      this.withdrawalControllerService
        .upsertWithdrawalVoluntaryPost(
          command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (res) => {
            this.withdrawalDto = res;
            this.currentStep++;
            this.isSubmitting = false;
            this.redirectDraft(this.currentStep);
          },
          (error) => {
            this.isSubmitting = false;
          },
        );
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.FiftyYear.toString()
    ) {
      this.withdrawalControllerService
        .upsertWithdrawalFiftyYearPost(
          command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (res) => {
            this.withdrawalDto = res;
            this.currentStep++;
            this.isSubmitting = false;
            this.redirectDraft(this.currentStep);
          },
          (error) => {
            this.isSubmitting = false;
          },
        );
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Program.toString()
    ) {
      this.withdrawalControllerService
        .upsertWithdrawalProgramPost(
          command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (res) => {
            this.withdrawalDto = res;
            this.currentStep++;
            this.isSubmitting = false;
            this.redirectDraft(this.currentStep);
          },
          (error) => {
            this.isSubmitting = false;
          },
        );
    } else if (this.pageDisplay.type == EwithdrawalTypeEnum.Eos.toString()) {
      this.withdrawalControllerService
        .upsertWithdrawalEOSPost(
          command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (res) => {
            this.withdrawalDto = res;
            this.currentStep++;
            this.isSubmitting = false;
            this.redirectDraft(this.currentStep);
          },
          (error) => {
            this.isSubmitting = false;
          },
        );
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Disability.toString()
    ) {
      this.withdrawalControllerService
        .upsertWithdrawalDisabilityPost(
          command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (res) => {
            this.withdrawalDto = res;
            this.currentStep++;
            this.isSubmitting = false;
            this.redirectDraft(this.currentStep);
          },
          (error) => {
            this.isSubmitting = false;
          },
        );
    } else if (this.pageDisplay.type == EwithdrawalTypeEnum.Death.toString()) {
      this.withdrawalControllerService
        .upsertWithdrawalDeathPost(
          command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (res) => {
            this.withdrawalDto = res;
            this.currentStep++;
            this.isSubmitting = false;
            this.redirectDraft(this.currentStep);
          },
          (error) => {
            this.isSubmitting = false;
          },
        );
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Dormant.toString()
    ) {
      this.withdrawalControllerService
        .upsertWithdrawalDormantPost(
          command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (res) => {
            this.withdrawalDto = res;
            this.currentStep++;
            this.isSubmitting = false;
            this.redirectDraft(this.currentStep);
          },
          (error) => {
            this.isSubmitting = false;
          },
        );
    }
  }

  initWithdrawalUserDto() {
    const profile = this.userDto.userProfile;

    this.withdrawalDto.fullName = profile.fullName;
    this.withdrawalDto.addressFirstLine = profile.addressFirstLine;
    this.withdrawalDto.addressSecondaryLine = profile.addressSecondaryLine;
    this.withdrawalDto.bankAccountName = profile.bankAccountName;
    this.withdrawalDto.bankAccountNo = profile.bankAccountNo;
    this.withdrawalDto.bankIdNo = profile.bankIdNo;
    this.withdrawalDto.bankId = profile.bankId;
    this.withdrawalDto.bankName = profile.bankName;
    this.withdrawalDto.bankCode = profile.bankCode;
    this.withdrawalDto.bankIdType = profile.bankIdType;
    this.withdrawalDto.city = profile.city;
    this.withdrawalDto.countryName = profile.countryName;
    this.withdrawalDto.email = profile.email;
    this.withdrawalDto.icNo = profile.icNo;
    this.withdrawalDto.militaryNo = profile.militaryNo;
    this.withdrawalDto.phone = profile.phone;
    this.withdrawalDto.postcode = profile.postcode;
    this.withdrawalDto.stateName = profile.stateName;
  }

  onProfileSuccess(evt) {
    this.userDto = evt;
    this.initWithdrawalUserDto();
    this.onSaveDraft();
  }

  onProfileError() {
    // only fires if child actually reported success
    this.isSubmitting = false;
  }

  onFormSuccess(evt) {
    this.withdrawalDto = evt;
    // only fires if child actually reported success
    this.isSubmitting = false;

    this.onSaveDraft();
  }

  onFormError() {
    // only fires if child actually reported success
    this.isSubmitting = false;
  }

  onSubmit(evt) {
    this.withdrawalSummaryComponent.onSubmit();
  }

  onSubmitMydid(evt) {
    this.withdrawalSummaryComponent.onSubmitMyDid();
  }

  onTest() {
    this.withdrawalSummaryComponent.openConfirmationModal();
  }

  getWithdrawalConfig() {
    this.withdrawalControllerService
      .syncWithdrawalConfigGet(
        null,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe((res) => {
        this.withdrawalConfig = res;

        this.getOpeningBalance();
      });
  }

  getOpeningBalance() {
    this.contributorControllerService
      .syncOpeningBalanceGet(this.cs.getContributorAccountFromLS().accountUuid)
      .subscribe((res) => {
        this.openingBalance = res;

        this.getAmount();
      });
  }

  getAmount() {
    let maxAmount = 0;
    let amount = 0;

    if (this.pageDisplay.type == EwithdrawalTypeEnum.Hajj.toString()) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "hajj.entitlement.maximum",
      );
      maxAmount = +config.value;
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Education.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "education.entitlement.maximum",
      );
      maxAmount = +config.value;
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "housing.entitlement.maximum",
      );
      maxAmount = +config.value;
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "housing.entitlement.maximum",
      );

      maxAmount = +config.value;
    }

    if (this.pageDisplay.type == EwithdrawalTypeEnum.Hajj.toString()) {
      if (this.openingBalance.inServiceAvailableBalance > maxAmount) {
        amount = maxAmount;
      } else {
        amount = this.openingBalance.inServiceAvailableBalance;
      }

      this.withdrawalDto.amount = amount;
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      if (this.openingBalance.inServiceAvailableBalance > maxAmount) {
        amount = maxAmount;
      } else {
        amount = this.openingBalance.inServiceAvailableBalance;
      }

      this.withdrawalDto.amount = amount;
    }
  }

  redirectDraft(step?: number) {
    let url = "/withdrawal2/start?id=" +
        this.withdrawalDto["uuid"] +
        "&type=" +
        this.withdrawalDto.withdrawalType;

    if (step) {
      url += "&step=" + step;
    }

    this.router.navigateByUrl(url);
  }

  onMyDID() {
    const url = this.router.url;
    const successUrl =
      window.location.origin +
      `/withdrawal2/submission?withdrawalUuid=${this.withdrawalDto["uuid"]}`;
    const errorUrl =
      window.location.origin +
      `/withdrawal2/submission?withdrawalUuid=${this.withdrawalDto["uuid"]}`;

    this.mydid.redirectToMydid(
      MyDidAuthOperation.withdrawal,
      successUrl,
      errorUrl,
      {
        withdrawalUuid: this.withdrawalDto["uuid"],
      },
    );
  }

  private redirectToWithdrawalMenu() {
    this.router.navigateByUrl("/withdrawal2/menu").then(() => {
      window.location.reload();
    })
  }

  private checkForSubmittedApplication(res: Withdrawal) {
    if (res.withdrawalStatus !== WithdrawalStatusEnum.New && res.withdrawalStatus != WithdrawalStatusEnum.Drafted && res.withdrawalStatus != WithdrawalStatusEnum.Rejected) {
      this.redirectToWithdrawalMenu();
    }
  }

  protected readonly WithdrawalHistory = WithdrawalHistory;
}
