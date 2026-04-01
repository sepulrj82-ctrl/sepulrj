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
  WithdrawalController2Service,
  WithdrawalEligibilityDto,
} from "../../../../../../../@services/gen";
import { ContributorService } from "../../../../../../../@services/contributor.service";
import { TranslatePipe } from "@ngx-translate/core";
import { LangService } from "../../../../../../../@services/lang.service";

@Component({
  selector: "app-voluntary-form",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    NgClass,
    DecimalPipe,
    CurrencyPipe,
    DatePipe,
    TranslatePipe,
  ],
  templateUrl: "./voluntary-form.component.html",
})
export class VoluntaryFormComponent implements OnInit {
  @Input() withdrawalDto: any;
  @Output() formSuccess = new EventEmitter<any>();
  @Output() formFailed = new EventEmitter<void>();
  @ViewChild("form") form!: NgForm;

  minimumAmount = 100;
  currentBalance = 0;

  constructor(
    private withdrawalService: WithdrawalController2Service,
    private contributorControllerService: ContributorControllerService,
    private cs: ContributorService,
    private lang: LangService,
  ) {}

  ngOnInit() {
    this.getConfig();
  }

  getConfig() {
    this.withdrawalService
      .syncWithdrawalConfigGet(null, "body", false, {
        httpHeaderAccept: "application/json" as any,
      })
      .subscribe((res) => {
        const configs = Array.isArray(res) ? res : res || [];
        const config = configs.find(
          (x) => x.key === "voluntary.entitlement.minimum",
        );
        if (config) {
          this.minimumAmount = +config.value;
        }
        this.getCurrentBalance();
      });
  }

  getCurrentBalance() {
    this.contributorControllerService
      .syncCurrentBalanceGet(this.cs.getContributorAccountFromLS().accountUuid)
      .subscribe((res) => {
        this.currentBalance = res?.openingBalance ?? res?.openingBalance ?? 0;
        if (!this.withdrawalDto.amount)
          this.withdrawalDto.amount = this.minimumAmount;
        this.onAmountChange(); // set withdrawalOption accordingly
      });
  }

  isMultipleOf50(amount: number): boolean {
    return amount % 50 === 0;
  }

  isFullAmount(): boolean {
    return this.withdrawalDto.amount == this.currentBalance;
  }

  setFullAmount() {
    this.withdrawalDto.amount = this.currentBalance;
    this.onAmountChange();
  }

  onAmountChange() {
    if (this.withdrawalDto.amount == this.currentBalance) {
      this.withdrawalDto.withdrawalOption = "FULL";
    } else {
      this.withdrawalDto.withdrawalOption = "PARTIAL";
    }
  }

  onSubmit() {
    if (!this.form.valid) {
      this.form.form.markAllAsTouched();
      this.formFailed.emit();
      Swal.fire("Ralat", "Sila isi semua ruangan yang wajib", "error");
      return;
    }

    if (
      this.withdrawalDto.amount < this.minimumAmount ||
      this.withdrawalDto.amount > this.currentBalance
    ) {
      this.formFailed.emit();
      Swal.fire("Ralat", "Amaun tidak sah. Sila periksa semula.", "error");
      return;
    }
    // Only check gandaan 50 if not FULL
    if (
      !this.isFullAmount() &&
      !this.isMultipleOf50(this.withdrawalDto.amount)
    ) {
      this.formFailed.emit();
      Swal.fire("Ralat", "Amaun mesti dalam gandaan RM 100", "error");
      return;
    }

    // withdrawalOption is set by onAmountChange()
    const command = {
      accountNo: this.withdrawalDto.contributorAccount.accountNo,
      requestedAmount: this.withdrawalDto.amount,
      stoppage: this.withdrawalDto.stoppage,
      closure: this.withdrawalDto.closure,
      withdrawalType: this.withdrawalDto.withdrawalType,
      withdrawalOption: this.withdrawalDto.withdrawalOption,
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
}
