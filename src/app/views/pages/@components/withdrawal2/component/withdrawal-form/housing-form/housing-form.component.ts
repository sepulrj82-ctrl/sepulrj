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
import { CurrencyPipe, NgClass, NgForOf, NgIf } from "@angular/common";
import { FormsModule, NgForm } from "@angular/forms";
import Swal from "sweetalert2";
import {
  BankCode,
  CommonControllerService,
  ContributorControllerService,
  CountryCode,
  StateCode,
  SyncCurrentBalanceDto,
  UserControllerService,
  UserDto,
  WithdrawalController2Service,
  WithdrawalEligibilityDto,
} from "../../../../../../../@services/gen";
import { ContributorService } from "../../../../../../../@services/contributor.service";
import { TranslatePipe } from "@ngx-translate/core";
import { LangService } from "../../../../../../../@services/lang.service";
import { NgxMaskDirective, provideNgxMask } from "ngx-mask";
import {
  NgbDateParserFormatter,
  NgbDateStruct,
  NgbInputDatepicker,
} from "@ng-bootstrap/ng-bootstrap";
import { CustomDateParserFormatter } from "../../../../../@shared/custom-date-parser-formatter";
import { AuthService } from "../../../../../../../@services/auth-service";

@Component({
  selector: "app-housing-form",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    NgClass,
    NgForOf,
    CurrencyPipe,
    TranslatePipe,
    NgxMaskDirective,
    NgbInputDatepicker,
  ],
  providers: [
    provideNgxMask(),
    { provide: NgbDateParserFormatter, useClass: CustomDateParserFormatter },
  ],
  templateUrl: "./housing-form.component.html",
})
export class HousingFormComponent implements OnInit, AfterViewInit {
  @Input() withdrawalDto: any;
  @Output() formSuccess = new EventEmitter<any>();
  @Output() formFailed = new EventEmitter<void>();
  @ViewChild("form") form!: NgForm;

  maxAmount = 0;
  minAmount = 1;
  openingBalance: SyncCurrentBalanceDto;
  entitlementAmount = 0;

