import {Component, OnInit} from "@angular/core";
import {FormsModule, NgForm, ReactiveFormsModule} from "@angular/forms";
import {CommonModule, NgClass, NgFor, NgForOf, NgIf, NgSwitch, NgSwitchCase,} from "@angular/common";
import {TranslatePipe} from "@ngx-translate/core";
import {
    AppConfigControllerService,
    ContributionControllerService,
    ContributorAccount,
    ContributorAccountDto,
    ContributorControllerService,
    SubmitContributionCommand,
    SyncCommitmentDto,
    UpsertVoluntaryContributionCommand,
    UserControllerService,
    UserDto,
    VoluntaryContribution,
} from "@services/gen";
import {ActivatedRoute, Router} from "@angular/router";
import {SweetAlertService} from "@services/sweet-alert.service";
import {AuthService} from "@services/auth-service";
import {LocalStorageService} from "@services/local-storage.service";
import {LangService} from "@services/lang.service";
import {ContributorService} from "@services/contributor.service";
import {NgbTooltipModule} from "@ng-bootstrap/ng-bootstrap";
import {MyDidAuthOperation, MyDidService,} from "@services/mydid-service";
import {environment} from "@env/environment";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";
import {BtnProcessComponent} from "@views/pages/@shared/btn-process/btn-process.component";
import {
    ContributionSubmissionComponent
} from "@views/pages/@components/contribution/contribution-submission/contribution-submission.component";
import {CustomDatePipe} from "@views/pages/@shared/custom-date-pipe/custom-date.pipe";
import {FormatAddressPipe} from "@core/pipe/format-address.pipe";
import ContributionTypeEnum = VoluntaryContribution.ContributionTypeEnum;

