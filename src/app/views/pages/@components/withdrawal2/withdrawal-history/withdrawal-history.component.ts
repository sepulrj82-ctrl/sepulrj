import {Component, Input, OnInit, TemplateRef, ViewChild,} from "@angular/core";
import {
  CurrencyPipe,
  DatePipe,
  DecimalPipe,
  KeyValuePipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
} from "@angular/common";
import {TranslatePipe} from "@ngx-translate/core";
import {
  BankCode,
  CommonControllerService,
  ContributorControllerService,
  EligibilityCodeDto,
  StateCode,
  SyncPreEligibilityDto,
  Withdrawal,
  WithdrawalController2Service, WithdrawalEOS,
  WithdrawalHistory,
} from "../../../../../@services/gen";
import {LangService} from "../../../../../@services/lang.service";
import {NgbModal} from "@ng-bootstrap/ng-bootstrap";
import {ContributorService} from "../../../../../@services/contributor.service";
import {ActivatedRoute, Router} from "@angular/router";
import {BtnSpinnerComponent} from "../../../@shared/btn-spinner/btn-spinner.component";
import {ReactiveFormsModule} from "@angular/forms";
import {forkJoin} from "rxjs";
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;
import { PdfViewerModule } from "ng2-pdf-viewer";
import { AuthService } from "../../../../../@services/auth-service";



@Component({
  selector: "app-withdrawal-history",
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    NgForOf,
    NgClass,
    NgIf,
    TranslatePipe,
    BtnSpinnerComponent,
    CurrencyPipe,
    KeyValuePipe,
    NgSwitchCase,
    ReactiveFormsModule,
    NgSwitch,
    PdfViewerModule,
  ],
  templateUrl: "./withdrawal-history.component.html",
  styleUrl: "./withdrawal-history.component.scss",
})
export class WithdrawalHistoryComponent implements OnInit {
  @ViewChild("historyDetailModal") historyDetailModal!: TemplateRef<any>;

  @Input() pageDisplay;

  withdrawalList: Array<Withdrawal> = [];

  preEligibilityDto: SyncPreEligibilityDto[];
  codeList: EligibilityCodeDto[] = [];
  states: Array<StateCode> = [];
  banks: Array<BankCode> = [];

