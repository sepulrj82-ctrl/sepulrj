import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  ViewChild,
} from "@angular/core";
import {
  NgIf,
  NgClass,
  DecimalPipe,
  CurrencyPipe,
  DatePipe,
  NgForOf,
} from "@angular/common";
import { FormsModule, NgForm } from "@angular/forms";
import Swal from "sweetalert2";
import {
  ContributorControllerService,
  SyncCurrentBalanceDto,
  WithdrawalController2Service,
  WithdrawalEligibilityDto,
  CommonControllerService,
  UniversityCode,
} from "../../../../../../../@services/gen";
import { ContributorService } from "../../../../../../../@services/contributor.service";
import { TranslatePipe } from "@ngx-translate/core";
import { LangService } from "../../../../../../../@services/lang.service";
import {
  NgbDateParserFormatter,
  NgbDateStruct,
  NgbInputDatepicker,
} from "@ng-bootstrap/ng-bootstrap";
import { CustomDateParserFormatter } from "../../../../../@shared/custom-date-parser-formatter";
import { NgxMaskDirective, provideNgxMask } from "ngx-mask";

@Component({
  selector: "app-education-form",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    NgClass,
    NgForOf,
    DecimalPipe,
    CurrencyPipe,
    DatePipe,
    TranslatePipe,
    NgbInputDatepicker,
    NgxMaskDirective,
  ],
  templateUrl: "./education-form.component.html",
  providers: [
    provideNgxMask(),
    { provide: NgbDateParserFormatter, useClass: CustomDateParserFormatter },
  ],
})
export class EducationFormComponent implements OnInit {
  @Input() withdrawalDto: any;
  @Output() formSuccess = new EventEmitter<any>();
  @Output() formFailed = new EventEmitter<void>();
  @ViewChild("form") form!: NgForm;

  universities: UniversityCode[] = [];
  maxAmount = 0;
  minAmount = 1;
  openingBalance: SyncCurrentBalanceDto;
  entitlementAmount = 0;
  amountDisplay = "";

  minDate;
  maxDate;
  minDateStruct: NgbDateStruct;
  maxDateStruct: NgbDateStruct;
  verifiedDateStruct: NgbDateStruct;

  educationList = [
    { code: "DIPLOMA", description: "Diploma" },
    { code: "DEGREE", description: "Ijazah" },
    { code: "MASTERS", description: "Ijazah Sarjana" },
    { code: "DOCTORATE", description: "PhD" },
  ];

  constructor(
    private withdrawalService: WithdrawalController2Service,
    private contributorControllerService: ContributorControllerService,
    private cs: ContributorService,
    private commonService: CommonControllerService,
    private lang: LangService,
  ) {}

  ngOnInit() {
    if (this.withdrawalDto?.receiptDate) {
      this.withdrawalDto.receiptDate = this.withdrawalDto.receiptDate.substring(
        0,
        10,
      );
    }

    console.log(this.withdrawalDto);
    if (!this.withdrawalDto?.receiptAmount) {
      console.log("211232");
      this.withdrawalDto.receiptAmount = 0;
      this.calculateEntitlement();
    }

    this.getConfig();
    this.getCalenderConfig();
    this.getUniversityList();

    this.verifiedDateStruct = this.isoStringToNgbDateStruct(
      this.withdrawalDto.receiptDate,
    );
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

    this.minDateStruct = {
      day: lastYear.getDate(),
      month: lastYear.getMonth() + 1,
      year: lastYear.getFullYear(),
    };
    this.maxDateStruct = {
      day: today.getDate(),
      month: today.getMonth() + 1,
      year: today.getFullYear(),
    };
  }

  getConfig() {
    this.withdrawalService
      .syncWithdrawalConfigGet(
        null,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe((res) => {
        const config = res.find(
          (x) => x.key === "education.entitlement.maximum",
        );
        if (config) {
          this.maxAmount = +config.value;
          this.getOpeningBalance();
        }
      });
  }

  getOpeningBalance() {
    this.contributorControllerService
      .syncOpeningBalanceGet(this.cs.getContributorAccountFromLS().accountUuid)
      .subscribe((res) => {
        this.openingBalance = res;

        if (this.openingBalance.inServiceAvailableBalance > this.maxAmount) {
          this.entitlementAmount = this.maxAmount;
        } else {
          this.entitlementAmount =
            this.openingBalance.inServiceAvailableBalance;
        }

        this.calculateEntitlement();
      });
  }

  onReceiptAmountChange(value: any) {
    // Remove commas and parse as number
    let cleanValue = value?.toString().replace(/,/g, "");
    this.withdrawalDto.receiptAmount = Number(cleanValue);
    this.calculateEntitlement();
  }

  calculateEntitlement() {
    console.log("receiptAmountStart", this.withdrawalDto.receiptAmount);
    console.log("maxamountStart", this.maxAmount);
    console.log("entitleStart", this.entitlementAmount);

    if (!this.openingBalance) return;

    if (this.withdrawalDto.receiptAmount == 0) {
      this.withdrawalDto.amount = 0;
    } else if (this.withdrawalDto.receiptAmount > this.maxAmount) {
      let minEntitlement = Math.min(this.maxAmount, this.entitlementAmount);
      this.withdrawalDto.amount = minEntitlement;
    } else if (this.withdrawalDto.receiptAmount < this.maxAmount) {
      let minEntitlement = Math.min(
        this.withdrawalDto.receiptAmount,
        this.entitlementAmount,
      );
      this.withdrawalDto.amount = minEntitlement;
    } else {
      this.withdrawalDto.amount = this.withdrawalDto.receiptAmount;
    }

    console.log("receiptAmount", this.withdrawalDto.receiptAmount);
    console.log("maxamount", this.maxAmount);
    console.log("entitle", this.entitlementAmount);
  }

  getUniversityList() {
    this.commonService.getUniversitiesGet().subscribe((res) => {
      this.universities = Array.isArray(res) ? res : res || [];
    });
  }

  onSubmit() {
    if (!this.form.valid) {
      this.form.form.markAllAsTouched();
      this.formFailed.emit();
      Swal.fire("Ralat", "Sila isi semua ruangan yang wajib", "error");
      return;
    }

    const selectedUniversity = this.universities.find(
      (u) => u.id == this.withdrawalDto.university,
    );
    if (selectedUniversity) {
      this.withdrawalDto.universityName = selectedUniversity.description;
      this.withdrawalDto.universityCode = { id: +selectedUniversity.id };
    }

    const iso = this.ngbDateStructToMalaysiaISOString(this.verifiedDateStruct);
    this.withdrawalDto.receiptDate = iso;

    const command = {
      accountNo: this.withdrawalDto.contributorAccount.accountNo,
      receiptDate: this.withdrawalDto.receiptDate,
      requestedAmount: this.withdrawalDto.receiptAmount,
      withdrawalType: this.withdrawalDto.withdrawalType,
    };

    console.log(this.withdrawalDto.withdrawalType);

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
}
