import {Component, OnInit} from "@angular/core";
import {CardComponent} from "../../../@shared/card/card/card.component";
import {CardContentComponent} from "../../../@shared/card/card-content/card-content.component";
import {ActivatedRoute, Router} from "@angular/router";
import {AuthService} from "../../../../../@services/auth-service";
import {NgIf, UpperCasePipe} from "@angular/common";
import {SweetAlertService} from "../../../../../@services/sweet-alert.service";
import {LangService} from "../../../../../@services/lang.service";
import {NgbAlert, NgbModal} from "@ng-bootstrap/ng-bootstrap";
import {ContributorService} from "../../../../../@services/contributor.service";
import {ContributionHistoryComponent} from "../contribution-history/contribution-history.component";
import {TranslatePipe} from "@ngx-translate/core";
import {CustomDatePipe} from "../../../@shared/custom-date-pipe/custom-date.pipe";
import {LocalStorageService} from "../../../../../@services/local-storage.service";
import {catchError} from "rxjs/operators";
import {of} from "rxjs";
import {ReactiveFormsModule} from "@angular/forms";
import {environment} from "../../../../../../environments/environment";
import ContributionTypeEnum = VoluntaryContribution.ContributionTypeEnum;
import ContributionStatusEnum = Contribution.ContributionStatusEnum;
import {
  Contribution,
  ContributionControllerService,
  ContributorAccountDto,
  ContributorControllerService,
  MessageTemplateConfigControllerService,
  SyncCommitmentDto, UserControllerService,
  UserDto,
  VoluntaryContribution
} from "../../../../../@services/gen";
import {CurrentUserDto} from "@models/current-user.dto";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";

@Component({
  selector: "app-contribution-main",
  standalone: true,
    imports: [
        CardComponent,
        CardContentComponent,
        ContributionHistoryComponent,
        TranslatePipe,
        UpperCasePipe,
        NgIf,
        CustomDatePipe,
        NgbAlert,
        ReactiveFormsModule,
        BtnSpinnerComponent
    ],
  templateUrl: "./contribution-main.component.html",
  styleUrl: "./contribution-main.component.scss",
})
export class ContributionMainComponent implements OnInit {
  contributionList: Contribution[] = [];
  pageDisplay: { type: Contribution.ContributionTypeEnum; title: string; term: string; } = {type: null, title: "", term: ""};
  userDto: UserDto;
  currentUser: CurrentUserDto;
  isLoading = false;
  minSelectableDate: string;
  accounts: ContributorAccountDto[] = [];
  currentAccount: ContributorAccountDto;
  today : Date;
  effectiveDate: string;
  selectedItem: Contribution;
  noAccountApplySuccess = false;
  commitment: SyncCommitmentDto;
  isBtnDisable : boolean = false
  isProd = environment.production;
  contributionDraft: Contribution;

  constructor(
    private rt: Router,
    private lang: LangService,
    private ls: LocalStorageService,
    private ar: ActivatedRoute,
    private as: AuthService,
    private us: UserControllerService,
    private mtc: MessageTemplateConfigControllerService,
    private cs: ContributorService,
    private cc: ContributorControllerService,
    private ccs: ContributionControllerService) {
    this.ar.queryParams.subscribe((params) => {
      const typeParam = params["type"];

      if (typeParam != null) {
        this.pageDisplay.type = typeParam;
      }
    });
  }

  ngOnInit(): void {
    this.noAccountApplySuccess = this.ls.getItem("noAccountApplySuccess");
    this.initData();
    this.getTerm();

    if (this.cs.getContributorAccountFromLS()) {
      this.checkCurrentStatus();
      this.getAccountList();
      this.getContribution();
    } else {
      this.getShadowAccountSubmission();
    }

    this.getContributionDraft();
  }

  initData() {
    if (this.pageDisplay.type === Contribution.ContributionTypeEnum.Voluntary) {
      this.pageDisplay.type = Contribution.ContributionTypeEnum.Voluntary;
      this.pageDisplay.title = 'contribution.voluntary.title'
    } else {
      this.pageDisplay.type = Contribution.ContributionTypeEnum.Tca;
      this.pageDisplay.title = 'contribution.addMembers.title'
    }
  }

