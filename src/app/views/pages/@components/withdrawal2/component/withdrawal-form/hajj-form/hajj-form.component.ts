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
} from "@angular/common";
import { FormsModule, NgForm } from "@angular/forms";
import Swal from "sweetalert2";
import {
  ContributorControllerService,
  SyncCurrentBalanceDto,
  WithdrawalController2Service,
  WithdrawalEligibilityDto,
} from "../../../../../../../@services/gen";
import { ContributorService } from "../../../../../../../@services/contributor.service";
import { TranslatePipe } from "@ngx-translate/core";
import { LangService } from "../../../../../../../@services/lang.service";
import {
  NgbDateParserFormatter,
  NgbDatepicker,
  NgbDateStruct,
  NgbInputDatepicker,
} from "@ng-bootstrap/ng-bootstrap";
import { CustomDateParserFormatter } from "../../../../../@shared/custom-date-parser-formatter";

@Component({
  selector: "app-hajj-form",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    NgClass,
    DecimalPipe,
    CurrencyPipe,
    DatePipe,
    TranslatePipe,
    NgbDatepicker,
    NgbInputDatepicker,
  ],
  templateUrl: "./hajj-form.component.html",
  providers: [
    { provide: NgbDateParserFormatter, useClass: CustomDateParserFormatter },
  ],
})
export class HajjFormComponent implements OnInit {
  @Input() withdrawalDto: any;
  @Output() formSuccess = new EventEmitter<any>();
  @Output() formFailed = new EventEmitter<void>();
  @ViewChild("form") form!: NgForm;

  maxAmount = 0;
  minAmount = 1;
  openingBalance: SyncCurrentBalanceDto;
  entitlementAmount = 0;
  minDate: string;
  maxDate: string;
  minDateStruct: NgbDateStruct;
  maxDateStruct: NgbDateStruct;
  verifiedDateStruct: NgbDateStruct;

  constructor(
    private withdrawalService: WithdrawalController2Service,
    private contributorControllerService: ContributorControllerService,
    private cs: ContributorService,
    private lang: LangService
  ) {}

  ngOnInit() {
    this.getConfig();
    this.getCalenderConfig();

    this.verifiedDateStruct = this.isoStringToNgbDateStruct(
      this.withdrawalDto.verifiedDate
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
      0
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
        { httpHeaderAccept: "application/json" as any }
      )
      .subscribe((res) => {
        const config = res.find((x) => x.key === "hajj.entitlement.maximum");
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
      });
  }

  onSubmit() {
    console.log(this.form);

    if (!this.form.valid) {
      this.form.form.markAllAsTouched();
      this.formFailed.emit();
      Swal.fire("Ralat", "Sila isi semua ruangan yang wajib", "error");
      return;
    }

    const iso = this.ngbDateStructToMalaysiaISOString(this.verifiedDateStruct);
    this.withdrawalDto.verifiedDate = iso;

    const command = {
      accountNo: this.withdrawalDto.contributorAccount.accountNo,
      verifiedDate: this.withdrawalDto.verifiedDate,
      requestedAmount: this.withdrawalDto.amount,
      withdrawalType: this.withdrawalDto.withdrawalType,
    };

    this.withdrawalService
      .syncWithdrawalEligibilityPost(
        command,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any }
      )
      .subscribe({
        next: (res: WithdrawalEligibilityDto) => {
          if (!res || res.eligible === false) {
            // Array of code descriptions
            const listItems = (res?.eligibilityCodes || [])
              .map(
                (c) => `<li class="text-muted">${this.getCodeDesc(c.code)}</li>`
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
