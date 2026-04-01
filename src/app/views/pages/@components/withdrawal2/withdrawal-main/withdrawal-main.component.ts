import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  OnInit,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import { CardComponent } from "../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../@shared/card/card-content/card-content.component";
import { ActivatedRoute, Router, RouterLinkActive } from "@angular/router";
import { AuthService } from "../../../../../@services/auth-service";
import {
  AnnouncementDto,
  ContributorControllerService,
  EligibilityCodeDto,
  MessageTemplateConfigControllerService,
  SyncCurrentBalanceDto,
  SyncPreEligibilityDto,
  UserControllerService,
  UserDto,
  WithdrawalConfigDto,
  WithdrawalController2Service,
  WithdrawalControllerService,
  WithdrawalDocumentDto,
  WithdrawalHistory,
  Withdrawal,
  SyncContributorServiceDto,
} from "../../../../../@services/gen";
import { DatePipe, DecimalPipe, NgForOf, NgIf } from "@angular/common";
import { BtnSpinnerComponent } from "../../../@shared/btn-spinner/btn-spinner.component";
import { SweetAlertService } from "../../../../../@services/sweet-alert.service";
import { LangService } from "../../../../../@services/lang.service";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { ContributorService } from "../../../../../@services/contributor.service";
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;
import { WithdrawalHistoryComponent } from "../withdrawal-history/withdrawal-history.component";
import { forkJoin } from "rxjs";
import { ProfileCheckerService } from "../../../../../@services/profile-checker.service";
import { TranslatePipe } from "@ngx-translate/core";
import PensionStatusEnum = SyncContributorServiceDto.PensionStatusEnum;

@Component({
  selector: "app-withdrawal-main",
  standalone: true,
  imports: [
    CardComponent,
    CardContentComponent,
    DecimalPipe,
    BtnSpinnerComponent,
    RouterLinkActive,
    DatePipe,
    NgIf,
    NgForOf,
    WithdrawalHistoryComponent,
    TranslatePipe,
  ],
  templateUrl: "./withdrawal-main.component.html",
  styleUrl: "./withdrawal-main.component.scss",
})
export class WithdrawalMainComponent implements OnInit, AfterViewInit {
  withdrawalDto: any;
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
  withdrawalDocuments: WithdrawalDocumentDto[];
  openingBalance: SyncCurrentBalanceDto;
  currentBalance: SyncCurrentBalanceDto;

  preEligibilityDto: SyncPreEligibilityDto[];
  codeList: EligibilityCodeDto[] = [];

  isLoading = false;
  isLoadingDocument = false;
  isLoadingOpeningBalance = false;

  draftExists = false;
  draftTimestamp: string | null = null;

  withdrawalConfig: WithdrawalConfigDto[];
  withdrawalList: Array<Withdrawal> = [];

  isPension = false;
  userDto: UserDto;

  withdrawalDraft: Withdrawal;

  @ViewChild("entitledAmountModal") entitledAmountModal!: TemplateRef<any>;
  @ViewChild("documentListModal") documentListModal!: TemplateRef<any>;
  @ViewChild("preeligibilityModal") preeligibilityModal!: TemplateRef<any>;

  constructor(
    private router: Router,
    private authService: AuthService,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private userControllerService: UserControllerService,
    private mtc: MessageTemplateConfigControllerService,
    private lang: LangService,
    private withdrawalControllerService: WithdrawalController2Service,
    private modalService: NgbModal,
    private contributorControllerService: ContributorControllerService,
    private cs: ContributorService,
    private cc: ContributorControllerService,
    private pc: ProfileCheckerService,
    private cdRef: ChangeDetectorRef,
  ) {
    this.route.queryParams.subscribe((params) => {
      const typeParam = params["type"];

      if (typeParam != null) {
        this.setPageDisplay(typeParam);
      }
    });
  }

  ngOnInit() {
    this.pc.triggerProfile();
    this.getUser(this.authService.getUser().uuid);

    this.getWithdrawal();
    this.getWithdrawalDraft();
  }

  ngAfterViewInit() {
    this.cdRef.detectChanges();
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

    this.getWithdrawalConfig();
    this.checkWithdrawalEligibility();
    this.getErrorCodeList();
    this.getTerm();
    this.getDocument();
  }

