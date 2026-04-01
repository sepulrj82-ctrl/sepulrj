import {Component, OnInit, ViewChild} from "@angular/core";
import {DatePipe, NgClass, NgIf} from "@angular/common";
import {FormsModule, NgForm, ReactiveFormsModule} from "@angular/forms";
import {Router, RouterLink} from "@angular/router";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {WithdrawalDeath, WithdrawalHistory, WithdrawalPublicControllerService,} from "@services/gen";
import Swal from "sweetalert2";
import {LangService} from "@services/lang.service";
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;

@Component({
  selector: "app-withdrawal-death-summary",
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    NgIf,
    ReactiveFormsModule,
    RouterLink,
    SpinnerComponent,
    TranslatePipe,
    NgClass,
  ],
  templateUrl: "./withdrawal-death-search.component.html",
  styleUrl: "./withdrawal-death-search.component.scss",
})
export class WithdrawalDeathSearchComponent implements OnInit {
  withdrawalDto: WithdrawalDeath;
  withdrawalList: WithdrawalDeath[];
  withdrawalult: WithdrawalDeath;
  isLoading = false;
  lastSubmissionTime = 0;
  @ViewChild("form") form!: NgForm;

  constructor(
    private router: Router,
    private withdrawalPublicControllerService: WithdrawalPublicControllerService,
    private tl: TranslateService,
    protected langService: LangService,
  ) {}

  ngOnInit() {
    this.initWithdrawal();
  }

  initWithdrawal() {
    this.withdrawalDto = {
      id: 0,
      withdrawalType: EwithdrawalTypeEnum.Death,
    };
  }

  onSubmit() {
    // Client-side throttling: prevent rapid submissions
    const currentTime = Date.now();
    if (currentTime - this.lastSubmissionTime < 2000) {
      Swal.fire("Ralat", "Sila tunggu sebentar sebelum cuba semula", "warning");
      return;
    }

    this.isLoading = true;

    if (!this.form.form.valid) {
      this.form.form.markAllAsTouched();
      Swal.fire("Ralat", "Sila isi semua ruangan yang wajib", "error");
      this.isLoading = false;
      return;
    }

    // Validate IC number format (basic validation)
    const icNo = this.withdrawalDto?.contributorIcNo?.trim();
    const militaryNo = this.withdrawalDto?.contributorMilitaryNo?.trim();

    if (!icNo || !militaryNo) {
      Swal.fire("Ralat", "Sila isi semua ruangan yang wajib", "error");
      this.isLoading = false;
      return;
    }

    // IC number validation: remove dashes and check if 12 digits
    const icNoClean = icNo.replace(/-/g, '');
    if (!/^\d{12}$/.test(icNoClean)) {
      Swal.fire("Ralat", "Format nombor IC tidak sah. Sila masukkan 12 digit.", "error");
      this.isLoading = false;
      return;
    }

    // Update last submission time
    this.lastSubmissionTime = currentTime;

    // Clear previous results
    this.withdrawalult = null;
    this.withdrawalList = null;

    // Call API directly instead of navigating
    this.searchByIcAndMilitary(icNo, militaryNo);
  }

  searchByIcAndMilitary(icNo: string, militaryNo: string) {
    this.withdrawalPublicControllerService
      .getWithdrawalByMilitaryNoAndIcNo3Get(
        icNo,
        militaryNo,
        "body",
        false,
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.withdrawalList = res;

          if (this.withdrawalList && this.withdrawalList.length > 0) {
            this.withdrawalult = this.withdrawalList[0];
          } else {
            this.withdrawalult = null;
            Swal.fire("Makluman", "Tiada rekod dijumpai", "info");
          }

          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
          // Generic error message - don't expose system details
          Swal.fire("Ralat", "Carian gagal. Sila cuba lagi.", "error");
        },
      );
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
        return "dashboard.status.inProcess";
      }
    } else {
      return "dashboard.status.inProcess";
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
      default:
        return "Jenis Pengeluaran Tidak Diketahui";
    }
  }

  back() {
    this.router.navigateByUrl("/withdrawal-submission-beneficiary-menu");
  }
}