@Component({
    selector: "app-voluntary-form",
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
        NgClass,
        NgbTooltipModule,
        FormatAddressPipe,
        CommonModule,
        BtnProcessComponent,
        ContributionSubmissionComponent,
        CustomDatePipe,

    ],
    templateUrl: "./voluntary-form.component.html",
    styleUrl: "./voluntary-form.component.scss",
})
export class VoluntaryFormComponent implements OnInit {
    contributionUuid: string;
    accountUuid: string;
    currentStep = 1;
    isLoading: boolean = false;
    isSubmitting: boolean = false;
    isConfirmed = false;
    isConfirmed2 = false;
    userDto: UserDto;
    accountNo: string;
    currentAccount: ContributorAccountDto;
    vc: VoluntaryContribution;
    commitment: SyncCommitmentDto;
    selectedAction = "";
    minSelectableMonth: string;
    maxSelectableMonth: string;
    allowedMonths: string[] = [];
    missingFields: string[];
    disabledNext: boolean = false;
    minContributionAmount = 0.00;
    stepHeaders = [
        {
            title: "contribution.voluntary.section1.title",
            subtitle: "contribution.voluntary.section1.subTitle",
        },
        {
            title: "contribution.voluntary.section2.title",
            subtitle: "contribution.voluntary.section2.subTitle",
        },
        {
            title: "contribution.voluntary.summaryTitle",
            subtitle: "contribution.voluntary.summarySubTitle",
        },
    ];
    revisionActions = [
        {value: "", label: "contribution.voluntary.revisionActionType.default"},
        {value: "start", label: "contribution.voluntary.revisionActionType.start"},
        {value: "amend", label: "contribution.voluntary.revisionActionType.amend"},
        {value: "stop", label: "contribution.voluntary.revisionActionType.stop"},
        {value: "resume", label: "contribution.voluntary.revisionActionType.resume"},
    ];
    filteredRevisionActions = [...this.revisionActions]; // default to all
    availableMonths: string[] = [];
    isProd = environment.production;


    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private ls: LocalStorageService,
        private sa: SweetAlertService,
        private as: AuthService,
        private us: UserControllerService,
        private localCs: ContributorService,
        private cs: ContributorControllerService,
        private cc: ContributionControllerService,
        private mydid: MyDidService,
        private appConfig: AppConfigControllerService,
        public langService: LangService,
    ) {
    }

    ngOnInit(): void {
        this.getConfig();
        this.getUserProfile();
        this.getAvailableEffectiveMonths();
        this.initContribution();
        this.initCommitment();
        this.currentAccount = this.localCs.getContributorAccountFromLS();
        this.route.queryParams.subscribe((params) => {
            this.contributionUuid = params["uuid"] ? params["uuid"] : null;
            if (this.contributionUuid) {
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
        this.vc = {
            amount: 0.00,
            selectedDate: "",
        } as VoluntaryContribution;
    }

    initCommitment() {
        this.commitment = {
            basicSalary: 0.0,
            supplementaryContribution: 0.0,
            voluntaryContribution: 0.0,
        } as SyncCommitmentDto;
    }

    getContribution() {
        this.isLoading = true;
        this.cc.getContributionByUuidGet(this.contributionUuid).subscribe(
            (res) => {
                this.isLoading = false;
                this.vc = res;
                this.contributionUuid = this.vc.uuid;
                this.selectedAction = res.revisionAction;
                this.vc.selectedDate = "";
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

                const isCurrentAccountVC = this.currentAccount.accountType === 'VOLUNTARY';
                const isCurrentAccountClosed = this.currentAccount.accountStatus === 'CLOSED';
                const isCurrentAccountStopped = this.currentAccount.accountStatus === 'STOPPED';
                const isCurrentAccountOpened = this.currentAccount.accountStatus === 'OPENED';
                const isVcAmountZero = this.commitment.voluntaryContribution === 0;

                if (isCurrentAccountClosed && isCurrentAccountVC) {
                    // If account is closed AND voluntary, only exclude "start"
                    this.filteredRevisionActions = this.revisionActions.filter(action =>
                        action.value === '' || action.value !== 'start');
                } else if (isCurrentAccountStopped && isCurrentAccountVC) {
                    // If account is stopped AND voluntary, only show "resume" action
                    this.filteredRevisionActions = this.revisionActions.filter(action =>
                        action.value === '' || action.value === 'resume');
                } else if (isCurrentAccountOpened && isCurrentAccountVC) {
                    // If account is opened AND voluntary, only show "amend" or "stop"
                    this.filteredRevisionActions = this.revisionActions.filter(action =>
                        action.value === 'amend' || action.value === 'stop' || action.value === '');
                } else if (isVcAmountZero) {
                    // If no voluntary contribution, allow "" (empty) or "start"
                    this.filteredRevisionActions = this.revisionActions.filter(action =>
                        action.value === '' || action.value === 'start');
                } else {
                    // Otherwise, exclude "start" and "resume" from actions
                    this.filteredRevisionActions = this.revisionActions.filter(action =>
                        action.value !== 'start' && action.value !== 'resume');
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

    nextStep(form: NgForm) {
        const controls = form.form.controls;

        if (this.currentStep === 1) {
            this.currentStep++;

            // Check if account exist
            if (this.currentAccount) {
                this.getCommitment(this.currentAccount.accountUuid);
            } else {
                this.filteredRevisionActions = this.revisionActions.filter(action => action.value === '' || action.value === 'start');
            }
            return;
        }

        if (this.currentStep === 2) {
            // Required fields based on selected action
            const requiredFields = ['selectedDate', 'revisionAction'];

            if (this.selectedAction !== 'stop') {
                requiredFields.push('amount');
            }

            // Track validity
            let hasError = false;

            // Check required fields
            for (const field of requiredFields) {
                const control = controls[field];
                if (!control?.valid) {
                    control.markAsTouched();
                    hasError = true;
                }
            }

            if (hasError) {
                this.sa.promptErrorRequiredField();
                return;
            }

            // Passed all checks
            this.onSaveDraft();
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

    prepareSaveDraft(): UpsertVoluntaryContributionCommand {
        let _model: VoluntaryContribution = {
            ...this.vc,
        } as VoluntaryContribution;

        delete _model.creationTime;
        delete _model.updateTime;
        delete _model.deleted;

        const now = new Date();
        const isoString = now.toISOString();
        _model.requestedDate = isoString.toString();
        _model.revisionAction = this.selectedAction;
        _model.description = this.selectedAction;
        _model.amount = this.vc.amount ? this.vc.amount : 0;
        _model.existingAmount = this.commitment.voluntaryContribution ? this.commitment.voluntaryContribution : 0;
        const formattedDate = `${this.vc.selectedDate}-01`;
        _model.selectedDate = formattedDate;
        _model.fullName = this.userDto.userProfile.fullName;
        _model.icNo = this.userDto.userProfile.icNo;
        _model.militaryNo = this.userDto.userProfile.militaryNo;
        _model.phone = this.userDto.userProfile.phone;
        _model.email = this.userDto.userProfile.email;
        _model.addressFirstLine = this.userDto.userProfile.addressFirstLine;
        _model.addressSecondaryLine = this.userDto.userProfile.addressSecondaryLine;
        _model.city = this.userDto.userProfile.city;
        _model.postcode = this.userDto.userProfile.postcode;
        _model.stateName = this.userDto.userProfile.stateName;
        _model.countryName = this.userDto.userProfile.countryName;
        _model.contributionType = ContributionTypeEnum.Voluntary;
        _model.contributionStatus =
            VoluntaryContribution.ContributionStatusEnum.Drafted;

        if (this.localCs.getContributorAccountFromLS()) {
            _model.contributorAccount = {
                id: this.localCs.getContributorAccountFromLS().id,
            } as ContributorAccount;
        }

        return {contribution: _model};
    }

    async onSaveDraft() {
        this.isSubmitting = true;

        if (this.selectedAction !== 'stop') {
            const amountResult = await this.sa.promptAmountConfirmation("confirm");
            if (!amountResult.isConfirmed) {
                this.isSubmitting = false;
                return; // Exit early if user cancels
            }
        }

        const confirmResult = await this.sa.confirmAction("create");
        if (!confirmResult.isConfirmed) {
            this.isSubmitting = false;
            return;
        }

        const command = this.prepareSaveDraft();
        this.cc.upsertVoluntaryContributionPost(command).subscribe(
            (res) => {
                this.vc = res;
                this.contributionUuid = res.uuid;

                if (this.currentStep !== 3) {
                    this.isSubmitting = false;
                }

                this.currentStep++;
            },
            (error) => {
                this.isSubmitting = false;
            }
        );
    }

    prepareSubmission(): SubmitContributionCommand {
        let _model: SubmitContributionCommand = {
            contributionUuid: this.contributionUuid,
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
                this.cc.submitContributionPost(command).subscribe(
                    (res) => {
                        this.vc = res;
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

    backToMain() {
        this.router.navigateByUrl("/contribution?type=VOLUNTARY");
        this.ls.setItem("noAccountApplySuccess", "true");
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
                missingFields.push(label);
            }
        }
        return missingFields;
    }

    onMyDID() {
        const url = this.router.url;
        const successUrl =
            window.location.origin +
            `/contribution/submission?contributionUuid=${this.vc.uuid}`;
        const errorUrl = window.location.origin + `/contribution?type=VOLUNTARY`;

        console.log(successUrl);
        this.mydid.redirectToMydid(
            MyDidAuthOperation.contribution,
            successUrl,
            errorUrl,
            {
                contributionUuid: this.vc.uuid,
            }
        );
    }

    onSelectedAction() {
        if (this.selectedAction == "stop") {
            this.sa.promptStopActionDisclaimer();
        }
    }

    onInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        const rawValue = input.value;

        // Remove commas and convert to a float
        const numericValue = parseFloat(rawValue.replace(/,/g, ''));

        // Handle NaN (invalid input)
        this.vc.amount = isNaN(numericValue) ? null : numericValue;
    }
}