  getTerm() {
    this.isLoading = true;
    let code = "";
    if (this.pageDisplay.type === Contribution.ContributionTypeEnum.Voluntary) {
      code = "contribution.voluntary.term";
    } else {
      code = "contribution.tca.term";
    }

    this.mtc.getMessageTemplateConfigByCodeGet(code).subscribe((res) => {
      if (this.lang.currentLocale == "Malay") {
        this.pageDisplay.term = res?.msgBodyMs;
      } else {
        this.pageDisplay.term = res?.msgBodyEn;
      }

      this.isLoading = false;
    });
  }

  getAccountList() {
    this.userDto = this.as.getUser();
    this.cc.getPagedContributorAccountGet(this.userDto.uuid, "")
        .subscribe((result) => {
          this.accounts = result;
        });
  }

  getContribution() {
    if (this.cs.getContributorAccountFromLS().id) {
      this.ccs.getContributionByTypeGet(
          this.cs.getContributorAccountFromLS().id,
          this.pageDisplay.type)
          .subscribe((res) => {
            if(res != null) {
              this.contributionList = res;
              this.selectedItem = this.contributionList[0];
              this.effectiveDate = this.selectedItem?.selectedDate || "";
              const effective = new Date(this.effectiveDate);
              const eligibleMonth = new Date(effective.getFullYear(), effective.getMonth() + 3, 1);
              // Format as "YYYY-MM"
              const year = eligibleMonth.getFullYear();
              const month = (eligibleMonth.getMonth() + 1).toString().padStart(2, '0');
              this.minSelectableDate = `${year}-${month}`;
            }
          });
    } else {
      this.ccs.getContributionByMilitaryNoGet(
          this.userDto.userProfile.militaryNo,
          this.pageDisplay.type)
          .subscribe((res) => {
            if(res != null) {
              this.contributionList = res;
            }
          });
    }
  }

  getShadowAccountSubmission() {
    this.currentUser = this.as.getCurrentUser();
    this.us.getUserByUuidGet(this.currentUser.uuid)
        .subscribe(
            (res) => {
              this.userDto = res;
              this.ccs.getContributionByMilitaryNoGet(
                  this.userDto.userProfile.militaryNo,
                  this.pageDisplay.type)
                  .subscribe((res) => {
                    if(res != null) {
                      this.contributionList = res;
                      this.selectedItem = this.contributionList[0];
                      this.effectiveDate = this.selectedItem?.selectedDate || "";
                      const effective = new Date(this.effectiveDate);
                      const eligibleMonth = new Date(effective.getFullYear(), effective.getMonth() + 3, 1);
                      // Format as "YYYY-MM"
                      const year = eligibleMonth.getFullYear();
                      const month = (eligibleMonth.getMonth() + 1).toString().padStart(2, '0');
                      this.minSelectableDate = `${year}-${month}`;
                    }
                  });
              this.isLoading = false;
            },
            (error) => {
              console.log(error);
            },
        );
  }

  openFAQ() {
    const faqUrl = this.rt.serializeUrl(
      this.rt.createUrlTree(["/contact-us"]),
    );
    window.open(faqUrl, "_blank");
  }

  startContribution() {
      this.rt.navigateByUrl("/contribution/start?type=" + this.pageDisplay.type);
  }

