import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  ViewChild,
} from "@angular/core";
import {
  CommonControllerService,
  ContributorControllerService,
  ProgramCode,
  SyncCurrentBalanceDto,
  UniversityCode,
  WithdrawalConfigDto,
  WithdrawalController2Service,
  WithdrawalEligibilityDto,
  WithdrawalHistory,
} from "../../../../../../@services/gen";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import {
  CurrencyPipe,
  DatePipe,
  DecimalPipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
} from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import Swal from "sweetalert2";
import { LangService } from "../../../../../../@services/lang.service";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { ContributorService } from "../../../../../../@services/contributor.service";
import { Observable } from "rxjs";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { EducationFormComponent } from "./education-form/education-form.component";
import { HajjFormComponent } from "./hajj-form/hajj-form.component";
import EwithdrawalTypeEnum = HajjWithdrawalHistory.EwithdrawalTypeEnum;
import { HajjWithdrawalHistory } from "../../../../../../@services/gen/model/hajjWithdrawalHistory";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";

@Component({
  selector: "app-withdrawal-form",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    ReactiveFormsModule,
    DatePipe,
    TranslatePipe,
    NgClass,
    DecimalPipe,
    CurrencyPipe,
    NgForOf,
    EducationFormComponent,
    HajjFormComponent,
    NgSwitch,
    NgSwitchCase,
    SpinnerComponent,
  ],
  templateUrl: "./withdrawal-form.component.html",
  styleUrl: "./withdrawal-form.component.scss",
})
export class WithdrawalFormComponent implements OnInit, AfterViewInit {
  @Input() withdrawalDto: any;
  @ViewChild("form") form!: NgForm;
  @Output() formSuccess = new EventEmitter<any>();
  @Output() formFailed = new EventEmitter<void>();

  universities: UniversityCode[];

  withdrawalConfig: WithdrawalConfigDto[];
  openingBalance: SyncCurrentBalanceDto;
  currentBalance: SyncCurrentBalanceDto;

  maxAmount = 0;
  minAmount = 0;
  amount = 0;

  //HOUSING
  reasonList: { code: string; description: string }[] = [
    {
      code: "BELI_RUMAH_PEMAJU_PERSEORANGAN",
      description: "Pembelian Rumah daripada Pemaju/Perseorangan",
    },
    { code: "BELI_TANAH", description: "Pembelian Tanah" },
    {
      code: "BINA_RUMAH_TANAH_SENDIRI",
      description: "Pembinaan Rumah di atas Tanah Sendiri",
    },
  ];
  recipientList: { code: string; description: string }[] = [
    { code: "SELF", description: "Pencarum" },
    { code: "DEVELOPER", description: "Pemaju" },
    { code: "LAWYER", description: "Peguam" },
  ];

  programList: ProgramCode[];
  selectedProgram: ProgramCode;

  isloading = false;

  @Input() errors: string[] = [];

  constructor(
    private commonControllerService: CommonControllerService,
    private langService: LangService,
    private withdrawalControllerService: WithdrawalController2Service,
    private modalService: NgbModal,
    private contributorControllerService: ContributorControllerService,
    private cs: ContributorService,
    private sw: SweetAlertService,
    private cdRef: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.getWithdrawalConfig();
    this.getApi();
  }

  ngAfterViewInit() {
    this.cdRef.detectChanges();
  }

  getApi() {
    console.log(this.withdrawalDto);
    if (
      this.withdrawalDto?.withdrawalType == EwithdrawalTypeEnum.Hajj.toString()
    ) {
    } else if (
      this.withdrawalDto?.withdrawalType ==
      EwithdrawalTypeEnum.Education.toString()
    ) {
    } else if (
      this.withdrawalDto?.withdrawalType ==
      EwithdrawalTypeEnum.Housing.toString()
    ) {
    } else if (
      this.withdrawalDto?.withdrawalType ==
      EwithdrawalTypeEnum.Voluntary.toString()
    ) {
    } else if (
      this.withdrawalDto?.withdrawalType ==
      EwithdrawalTypeEnum.FiftyYear.toString()
    ) {
    } else if (
      this.withdrawalDto?.withdrawalType ==
      EwithdrawalTypeEnum.Program.toString()
    ) {
      this.getProgramList();
    } else if (
      this.withdrawalDto?.withdrawalType == EwithdrawalTypeEnum.Eos.toString()
    ) {
    } else if (
      this.withdrawalDto?.withdrawalType ==
      EwithdrawalTypeEnum.Disability.toString()
    ) {
    } else if (
      this.withdrawalDto?.withdrawalType ==
      EwithdrawalTypeEnum.Dormant.toString()
    ) {
    }
  }

  checkWithdrawalEligibility(): Observable<WithdrawalEligibilityDto> {
    const dto = this.withdrawalDto;

    const command = {
      accountNo: dto.contributorAccount.accountNo,
      agreementDate: dto.agreementDate,
      programId: dto.programId,
      receiptDate: dto.receiptDate,
      requestedAmount: dto.amount,
      verifiedDate: dto.verifiedDate,
      withdrawalType: dto.withdrawalType,
    };

    return this.withdrawalControllerService.syncWithdrawalEligibilityPost(
      command,
      "body", // observe
      false, // reportProgress
      { httpHeaderAccept: "application/json" as any },
    );
  }

