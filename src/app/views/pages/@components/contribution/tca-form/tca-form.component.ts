import {Component, ElementRef, OnInit, ViewChild} from "@angular/core";
import {FormsModule, NgForm, ReactiveFormsModule} from "@angular/forms";
import {CommonModule, NgClass, NgFor, NgForOf, NgIf, NgSwitch, NgSwitchCase,} from "@angular/common";
import {TranslatePipe} from "@ngx-translate/core";
import {ActivatedRoute, Router} from "@angular/router";
import {SweetAlertService} from "@services/sweet-alert.service";
import {AuthService} from "@services/auth-service";
import {ContributorService} from "@services/contributor.service";
import {LangService} from "@services/lang.service";
import {MyDidAuthOperation, MyDidService,} from "@services/mydid-service";
import {NgbAlert, NgbTooltipModule} from "@ng-bootstrap/ng-bootstrap";
import {environment} from "@env/environment";
import {UserDto} from "@gen/model/userDto";
import {ContributorAccountDto} from "@gen/model/contributorAccountDto";
import {AdditionalMembersContribution} from "@gen/model/additionalMembersContribution";
import {SyncCommitmentDto} from "@gen/model/syncCommitmentDto";
import {
  AppConfigControllerService,
  ContributionControllerService,
  ContributorControllerService,
  UserControllerService
} from "@gen/api/api";
import {UpsertAdditionalMembersContributionCommand} from "@gen/model/upsertAdditionalMembersContributionCommand";
import {Contribution} from "@gen/model/contribution";
import {ContributorAccount} from "@gen/model/contributorAccount";
import {SubmitContributionCommand} from "@gen/model/submitContributionCommand";
import {CustomDatePipe} from "@views/pages/@shared/custom-date-pipe/custom-date.pipe";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";
import {BtnProcessComponent} from "@views/pages/@shared/btn-process/btn-process.component";
import {
  ContributionSubmissionComponent
} from "@views/pages/@components/contribution/contribution-submission/contribution-submission.component";
import {FormatAddressPipe} from "src/app/core/pipe/format-address.pipe";

@Component({
  selector: "app-tca-form",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NgSwitch,
    NgIf,
    NgSwitchCase,
    NgForOf,
    NgFor,
    TranslatePipe,
    FormsModule,
    SpinnerComponent,
    NgbTooltipModule,
    NgClass,
    FormatAddressPipe,
    CommonModule,
    BtnProcessComponent,
    ContributionSubmissionComponent,
    CustomDatePipe,
    NgbAlert,

  ],
  templateUrl: "./tca-form.component.html",
  styleUrl: "./tca-form.component.scss"
})
export class TcaFormComponent implements OnInit {
  uuid: string;
  currentStep = 1;
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  isConfirmed = false;
  isConfirmed2 = false;
  userDto: UserDto;
  accountNo: string;
  contributorAccount: ContributorAccountDto;
  contribution: AdditionalMembersContribution;
  commitment: SyncCommitmentDto;
  totalBalance: number = 0.00;
  selectedAction = "";
  minSelectableMonth: string;
  maxSelectableMonth: string;
  allowedMonths: string[] = [];
  missingFields: string[];
  disabledNext: boolean = false;
  minContributionAmount = 0.00;
  minTotalBalanceAmount = 0.00;
  @ViewChild('basicSalaryInput') basicSalaryInput!: ElementRef;

  stepHeaders = [
    {
      title: "contribution.addMembers.section2.title",
      subtitle: "contribution.addMembers.section2.subTitle",
    },
    {
      title: "contribution.addMembers.section1.title",
      subtitle: "contribution.addMembers.section1.subTitle",
    },
    {
      title: "contribution.addMembers.summaryTitle",
      subtitle: "contribution.addMembers.summarySubTitle",
    },
  ];