  disabledApplyContribution(): boolean {

    // Check on cooling period
    const coolingPeriod = new Date(this.effectiveDate);
    coolingPeriod.setMonth(coolingPeriod.getMonth() + 3);
    coolingPeriod.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (coolingPeriod !== null && today < coolingPeriod) {
      return true;
    }

    if (this.contributionList.some((w) => w.contributionStatus === "SUBMITTED")) {
      return true;
    }

    if (this.contributionList.some(c => c.contributionStatus === ContributionStatusEnum.Drafted)) {
      return false;
    }

    if (this.contributionList.some(c =>
        [ContributionStatusEnum.Success, ContributionStatusEnum.Rejected].includes(c.contributionStatus))) {
      return false;
    }

    this.currentAccount = this.cs.getContributorAccountFromLS();
    if (!this.currentAccount || !this.accounts || this.accounts.length === 0) {
      return true;
    }

    const isSingleAccount = this.accounts.length === 1;
    const isCurrentAccountClosed = this.currentAccount.accountStatus === 'CLOSED';
    const isCurrentAccountOpen = this.currentAccount.accountStatus === 'OPENED';
    const isCurrentAccountStopped = this.currentAccount.accountStatus === 'STOPPED';
    const isCurrentAccountVC = this.currentAccount.accountType === 'VOLUNTARY';
    const isCurrentAccountCompulsory = this.currentAccount.accountType === 'COMPULSORY';

    // Enable if COMPULSORY + OPEN
    if (isCurrentAccountCompulsory && isCurrentAccountOpen) {
      return false;
    }

    // Enable if COMPULSORY + OPEN
    if (isCurrentAccountCompulsory && isCurrentAccountOpen) {
      return false;
    }

    // Enable if COMPULSORY + STOPPED
    if (isCurrentAccountCompulsory && isCurrentAccountStopped) {
      return true;
    }

    const accountNoParts = this.currentAccount.accountNo.split('-');
    const currentSuffix = parseInt(accountNoParts[1], 10);
    if (isNaN(currentSuffix)) {
      return true;
    }

    // Sort accounts by suffix number
    const sortedAccounts = [...this.accounts].sort((a, b) => {
      const aSuffix = parseInt(a.accountNo.split('-')[1], 10);
      const bSuffix = parseInt(b.accountNo.split('-')[1], 10);
      return aSuffix - bSuffix;
    });

    const firstAccount = sortedAccounts[0];
    const lastAccount = sortedAccounts[sortedAccounts.length - 1];
    const isFirstAccount = this.currentAccount.accountNo === firstAccount.accountNo;
    const isLastAccount = this.currentAccount.accountNo === lastAccount.accountNo;

    // Disable single account, compulsory and CLOSED
    if (isSingleAccount && isCurrentAccountClosed && isCurrentAccountCompulsory) {
      return true;
    }

    // Enable first account if OPEN
    if (isFirstAccount && isCurrentAccountOpen) {
      return false;
    }

    // Enable last account if VC
    if (isLastAccount && isCurrentAccountVC) {
      return false;
    }

    // Check after successfully submit application for shadow account, disabled button
    this.noAccountApplySuccess = this.ls.getItem("noAccountApplySuccess");
    if (this.noAccountApplySuccess) {
      return true;
    }

    // All others disabled
    return true;
  }

  checkCurrentStatus(): any {
    this.isLoading = true;
    this.currentAccount = this.cs.getContributorAccountFromLS();
    this.cc.syncCommitmentGet(this.currentAccount.accountUuid).subscribe(
        ((res) => {
          this.isLoading = false;
          this.commitment = res;

          // Check if deduction is more or equal than 3 months or less
          const isAllowReviseVC = this.commitment.eligibilityCheck.caExists = true;
          const isAllowReviseTCA = this.commitment.eligibilityCheck.tcaExists = true;

          if (this.pageDisplay.type === 'VOLUNTARY' && isAllowReviseVC) {
            return this.isBtnDisable = false;
          } else if (this.pageDisplay.type === 'TCA' && isAllowReviseTCA) {
            return this.isBtnDisable = false;
          } else {
            return this.isBtnDisable = true;
          }
        }),
        catchError((error) => {
          this.isLoading = false;
          console.error("Error fetching commitment:", error);
          return of(false);
        })
    );
  }

  continueContribution() {
    if (this.disabledApplyContribution()) {
      return;
    } else {
      this.rt.navigateByUrl(
          "/contribution/start?uuid=" +
          this.contributionDraft.uuid +
          "&type=" +
          this.pageDisplay.type,
      );
    }
  }

  getContributionDraft() {
    this.ccs.getDraftedContributionGet(
            this.cs.getContributorAccountFromLS().accountUuid,
            this.pageDisplay.type,
            "body",
            false,
            // bypass the literal-type check
            { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
            (res) => {
              this.contributionDraft = res;
            },
            (error) => {},
        );
  }

  protected readonly ContributionTypeEnum = ContributionTypeEnum;
}
