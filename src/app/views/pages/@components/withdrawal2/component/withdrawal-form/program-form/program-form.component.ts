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
  WithdrawalController2Service,
  WithdrawalEligibilityDto,
  ProgramCode,
} from "../../../../../../../@services/gen";
import { TranslatePipe } from "@ngx-translate/core";
import { LangService } from "../../../../../../../@services/lang.service";

@Component({
  selector: "app-program-form",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    NgClass,
    DecimalPipe,
    CurrencyPipe,
    DatePipe,
    TranslatePipe,
    NgForOf,
  ],
  templateUrl: "./program-form.component.html",
})
export class ProgramFormComponent implements OnInit {
  @Input() withdrawalDto: any;
  @Output() formSuccess = new EventEmitter<any>();
  @Output() formFailed = new EventEmitter<void>();
  @ViewChild("form") form!: NgForm;

  programList: ProgramCode[] = [];
  selectedProgramId: any = null;
  entitlementAmount = 0;

  constructor(
    private withdrawalService: WithdrawalController2Service,
    private lang: LangService,
  ) {}

  ngOnInit() {
    this.getPrograms();
    if (this.withdrawalDto?.programId) {
      this.selectedProgramId = this.withdrawalDto.programId;
    }
  }

  getPrograms() {
    this.withdrawalService
      .syncProgramCodeWithdrawal2ListGet()
      .subscribe((res) => {
        this.programList = Array.isArray(res) ? res : [];
        if (this.selectedProgramId) this.onProgramChange();
      });
  }

  onProgramChange() {
    const found = this.programList.find((p) => p.id == this.selectedProgramId);
    if (found) {
      this.entitlementAmount = found.entitledAmount || 0;
      this.withdrawalDto.programId = found.id;
      this.withdrawalDto.amount = this.entitlementAmount;
    } else {
      this.entitlementAmount = 0;
      this.withdrawalDto.programId = null;
      this.withdrawalDto.amount = 0;
    }
  }

  onSubmit() {
    if (!this.form.valid || !this.withdrawalDto.programId) {
      this.form.form.markAllAsTouched();
      this.formFailed.emit();
      Swal.fire("Ralat", "Sila isi semua ruangan yang wajib", "error");
      return;
    }

    if (this.entitlementAmount <= 0) {
      this.formFailed.emit();
      Swal.fire("Ralat", "Amaun tidak sah. Sila periksa semula.", "error");
      return;
    }

    const command = {
      accountNo: this.withdrawalDto.contributorAccount.accountNo,
      programId: this.withdrawalDto.programId,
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
}