  reasonList = [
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

  recipientList = [
    { code: "SELF", description: "Pencarum" },
    { code: "DEVELOPER", description: "Pemaju" },
    { code: "LAWYER", description: "Peguam" },
  ];
  countries: Array<CountryCode> = [];
  states: Array<StateCode> = [];
  banks: Array<BankCode> = [];

  minDateStruct: NgbDateStruct;
  maxDateStruct: NgbDateStruct;
  verifiedDateStruct: NgbDateStruct;

  constructor(
    private withdrawalService: WithdrawalController2Service,
    private contributorControllerService: ContributorControllerService,
    private commonControllerService: CommonControllerService,
    private cs: ContributorService,
    private lang: LangService,
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private cdRef: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.getConfig();
    this.getState();
    this.getCountry();
    this.getBankCodes();
    this.getCalenderConfig();

    this.initBankContributor();

    this.verifiedDateStruct = this.isoStringToNgbDateStruct(
      this.withdrawalDto.agreementDate,
    );
  }

  ngAfterViewInit() {
    this.cdRef.detectChanges();
  }

  userDto: UserDto;

  initBankContributor() {
    this.userDto = this.authService.getUser();
    this.getUserProfile();
  }

  getUserProfile() {
    this.userControllerService.getUserByUuidGet(this.userDto.uuid).subscribe(
      (res) => {
        this.userDto = res;

        console.log(this.withdrawalDto);

        this.onRecipientChange(this.withdrawalDto?.recipient);
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getConfig() {
    this.withdrawalService
      .syncWithdrawalConfigGet(null, "body", false, {
        httpHeaderAccept: "application/json" as any,
      })
      .subscribe((res) => {
        // Robustly handle both array and object result
        const configs = Array.isArray(res) ? res : res || [];
        const config = configs.find(
          (x) => x.key === "housing.entitlement.maximum",
        );
        console.log(config);
        if (config) {
          this.maxAmount = +config.value;

          this.cdRef.detectChanges();

          this.getOpeningBalance();
        }
      });
  }

  isoStringToNgbDateStruct(isoString: string): NgbDateStruct | null {
    if (!isoString) return null;
    const date = new Date(isoString);
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
    };
  }

  ngbDateStructToMalaysiaISOString(dateStruct: NgbDateStruct): string {
    if (!dateStruct) return null;
    const jsDate = new Date(
      dateStruct.year,
      dateStruct.month - 1,
      dateStruct.day,
      0,
      0,
      0,
    );
    const offset = 8 * 60; // Malaysia GMT+8
    const tzDate = new Date(jsDate.getTime() + offset * 60 * 1000);
    const datePart = tzDate.toISOString().slice(0, 10);
    const timePart = tzDate.toISOString().slice(11, 19);
    return `${datePart}T${timePart}.000+08:00`;
  }

  getCalenderConfig() {
    const today = new Date();
    const lastYear = new Date();
    lastYear.setFullYear(today.getFullYear() - 1);

    // this.minDateStruct = {
    //   day: lastYear.getDate(),
    //   month: lastYear.getMonth() + 1,
    //   year: lastYear.getFullYear(),
    // };
    this.minDateStruct = { year: 1995, month: 2, day: 1 };

    this.maxDateStruct = {
      day: today.getDate(),
      month: today.getMonth() + 1,
      year: today.getFullYear(),
    };
  }

  getCountry() {
    this.commonControllerService.getCountriesGet().subscribe(
      (res) => {
        this.countries = res;
      },
      (error) => {
        console.log(error);
      },
    );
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

  getOpeningBalance() {
    this.contributorControllerService
      .syncOpeningBalanceGet(this.cs.getContributorAccountFromLS().accountUuid)
      .subscribe((res) => {
        this.openingBalance = res;

        this.withdrawalDto.currentBalance =
          this.openingBalance.inServiceAvailableBalance;

        if (this.openingBalance.inServiceAvailableBalance > this.maxAmount) {
          this.entitlementAmount = this.maxAmount;
        } else {
          this.entitlementAmount =
            this.openingBalance.inServiceAvailableBalance;
        }

        this.changeAssetPrice();

        this.cdRef.detectChanges();
      });
  }

  changeAssetPrice() {
    const assetPrice = this.withdrawalDto.assetPrice || 0;
    const tenPercentRaw = assetPrice * 0.1;

    // All limits
    const maxAmount = this.maxAmount || 0;
    const openingBalance = this.openingBalance?.inServiceAvailableBalance || 0;

    // Cap 10% at the lowest of all
    const cappedTenPercent = Math.min(tenPercentRaw, maxAmount, openingBalance);

    this.withdrawalDto.priceFromPercentage = assetPrice * 0.1; // Show in the field

    this.withdrawalDto.entitlement = cappedTenPercent; // Set as entitlement
    this.withdrawalDto.amount = cappedTenPercent; // Set as requested amount

    this.cdRef.detectChanges();
  }

  onSubmit() {
    if (!this.form.valid) {
      this.form.form.markAllAsTouched();
      this.formFailed.emit();
      Swal.fire("Ralat", "Sila isi semua ruangan yang wajib", "error");
      return;
    }

    const iso = this.ngbDateStructToMalaysiaISOString(this.verifiedDateStruct);
    this.withdrawalDto.agreementDate = iso;

    const command = {
      accountNo: this.withdrawalDto.contributorAccount.accountNo,
      agreementDate: this.withdrawalDto.agreementDate,
      assetPrice: this.withdrawalDto.assetPrice,
      loanAmount: this.withdrawalDto.loanAmount,
      reason: this.withdrawalDto.reason,
      recipient: this.withdrawalDto.recipient,
      requestedAmount: this.withdrawalDto.amount,
      withdrawalType: this.withdrawalDto.withdrawalType,
    };

    this.withdrawalService
      .syncWithdrawalEligibilityPost(command, "body", false, {
        httpHeaderAccept: "application/json" as any,
      })
      .subscribe({
        next: (res: WithdrawalEligibilityDto) => {
          if (!res || res.eligible === false) {
            const listItems = (res?.eligibilityCodes || [])
              .map(
                (c) =>
                  `<li class="text-muted">${this.getCodeDesc(c.code)}</li>`,
              )
              .join("");

            const customHtml = `
              <div class="bg-danger bg-opacity-10 text-dark rounded-2 p-3">
                <div class="d-flex align-items-start gap-2">
                  <i class='bx bx-error-circle bx-sm text-danger mt-1'></i>
                  <div>
                    <div class="fw-semibold text-danger mb-1">Sila semak maklumat berikut:</div>
                    <ul class="mb-0 ps-3 small">
                      ${listItems || "<li>Tidak layak</li>"}
                    </ul>
                  </div>
                </div>
              </div>
            `;

            Swal.fire({
              icon: "error",
              title: "Tidak Layak",
              html: customHtml,
              confirmButtonText: "Kembali",
              customClass: { popup: "text-start" },
            });

            this.formFailed.emit();
          } else {
            this.formSuccess.emit(this.withdrawalDto);
          }
        },
        error: () => {
          this.formFailed.emit();
          Swal.fire("Ralat", "Tidak dapat menyemak kelayakan", "error");
        },
      });
  }

  getCodeDesc(code) {
    if (code) {
      return this.lang.getLcmsErrorMessage("eligibility." + code);
    } else {
      return "";
    }
  }

  onBankChange() {
    const selectedBank = this.banks.find(
      (bank) => bank.id == this.withdrawalDto.developerBankId,
    );

    if (selectedBank) {
      this.withdrawalDto.developerBankCode = selectedBank.code;
    }
  }

  bankIDTypes: any[] = [
    // { value: "", label: "userProfile.bankInfo.detail.idTypeDefault" },
    // { value: "NRIC", label: "userProfile.bankInfo.detail.idType1" },
    // { value: "MILITARY_NO", label: "userProfile.bankInfo.detail.idType2" },
    // { value: "OLD_IC", label: "userProfile.bankInfo.detail.idType3" },
    // { value: "PASSPORT", label: "userProfile.bankInfo.detail.idType4" },
    { value: "BRN", label: "userProfile.bankInfo.detail.idType5" },
  ];

  onBankIdTypeChangeDeveloper() {
    const selectedIdType = this.withdrawalDto.developerBankIdType;
    if (selectedIdType == 0) {
      this.withdrawalDto.developerBankId = this.withdrawalDto.icNo;
    } else if (selectedIdType == 1) {
      this.withdrawalDto.developerBankId = this.withdrawalDto.militaryNo;
    }
  }

  onBankIdTypeChangeLawyer() {
    const selectedIdType = this.withdrawalDto.lawyerBankIdType;
    if (selectedIdType == 0) {
      this.withdrawalDto.lawyerBankId = this.withdrawalDto.icNo;
    } else if (selectedIdType == 1) {
      this.withdrawalDto.lawyerBankId = this.withdrawalDto.militaryNo;
    }
  }

  onBankIdTypeChangeBank() {
    const selectedIdType = this.withdrawalDto.bankBankIdType;
    if (selectedIdType == 0) {
      this.withdrawalDto.bankBankId = this.withdrawalDto.icNo;
    } else if (selectedIdType == 1) {
      this.withdrawalDto.bankBankId = this.withdrawalDto.militaryNo;
    }
  }

  onRecipientChange(selectedCode: string): void {
    console.log("Recipient changed to:", selectedCode);
    // Add your logic here — e.g., fetch related data, reset fields, etc.

    if (selectedCode == "SELF") {
      console.log(this.userDto.userProfile);

      this.withdrawalDto.bankAccountName =
        this.userDto.userProfile.bankAccountName;
      this.withdrawalDto.bankBankId = this.userDto.userProfile.bankIdNo;
      this.withdrawalDto.bankName = this.userDto.userProfile.bankName;
      this.withdrawalDto.bankBankAccountNo =
        this.userDto.userProfile.bankAccountNo;
      // console.log(this.banks);
      this.withdrawalDto.bankBankCode = this.banks.find(
        (res) => res.id == this.userDto.userProfile.bankId,
      )?.code;
      this.withdrawalDto.bankBankIdType = this.userDto.userProfile.bankIdType;
      this.withdrawalDto.bankAddress1 =
        this.userDto.userProfile.addressFirstLine;
      this.withdrawalDto.bankAddress2 =
        this.userDto.userProfile.addressSecondaryLine;
      this.withdrawalDto.bankCity = this.userDto.userProfile.city;
      this.withdrawalDto.bankPostcode = this.userDto.userProfile.postcode;
      this.withdrawalDto.bankStateCode = this.states.filter(
        (s) => s.id == this.userDto.userProfile.stateId,
      )[0]?.code;
    }
  }
}