  educationList = [
    { code: "DIPLOMA", description: "Diploma" },
    { code: "DEGREE", description: "Ijazah" },
    { code: "MASTERS", description: "Ijazah Sarjana" },
    { code: "DOCTORATE", description: "PhD" },
  ];

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private commonControllerService: CommonControllerService,
    private langService: LangService,
    private withdrawalControllerService: WithdrawalController2Service,
    private modalService: NgbModal,
    private cs: ContributorService,
    private cc: ContributorControllerService,
  ) {
    this.route.queryParams.subscribe((params) => {
      // const typeParam = params["type"];
      //
      // if (typeParam != null) {
      //   this.setPageDisplay(typeParam);
      // }
    });
  }
    isKiosk = false;

  ngOnInit(): void {
    this.isKiosk = this.authService.getLoginType() === 'kiosk';
    this.getErrorCodeList();
    this.checkWithdrawalEligibility();
    this.getWithdrawal();
    this.getState();
    this.getBankCodes();
  }

  toWithdrawalTypeEnum(raw: string): EwithdrawalTypeEnum | undefined {
    return (Object.values(EwithdrawalTypeEnum) as string[]).includes(raw)
      ? (raw as EwithdrawalTypeEnum)
      : undefined;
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

        this.withdrawalList = res.sort(
          (a, b) =>
            new Date(b.creationTime).getTime() -
            new Date(a.creationTime).getTime(),
        );
      });
  }

  getLatestHistory(
    histories?: WithdrawalHistory[],
  ): WithdrawalHistory | undefined {
    return histories && histories.length
      ? histories.reduce((latest, current) =>
          new Date(current.creationTime) > new Date(latest.creationTime)
            ? current
            : latest,
        )
      : undefined;
  }

  viewWithdrawal(id: number) {}

  selectedItem: any;

  ineligibleCodes;

  isReapplying = false;

  openDetailModal(item: any) {
    this.selectedItem = item;
    this.isReapplying = false;

    this.modalService.open(this.historyDetailModal, {
      size: "lg",
      scrollable: true,
      centered: true,
      windowClass: "modal-fade-in",
    });
  }

  reapplyWithdrawal(modal: any) {
    if (this.isReapplying) {
      return;
    }

    this.isReapplying = true;
    this.withdrawalControllerService
      .reapplyWithdrawalPost(
        { withdrawalUuid: this.selectedItem.uuid },
        "body",
        false,
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (newWithdrawal) => {
          modal.close();
          this.router.navigateByUrl(
            "/withdrawal2/start?id=" +
              newWithdrawal.uuid +
              "&type=" +
              newWithdrawal.withdrawalType,
          );
        },
        (error) => {
          this.isReapplying = false;
          console.error("Error reapplying withdrawal:", error);
          alert(error?.error?.message || "Failed to reapply withdrawal. Please try again.");
        }
      );
  }

  checkWithdrawalEligibility() {
    const accountUuid = this.cs.getContributorAccountFromLS().accountUuid;

    forkJoin({
      inService: this.cc.syncInServicePreEligibilityGet(accountUuid),
      hybrid: this.cc.syncHybridServicePreEligibilityGet(accountUuid),
      endService: this.cc.syncEndServicePreEligibilityGet(accountUuid),
    }).subscribe(
      ({ inService, hybrid, endService }) => {
        const combined = [...inService, ...hybrid, ...endService];

        // Get all ineligible types (allowed === false)
        this.preEligibilityDto = combined.filter((x) => x.allowed === false);

        // Collect codes of ineligible types
        this.ineligibleCodes = this.preEligibilityDto.map(
          (x) => x.withdrawalType,
        );
      },
      (error) => {
        console.error("Eligibility check failed", error);
      },
    );
  }

  getErrorCodeList() {
    this.cc.syncPreEligibilityCodeGet().subscribe((res) => {
      this.codeList = res;
    });
  }

  getDisplayStatus(item: any) {
    const withdrawalStatus = item.withdrawalStatus;
    if (withdrawalStatus) {
      if (withdrawalStatus === "PAID") {
        return "dashboard.status.paid";
      } else if (withdrawalStatus === "SUCCESS") {
        return "dashboard.status.success";
      } else if (withdrawalStatus === "REJECTED") {
        return "dashboard.status.rejected";
      } else {
        return "dashboard.status.inProcess"; // generic status
      }
    } else {
      return "dashboard.status.inProcess"; // generic status
    }
  }

  getBadgeClass(item: any): string {
    if (item.withdrawalStatus) {
      if (item.withdrawalStatus === "PAID") {
        return "bg-primary";
      } else if (item.withdrawalStatus === "SUCCESS") {
        return "bg-success";
      } else if (item.withdrawalStatus === "REJECTED") {
        return "bg-danger";
      } else {
        return "bg-warning text-dark";
      }
    } else {
      return "bg-warning text-dark";
    }
  }

  isWithdrawalDisabled(): boolean {
    // 1. Not eligible if preEligibilityDto has items (length > 0)
    let filter = this.preEligibilityDto.filter(
      (x) => x.withdrawalType == this.pageDisplay.type && x.allowed === false,
    );

    if (filter?.length > 0) {
      console.log("Disabled: preEligibilityDto has items");
      return true;
    }
    // 2. Not eligible if withdrawalEntitlement is 0 or undefined/null
    if (!this.pageDisplay?.withdrawalEntitlement) {
      console.log("Disabled: withdrawalEntitlement is 0 or undefined");
      return true;
    }
    // 3. Only allow if status is REJECTED or PAID
    if (
      this.selectedItem.withdrawalStatus ===
      Withdrawal.WithdrawalStatusEnum.InProgress
    ) {
      console.log("Disabled: withdrawalStatus is INPROGRESS");
      return true;
    }

    if (
      this.selectedItem.withdrawalStatus ===
      Withdrawal.WithdrawalStatusEnum.Submitted
    ) {
      console.log("Disabled: withdrawalStatus is SUBMITTED");
      return true;
    }
    // Otherwise, eligible
    console.log("Eligible for withdrawal");
    return false;
  }

  getState() {
    this.commonControllerService.getStatesGet().subscribe(
      (res) => {
        this.states = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getBankCodes() {
    this.commonControllerService.getBanksGet().subscribe(
      (res) => {
        this.banks = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getBankStateDescription(code): string {
    const found = this.states?.find((s) => s.code == code);
    return found?.description || this.selectedItem?.bankStateCode || "-";
  }

  getBankNameDescription(code): string {
    const found = this.banks?.find((b) => b.code == code);
    return found?.description || this.selectedItem?.bankBankCode || "-";
  }

  getWithdrawalTypeString(withdrawalType: EwithdrawalTypeEnum): string {
    switch (withdrawalType) {
      case EwithdrawalTypeEnum.Hajj:
        return "Haji";
      case EwithdrawalTypeEnum.Death:
        return "Kematian";
      case EwithdrawalTypeEnum.Disability:
        return "Hilang Upaya";
      case EwithdrawalTypeEnum.Housing:
        return "Perumahan";
      case EwithdrawalTypeEnum.Education:
        return "Pendidikan";
      case EwithdrawalTypeEnum.Voluntary:
        return "Sukarela";
      case EwithdrawalTypeEnum.FiftyYear:
        return "Umur 50 Tahun";
      case EwithdrawalTypeEnum.Eos:
        return "Tamat Perkhidmatan";
      case EwithdrawalTypeEnum.Dormant:
        return "Tidak Aktif (Dormant)";
      case EwithdrawalTypeEnum.Program:
        return "Program Khas";
      // Add here for other types in your enum
      default:
        return "Jenis Pengeluaran Tidak Diketahui";
    }
  }

  getEducationDescription(code): string {
    const found = this.educationList?.find((s) => s.code == code);
    return found?.description || "-";
  }

  protected readonly Withdrawal = Withdrawal;

    previewUrl: string | null = null;
    isPreviewPdf: boolean = false;

    openDocPreview(url: string, event: Event): void {
        if (!url) return;

        if (!this.isKiosk) {
            window.open(url, '_blank', 'noopener');
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        const lower = url.toLowerCase();
        this.isPreviewPdf = lower.endsWith('.pdf');
        this.previewUrl = url;
    }


    closeDocPreview(): void {
        this.previewUrl = null;
        this.isPreviewPdf = false;
    }

    openDocument(url: string, event: Event): void {
        event.preventDefault();
        if (!url) return;

        this.previewUrl = url;
    }


}