  revisionActions = [
    { value: "", label: "contribution.addMembers.section1.lblSelect" },
    { value: "start", label: "contribution.addMembers.revisionType.start" },
    { value: "amend", label: "contribution.addMembers.revisionType.amend" },
    { value: "stop", label: "contribution.addMembers.revisionType.stop" },
  ];
  filteredRevisionActions = [...this.revisionActions]; // default to all
  availableMonths: string[] = [];
  isProd = environment.production;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private sa: SweetAlertService,
    private as: AuthService,
    private us: UserControllerService,
    private localCs: ContributorService,
    private cs: ContributorControllerService,
    private cc: ContributionControllerService,
    private mydid: MyDidService,
    private appConfig : AppConfigControllerService,
    public langService: LangService,
  ) {}

  ngOnInit(): void {
    this.getConfig();
    this.getUserProfile();
    this.getAvailableEffectiveMonths();
    this.initContribution();
    this.initCommitment();

    this.contributorAccount = this.localCs.getContributorAccountFromLS();
    this.route.queryParams.subscribe((params) => {
      this.uuid = params["uuid"] ? params["uuid"] : null;
      if (this.uuid) {
        this.getContribution();
      }
    });
  }

  getConfig() {
    this.appConfig
        .getAppConfigByKeyGet("contribution.minAmount")
        .subscribe((res) => {
          this.minContributionAmount = +res.value;
        });
    this.appConfig
        .getAppConfigByKeyGet("contribution.minTotalBalance")
        .subscribe((res) => {
          this.minTotalBalanceAmount = +res.value;
        });
  }

  getAvailableEffectiveMonths() {
    const today = new Date();
    const currentDay = today.getDate();
    const baseMonthOffset = currentDay <= 15 ? 1 : 2; // Next month or next 2 months

    // Clear and recalculate allowed months
    this.allowedMonths = [];

    for (let i = 0; i < 3; i++) {
      const date = new Date(
          today.getFullYear(),
          today.getMonth() + baseMonthOffset + i,
          1
      );
      this.allowedMonths.push(this.formatToMonthInput(date));
    }

    // Set min and max for <input type="month"> to limit user UI
    this.minSelectableMonth = this.allowedMonths[0];
    this.maxSelectableMonth = this.allowedMonths[this.allowedMonths.length - 1];

    const start = new Date(this.minSelectableMonth);
    const end = new Date(this.maxSelectableMonth);

    while (start <= end) {
      const monthString = start.toISOString().slice(0, 7); // Format: "YYYY-MM"
      this.availableMonths.push(monthString);

      // Increment to next month
      start.setMonth(start.getMonth() + 1);
    }
  }

  getProgressPercent(): number {
    if (!this.stepHeaders || this.stepHeaders.length === 0) return 0;
    return ((this.currentStep - 1) / (this.stepHeaders.length - 1)) * 100;
  }

  formatToMonthInput(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    return `${year}-${month}`;
  }

  initContribution() {
    this.contribution = {
      amount: 0.0,
      selectedDate: "",
    } as AdditionalMembersContribution;
  }

  initCommitment() {
    this.commitment = {
      basicSalary: 0.00,
      compulsoryContribution: 0.00,
      supplementaryContribution: 0.00,
    } as SyncCommitmentDto;
  }

  getContribution() {
    this.isLoading = true;
    this.cc.getContributionByUuidGet(this.uuid).subscribe(
      (res) => {
        this.isLoading = false;
        this.contribution = res;
        this.uuid = this.contribution.uuid;
        this.contributorAccount = res.contributorAccount;
        this.selectedAction = res.revisionAction;
        this.contribution.selectedDate = "";
      },
      (error) => {
        this.isLoading = false;
      }
    );
  }

  getCommitment(accountUUID: string) {
    this.isLoading = true;
    this.cs.syncCommitmentGet(accountUUID).subscribe(
      (res) => {
        this.isLoading = false;
        this.commitment = res;

        const isCurrentTCAZero = this.commitment.supplementaryContribution === 0;

        if (isCurrentTCAZero) {
          this.filteredRevisionActions = this.revisionActions.filter(
              (action) => action.value === "" || action.value === "start");
        }
        else {
          // Show actions for existing contributors
          this.filteredRevisionActions = this.revisionActions.filter(
              (action) => action.value !== "start");
        }

      },
      (error) => {
        this.isLoading = false;
      }
    );
  }

  getUserProfile() {
    this.userDto = this.as.getUser();
    this.us.getUserByUuidGet(this.userDto.uuid).subscribe(
      (res) => {
        this.userDto = res;
        this.isLoading = false;

        this.missingFields = this.checkMissingProfileFields();
        if (this.missingFields.length > 0) {
          this.disabledNext = true;
          this.sa.profileUpdateNotification("notify6").then((res) => {
            if (res.isConfirmed) {
              this.router.navigateByUrl("user-profile/profile/profile-edit");
            }
          });
        }
      },
      (error) => {
        console.log(error);
      }
    );
  }

  async nextStep(form: NgForm) {
    const controls = form.form.controls;

    if (this.currentStep === 1) {
      this.currentStep++;
      this.getCommitment(this.contributorAccount.accountUuid);
      return;
    }

    if (this.currentStep === 2) {
      const requiredFields = ['selectedDate', 'revisionAction'];

      if (this.selectedAction !== 'stop') {
        requiredFields.push('amount');
      }

      const hasInvalidFields = requiredFields.some(field => !controls[field]?.valid);

      if (hasInvalidFields) {
        requiredFields.forEach(field => controls[field]?.markAllAsTouched());
        this.sa.promptErrorRequiredField();
        return;
      }

      // if (this.totalBalance < 500 && this.selectedAction !== 'stop') {
      //   this.sa.promptBalanceInsufficient();
      //   return;
      // }

      await this.onSaveDraft();
      return;
    }

    if (this.currentStep === 3) {
      this.currentStep++;
    }
  }


  previousStep() {
    if (this.currentStep > 1) {
      this.currentStep--;
    }

    if (this.currentStep == 2) {
      this.prepareSaveDraft();
    }
  }

  prepareSaveDraft(): UpsertAdditionalMembersContributionCommand {
    let _model: AdditionalMembersContribution = {
      ...this.contribution,
    } as AdditionalMembersContribution;

    delete _model.updateTime;
    delete _model.deleted;
    delete _model.creationTime;

    const now = new Date();
    const isoString = now.toISOString();
    _model.requestedDate = isoString.toString();
    _model.revisionAction = this.selectedAction;
    _model.revisionAction = this.selectedAction;
    _model.description = this.selectedAction;
    _model.changeAmount = this.contribution.changeAmount
      ? this.contribution.changeAmount
      : 0;
    _model.existingAmount = this.commitment.supplementaryContribution
      ? this.commitment.supplementaryContribution
      : 0;
    _model.amount = this.contribution.amount ? this.contribution.amount : 0;
    const formattedDate = `${this.contribution.selectedDate}-01`;
    _model.selectedDate = formattedDate;
    _model.fullName = this.userDto.userProfile.fullName;
    _model.icNo = this.userDto.userProfile.icNo;
    _model.militaryNo = this.userDto.userProfile.militaryNo;
    _model.phone = this.userDto.userProfile.phone;
    _model.email = this.userDto.userProfile.email;
    _model.addressFirstLine = this.userDto.userProfile.addressFirstLine;
    _model.city = this.userDto.userProfile.city;
    _model.postcode = this.userDto.userProfile.postcode;
    _model.stateName = this.userDto.userProfile.stateName;
    _model.countryName = this.userDto.userProfile.countryName;
    _model.contributionType = Contribution.ContributionTypeEnum.Tca;
    _model.contributionStatus =
      AdditionalMembersContribution.ContributionStatusEnum.Drafted;
    _model.contributorAccount = {
      id: this.localCs.getContributorAccountFromLS().id,
    } as ContributorAccount;
    return { contribution: _model };
  }

  async onSaveDraft(): Promise<boolean> {
    this.isSubmitting = true;

    const command = this.prepareSaveDraft();

    return new Promise((resolve) => {
      this.cc.upsertAdditionalMembersContributionPost(command).subscribe(
          (res) => {
            this.contribution = res;
            this.uuid = res.uuid;

            if (this.currentStep !== 3) {
              this.isSubmitting = false;
            }

            this.currentStep++;
            resolve(true);
          },
          () => {
            this.isSubmitting = false;
            resolve(false);
          }
      );
    });
  }


  prepareSubmission(): SubmitContributionCommand {
    let _model: SubmitContributionCommand = {
      contributionUuid: this.uuid,
    } as SubmitContributionCommand;

    return _model;
  }

  onSubmit(form: NgForm) {

    const confirmedControl = form.form.controls["confirmed"];
    const confirmed2Control = form.form.controls["confirmed2"];

    let hasError = false;

    if (!confirmedControl.valid) {
      confirmedControl.markAsTouched();
      hasError = true;
    }

    if (!confirmed2Control.valid) {
      confirmed2Control.markAsTouched();
      hasError = true;
    }

    if (hasError) {
      this.sa.declareErrorMessage();
      return;
    }

    this.sa.promptSubmissionConfirmation("send").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        const command = this.prepareSubmission();
        this.onMyDID();
      } else {
        this.isSubmitting = false;
      }
    });
  }

  onSubmitByPass(form: NgForm) {
    if (!form.form.controls["confirmed"].valid) {
      form.form.controls["confirmed"].markAllAsTouched();
      this.sa.declareErrorMessage();
      return;
    }

    this.sa.promptSubmissionConfirmation("send").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        const command = this.prepareSubmission();
        this.cc.submitContributionPost(command).subscribe(
            (res) => {
              this.contribution = res;
              this.isSubmitting = false;
              this.currentStep++;
            },
            (error) => {
              this.isSubmitting = false;
            }
        );
      } else {
        this.isSubmitting = false;
      }
    });
  }

  async calculateTotalBalance(): Promise<boolean> {
    if (this.currentStep == 2) {
      const basic = parseFloat(this.basicSalaryInput.nativeElement.value.replace(/,/g, '')) || 0.00;
      const compulsory = this.commitment?.compulsoryContribution || 0.00;
      const newAmount = this.contribution?.amount || 0.00;

      this.totalBalance = basic - (compulsory + newAmount);

      if (this.totalBalance >= this.minTotalBalanceAmount) {
        await this.sa.promptBalanceSufficient();
        this.disabledNext = false;
      } else if (this.totalBalance < this.minTotalBalanceAmount) {
        await this.sa.promptBalanceInsufficient();
        this.disabledNext = true;
        return false; // Block further action
      }
    }

    // First level confirmation
    if (this.contribution.amount >= this.commitment.compulsoryContribution) {
      const result = await this.sa.promptAmountConfirmation("exceeds");
      if (result.isConfirmed) {
        const confirmResult = await this.sa.promptAmountConfirmation("confirm");
        return confirmResult.isConfirmed;
      } else {
        return false;
      }
    } else {
      const confirmResult = await this.sa.promptAmountConfirmation("confirm");
      return confirmResult.isConfirmed;
    }
  }


  backToMain() {
    this.router.navigateByUrl("/contribution?type=TCA");
  }

  checkMissingProfileFields(): string[] {
    const profile = this.userDto?.userProfile;
    if (!profile) return ["User profile is missing."];

    const missingFields: string[] = [];

    const fieldLabels = {
      fullName: "Full Name",
      icNo: "MyKad Number",
      militaryNo: "Military Number",
      phone: "Phone Number",
      email: "Email",
      addressFirstLine: "Address Line 1",
      city: "City",
      postcode: "Postcode",
      stateName: "State",
      countryName: "Country",
    };

    for (const [key, label] of Object.entries(fieldLabels)) {
      const value = profile[key];
      if (!value || (typeof value === "string" && value.trim() === "")) {
        console.log('item', label);
        missingFields.push(label);
      }
    }
    return missingFields;
  }

  onMyDID() {
    const url = this.router.url;
    const successUrl =
      window.location.origin +
      `/contribution/submission?contributionUuid=${this.contribution.uuid}`;
    const errorUrl = window.location.origin + `/contribution?type=TCA`;

    console.log(successUrl);
    this.mydid.redirectToMydid(
      MyDidAuthOperation.contribution,
      successUrl,
      errorUrl,
      {
        contributionUuid: this.contribution.uuid,
      }
    );
  }

  onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const rawValue = input.value;

    // Remove commas and convert to a float
    const numericValue = parseFloat(rawValue.replace(/,/g, ''));

    // Handle NaN (invalid input)
    this.contribution.amount = isNaN(numericValue) ? null : numericValue;
  }

}