  getUser(userUuid: string) {
    this.userControllerService.getUserByUuidGet(userUuid).subscribe(
      (res) => {
        this.userDto = res;

        this.getIsPension();
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getIsPension() {
    if (
      this.userDto.userProfile.spensionStatus == PensionStatusEnum.Pensioned
    ) {
      this.isPension = true;
    } else {
      this.isPension = false;
    }

    this.getCurrentBalance();
  }

  toWithdrawalTypeEnum(raw: string): EwithdrawalTypeEnum | undefined {
    return (Object.values(EwithdrawalTypeEnum) as string[]).includes(raw)
      ? (raw as EwithdrawalTypeEnum)
      : undefined;
  }

  // getWithdrawal() {
  //   this.withdrawalControllerService
  //     .getWithdrawalDraftByContributorAccountIdAndWithdrawalTypeGet(
  //       this.cs.getContributorAccountFromLS().id,
  //       this.toWithdrawalTypeEnum(this.pageDisplay.type),
  //       "body",
  //       false,
  //       // bypass the literal-type check
  //       { httpHeaderAccept: "application/json" as any },
  //     )
  //     .subscribe((res) => {
  //       if (res && res?.id > 0) {
  //         this.withdrawalDto = res;
  //         this.draftExists = true;
  //       }
  //     });
  // }

  getCurrentLang() {
    return this.lang.currentLocale;
  }

  getCode() {
    let code = "";

    if (this.pageDisplay.type == EwithdrawalTypeEnum.Hajj.toString()) {
      code = "HAJJ";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Education.toString()
    ) {
      code = "EDUCATION";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      code = "HOUSING";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Voluntary.toString()
    ) {
      code = "VOLUNTARY";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.FiftyYear.toString()
    ) {
      code = "FIFTY_YEAR";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Program.toString()
    ) {
      code = "PROGRAM";
    } else if (this.pageDisplay.type == EwithdrawalTypeEnum.Eos.toString()) {
      code = "EOS";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Disability.toString()
    ) {
      code = "DISABILITY";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Dormant.toString()
    ) {
      code = "DORMANT";
    }

    return code;
  }

  getOpeningBalance() {
    this.isLoadingOpeningBalance = true;

    this.contributorControllerService
      .syncOpeningBalanceGet(this.cs.getContributorAccountFromLS().accountUuid)
      .subscribe((res) => {
        this.openingBalance = res;

        this.getInServiceEntitlement();

        this.isLoadingOpeningBalance = false;

        this.cdRef.detectChanges();
      });
  }

  getCurrentBalance() {
    this.contributorControllerService
      .syncCurrentBalanceGet(this.cs.getContributorAccountFromLS().accountUuid)
      .subscribe((res) => {
        this.currentBalance = res;

        let allBalance =
          res?.ca1Balance +
          res.ca2Balance +
          res.da1Balance +
          res.da2Balance +
          res.ckBalance +
          res.dkBalance;

        // berpencen LLP dapat 22
        // tidak berpenceen dapat 1

        let volBalance =
          res?.ca1Balance + res.ca2Balance + res.da1Balance + res.da2Balance;

        let fivetyBalance =
          res?.ca1Balance + res.ca2Balance + res.da1Balance + res.da2Balance;

        let endBalance = 0;

        if (this.isPension) {
          endBalance =
            res?.ca1Balance + res.ca2Balance + res.da1Balance + res.da2Balance;
        } else {
          endBalance =
            res?.ca1Balance +
            res.ca2Balance +
            res.da1Balance +
            res.da2Balance +
            res.ckBalance +
            res.dkBalance;
        }

        if (this.pageDisplay.type == EwithdrawalTypeEnum.Program.toString()) {
          this.pageDisplay.withdrawalEntitlement =
            this.currentBalance.openingBalance;
        } else if (
          this.pageDisplay.type == EwithdrawalTypeEnum.Voluntary.toString()
        ) {
          this.pageDisplay.withdrawalEntitlement = volBalance;
        } else if (
          this.pageDisplay.type == EwithdrawalTypeEnum.FiftyYear.toString()
        ) {
          this.pageDisplay.withdrawalEntitlement = fivetyBalance;
        } else if (
          this.pageDisplay.type == EwithdrawalTypeEnum.Eos.toString()
        ) {
          this.pageDisplay.withdrawalEntitlement = endBalance;
        } else if (
          this.pageDisplay.type == EwithdrawalTypeEnum.Disability.toString()
        ) {
          this.pageDisplay.withdrawalEntitlement = endBalance;
        } else if (
          this.pageDisplay.type == EwithdrawalTypeEnum.Dormant.toString()
        ) {
          this.pageDisplay.withdrawalEntitlement = endBalance;
        }

        if (this.pageDisplay.type == "VOLUNTARY") {
          this.getEntitleAmountText();
        }
        if (this.pageDisplay.type == "FIFTY_YEAR") {
          this.getEntitleAmountText();
        }

        this.cdRef.detectChanges();
      });
  }

  openEntitledAmountModal() {
    this.modalService.open(this.entitledAmountModal, {
      size: "lg",
      scrollable: true,
      centered: true,
      windowClass: "modal-fade-in", // custom class for modal fade if needed
    });
  }

  getEntitleAmountText() {
    this.isLoading = true;

    let code = "";

    if (this.pageDisplay.type == EwithdrawalTypeEnum.Hajj.toString()) {
      code = "withdrawal.hajj.entitledAmount";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Education.toString()
    ) {
      code = "withdrawal.education.entitledAmount";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      code = "withdrawal.housing.entitledAmount";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Voluntary.toString()
    ) {
      code = "withdrawal.voluntary.entitledAmount";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.FiftyYear.toString()
    ) {
      code = "withdrawal.fiftyYear.entitledAmount";
    } else {
      code = "withdrawal.education.entitledAmount";
    }

    const amount = new Intl.NumberFormat("en-MY", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(this.pageDisplay.withdrawalEntitlement);

    this.mtc.getMessageTemplateConfigByCodeGet(code).subscribe((res) => {
      if (this.getCurrentLang() == "Malay") {
        this.pageDisplay.withdrawalEntitlementHtml = res?.msgBodyMs;
      } else {
        this.pageDisplay.withdrawalEntitlementHtml = res?.msgBodyEn;
      }

      if (this.pageDisplay.withdrawalEntitlementHtml) {
        this.pageDisplay.withdrawalEntitlementHtml =
          this.pageDisplay.withdrawalEntitlementHtml.replace(
            "[amount]",
            amount,
          );
      }

      this.cdRef.detectChanges();

      this.isLoading = false;
    });
    this.isLoading = false;
  }

  getTerm() {
    this.isLoading = true;

    let code = "";

    if (this.pageDisplay.type == EwithdrawalTypeEnum.Hajj.toString()) {
      code = "withdrawal.hajj.term";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Education.toString()
    ) {
      code = "withdrawal.education.term";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      code = "withdrawal.housing.term";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Voluntary.toString()
    ) {
      code = "withdrawal.voluntary.term";
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.FiftyYear.toString()
    ) {
      code = "withdrawal.fiftyYear.term";
    }

    if (code) {
      this.mtc.getMessageTemplateConfigByCodeGet(code).subscribe((res) => {
        if (this.getCurrentLang() == "Malay") {
          this.pageDisplay.term = res?.msgBodyMs;
        } else {
          this.pageDisplay.term = res?.msgBodyEn;
        }

        this.isLoading = false;
      });
    }

    this.isLoading = false;
  }

  getDocument() {
    this.isLoadingDocument = true;
    const code = this.getCode();

    this.withdrawalControllerService
      .syncWithdrawalDocumentGet(
        code, // type
        "body", // observe body
        false, // reportProgress
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (dtos: WithdrawalDocumentDto[]) => {
          this.withdrawalDocuments = dtos.sort((a, b) =>
            a.code.localeCompare(b.code),
          );
          this.isLoadingDocument = false;
        },
        () => (this.isLoadingDocument = false),
      );
  }

  openDocumentListModal() {
    this.modalService.open(this.documentListModal, {
      size: "lg",
      scrollable: true,
      centered: true,
      windowClass: "modal-fade-in", // custom class for modal fade if needed
    });
  }

  openFAQ() {
    // build a router URL tree and serialize to a string
    const faqUrl = this.router.serializeUrl(
      this.router.createUrlTree(["/faq"]),
    );
    // open in a new browser tab
    window.open(faqUrl, "_blank");
  }

  checkWithdrawalEligibility() {
    const accountUuid = this.cs.getContributorAccountFromLS().accountUuid;
    const code = this.getCode();

    forkJoin({
      inService: this.cc.syncInServicePreEligibilityGet(accountUuid),
      hybrid: this.cc.syncHybridServicePreEligibilityGet(accountUuid),
      endService: this.cc.syncEndServicePreEligibilityGet(accountUuid),
    }).subscribe(
      ({ inService, hybrid, endService }) => {
        const combined = [
          ...inService.filter((x) => x.withdrawalType === code),
          ...hybrid.filter((x) => x.withdrawalType === code),
          ...endService.filter((x) => x.withdrawalType === code),
        ];

        this.preEligibilityDto = combined.filter((x) => x.allowed === false);

        this.cdRef.detectChanges();
      },
      (error) => {
        // Optional: handle error here
        console.error("Eligibility check failed", error);
      },
    );
  }

  getErrorCodeList() {
    this.cc.syncPreEligibilityCodeGet().subscribe((res) => {
      this.codeList = res;
    });
  }

  getCodeDesc(code) {
    if (code) {
      let errorStr = this.lang.getLcmsErrorMessage("eligibility." + code);

      if (!errorStr) {
        return this.codeList.find((x) => x.code === code)?.description;
      } else {
        return errorStr;
      }
    } else {
      return "";
    }
  }

  openPreeligibilityModal() {
    this.modalService.open(this.preeligibilityModal, {
      size: "lg",
      scrollable: true,
      centered: true,
      windowClass: "modal-fade-in", // custom class for modal fade if needed
    });
  }

  startWithdrawal() {
    if (this.preEligibilityDto.length > 0) {
      this.openPreeligibilityModal();
    } else if (this.isWithdrawalDisabled()) {
      return;
    } else {
      this.router.navigateByUrl(
        "/withdrawal2/start?type=" + this.pageDisplay.type,
      );
    }
  }

  continueWithdrawal() {
    if (this.preEligibilityDto.length > 0) {
      this.openPreeligibilityModal();
    } else if (this.isWithdrawalDisabled()) {
      return;
    } else {
      this.router.navigateByUrl(
        "/withdrawal2/start?id=" +
          this.withdrawalDraft.uuid +
          "&type=" +
          this.pageDisplay.type,
      );
    }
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

        this.cdRef.detectChanges();
      });
  }

  getInServiceEntitlement() {
    let maxAmount = 0;
    let isInService = false;

    if (this.pageDisplay.type == EwithdrawalTypeEnum.Hajj.toString()) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "hajj.entitlement.maximum",
      );
      maxAmount = +config.value;
      isInService = true;
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Education.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "education.entitlement.maximum",
      );
      maxAmount = +config.value;
      isInService = true;
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "housing.entitlement.maximum",
      );
      maxAmount = +config.value;
      isInService = true;
    } else if (
      this.pageDisplay.type == EwithdrawalTypeEnum.Housing.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "housing.entitlement.maximum",
      );

      maxAmount = +config.value;
      isInService = true;
    }

    if (isInService) {
      if (this.openingBalance.inServiceAvailableBalance > maxAmount) {
        this.pageDisplay.withdrawalEntitlement = maxAmount;
      } else {
        this.pageDisplay.withdrawalEntitlement =
          this.openingBalance.inServiceAvailableBalance;
      }

      if (this.pageDisplay.withdrawalEntitlement < 0) {
        this.pageDisplay.withdrawalEntitlement = 0;
      }

      this.getEntitleAmountText();
    }

    this.cdRef.detectChanges();
  }

  /** Discard the saved draft */
  discardDraft(): void {
    if (confirm("Anda pasti mahu buang draf ini?")) {
      localStorage.removeItem("withdrawalDraft");
      localStorage.removeItem("withdrawalDraftTimestamp");
      this.draftExists = false;
      this.draftTimestamp = null;
    }
  }

  getWithdrawal() {
    this.withdrawalControllerService
      .getWithdrawalByTypeGet(
        this.cs.getContributorAccountFromLS().id,
        this.toWithdrawalTypeEnum(this.pageDisplay.type),
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe((res) => {
        this.withdrawalList = res;

        this.isWithdrawalDisabled();

        this.cdRef.detectChanges();
      });
  }

  getWithdrawalDraft() {
    this.withdrawalControllerService
      .getWithdrawalDraftByContributorUuidGet(
        this.cs.getContributorAccountFromLS().accountUuid,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.withdrawalDraft = res;
        },
        (error) => {},
      );
  }

  isWithdrawalDisabled(): boolean {
    // 1. Not eligible if preEligibilityDto has items (length > 0)
    if (this.preEligibilityDto?.length > 0) return true;

    // 2. Not eligible if withdrawalEntitlement is 0 or undefined/null
    if (!this.pageDisplay?.withdrawalEntitlement) return true;

    // 3. Not eligible if there is any IN_PROGRESS withdrawal
    if (
      this.withdrawalList?.some(
        (w) =>
          w.withdrawalStatus == "IN_PROGRESS" ||
          w.withdrawalStatus == "SUBMITTED",
      )
    )
      return true;

    // Otherwise, eligible
    return false;
  }

  protected readonly EwithdrawalTypeEnum = EwithdrawalTypeEnum;
  protected readonly Withdrawal = Withdrawal;
}