  onSubmit() {
    console.log("uhuhu");
    if (!this.form.valid) {
      this.form.form.markAllAsTouched();
      this.formFailed.emit();
      this.errorMessage("C000", true);
      return;
    }

    this.checkWithdrawalEligibility().subscribe({
      next: (res) => {
        console.log(res);

        if (!res || res.eligible === false) {
          this.formFailed.emit();
          console.log(res?.eligibilityCodes);
          const reasons =
            res?.eligibilityCodes
              ?.map((code) =>
                this.getCodeDesc(code.code)
                  ? this.getCodeDesc(code.code)
                  : code.description,
              )
              .filter(Boolean) || [];

          const reasonListHtml = reasons
            .map((reason) => `<li class="text-muted">${reason}</li>`)
            .join("");

          const customHtml = `
        <div class="bg-danger bg-opacity-10 text-dark rounded-2 p-3">
          <div class="d-flex align-items-start gap-2">
            <i class='bx bx-error-circle bx-sm text-danger mt-1'></i>
            <div>
              <div class="fw-semibold text-danger mb-2">Sila semak maklumat berikut:</div>
              <ul class="mb-0 ps-3 small">${reasonListHtml}</ul>
            </div>
          </div>
        </div>
      `;

          Swal.fire({
            icon: "error",
            title: "Ralat",
            html: customHtml,
            confirmButtonText: "Kembali",
            customClass: {
              popup: "text-start", // ensures it aligns like your app
            },
          });

          return;
        }

        // Continue with valid submission
        // if (this.withdrawalDto.university) {
        //   const university = this.getUniversityById(
        //     this.withdrawalDto.university,
        //   );
        //   this.withdrawalDto.universityName = university?.description || "";
        //   this.withdrawalDto.universityCode = {
        //     id: +this.withdrawalDto.university,
        //   };
        // }

        this.formSuccess.emit(this.withdrawalDto);
      },
      error: (err) => {
        this.formFailed.emit();
        Swal.fire({
          icon: "error",
          title: "Ralat",
          text: "Tidak dapat menyemak kelayakan. Sila cuba lagi.",
          confirmButtonText: "OK",
        });
        console.error("Eligibility check failed", err);
      },
    });
  }

  protected readonly WithdrawalHistory = WithdrawalHistory;

  errorMessage(errorCode, isModal?) {
    const errorMessage = this.langService.getBackendErrorMessage(errorCode);

    if (isModal) {
      Swal.fire(
        this.langService.getBackendErrorMessage("error"),
        errorMessage,
        "error",
      );
    }

    return errorMessage;
  }

  getWithdrawalConfig() {
    this.isloading = true;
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
        this.isloading = false;
        // this.getMinAmount();
        this.getOpeningBalance();
        this.getCurrentBalance();
      });
  }

  getOpeningBalance() {
    this.contributorControllerService
      .syncOpeningBalanceGet(this.cs.getContributorAccountFromLS().accountUuid)
      .subscribe((res) => {
        this.openingBalance = res;

        this.getMaxAmountByOpeningBalance();

        this.withdrawalDto.currentBalance =
          this.openingBalance.inServiceAvailableBalance;
        this.withdrawalDto.entitlement = 0;
        this.withdrawalDto.priceFromPercentage = 0;
        this.withdrawalDto.assetPrice = 0;

        this.changeAssetPrice();

        this.cdRef.detectChanges();
      });
  }

  getCurrentBalance() {
    this.contributorControllerService
      .syncCurrentBalanceGet(this.cs.getContributorAccountFromLS().accountUuid)
      .subscribe((res) => {
        this.currentBalance = res;

        this.cdRef.detectChanges();
      });
  }

  getMaxAmountByOpeningBalance() {
    let maxAmount = 0;

    if (
      this.withdrawalDto.withdrawalType == EwithdrawalTypeEnum.Hajj.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "hajj.entitlement.maximum",
      );
      maxAmount = +config.value;
    } else if (
      this.withdrawalDto.withdrawalType ==
      EwithdrawalTypeEnum.Education.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "education.entitlement.maximum",
      );
      maxAmount = +config.value;
    } else if (
      this.withdrawalDto.withdrawalType ==
      EwithdrawalTypeEnum.Housing.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "housing.entitlement.maximum",
      );
      maxAmount = +config.value;
    } else if (
      this.withdrawalDto.withdrawalType ==
      EwithdrawalTypeEnum.Housing.toString()
    ) {
      const config: WithdrawalConfigDto = this.withdrawalConfig.find(
        (res) => res.key == "housing.entitlement.maximum",
      );

      maxAmount = +config.value;
    }

    if (this.openingBalance.inServiceAvailableBalance > maxAmount) {
      this.maxAmount = maxAmount;
    } else {
      this.maxAmount = this.openingBalance.inServiceAvailableBalance;
    }

    // this.withdrawalDto.amount = this.maxAmount;

    this.cdRef.detectChanges();
  }

  changeAssetPrice() {
    this.withdrawalDto.entitlement = this.withdrawalDto.assetPrice * 0.1;
    if (this.withdrawalDto.entitlement > this.withdrawalDto.currentBalance) {
      this.withdrawalDto.entitlement =
        this.openingBalance.inServiceAvailableBalance;
    }

    this.withdrawalDto.priceFromPercentage =
      this.withdrawalDto.assetPrice * 0.1;

    console.log("testtsts");
    console.log(this.withdrawalDto.entitlement);
    this.withdrawalDto.amount = this.withdrawalDto.entitlement;
    console.log(this.withdrawalDto.amount);

    this.cdRef.detectChanges();
  }

  //PROGRAM
  getProgramList() {
    this.withdrawalControllerService
      .syncProgramCodeWithdrawal2ListGet()
      .subscribe(
        (res) => {
          this.programList = res;
        },
        (error) => {
          console.log(error);
        },
      );
  }

  onChildSubmit(finalDto: any) {
    this.formSuccess.emit(finalDto);
  }

  onChildFail() {
    this.formFailed.emit();
  }

  getCodeDesc(code) {
    if (code) {
      return this.langService.getLcmsErrorMessage("eligibility." + code);
    } else {
      return "";
    }
  }
}
