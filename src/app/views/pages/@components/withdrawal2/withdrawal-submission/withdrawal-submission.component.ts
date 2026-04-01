import {Component, Input, OnInit} from "@angular/core";
import {DatePipe, DecimalPipe} from "@angular/common";
import {ActivatedRoute, Router} from "@angular/router";
import {AuthService} from "../../../../../@services/auth-service";
import {SweetAlertService} from "../../../../../@services/sweet-alert.service";
import {
  EducationWithdrawalHistory, Withdrawal,
  WithdrawalController2Service,
  WithdrawalHistory,
} from "../../../../../@services/gen";
import {LangService} from "../../../../../@services/lang.service";
import {LocalStorageService} from "../../../../../@services/local-storage.service";
import {TranslatePipe} from "@ngx-translate/core";
import EwithdrawalTypeEnum = EducationWithdrawalHistory.EwithdrawalTypeEnum;

@Component({
  selector: "app-withdrawal-submission",
  standalone: true,
  imports: [DatePipe, DecimalPipe, TranslatePipe],
  templateUrl: "./withdrawal-submission.component.html",
  styleUrl: "./withdrawal-submission.component.scss",
})
export class WithdrawalSubmissionComponent implements OnInit {
  @Input() referenceNo = "";
  @Input() withdrawalType = "";
  @Input() amount = 0;
  @Input() submissionDate = new Date();

  withdrawalDto: Withdrawal;
  withdrawalHistory: WithdrawalHistory;

  constructor(
    private router: Router,
    private authService: AuthService,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private withdrawalControllerService: WithdrawalController2Service,
    private langService: LangService,
    private ls: LocalStorageService,
  ) {
    this.route.queryParams.subscribe((params) => {
      const idParam = params["withdrawalUuid"];

      if (idParam != null) {
        this.getWithdrawal(idParam);
      }
    });
  }

  ngOnInit(): void {}

  getWithdrawal(idParam) {
    this.withdrawalControllerService
      .getWithdrawalByUuidGet(
        idParam,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe((res) => {
        this.withdrawalDto = res;

        // if (this.withdrawalDto?.withdrawalLatestHistory?.trackerStatus) {
        //   console.log("Success");
        // } else {
        //   this.router.navigateByUrl(
        //     "/withdrawal2/start?id=" + this.withdrawalDto.id + "&type=HAJJ",
        //   );
        //   this.authService.logout();
        //
        //   Swal.fire(
        //     this.langService.getBackendErrorMessage("error"),
        //     "Pencarum tidak padan.",
        //     "error",
        //   );
        //
        //   console.log("Error");
        // }

        this.withdrawalHistory = this.latestHistory;
      });
  }

  get latestHistory(): WithdrawalHistory | undefined {
    const hist = this.withdrawalDto?.withdrawalHistories;
    if (!hist?.length) {
      return undefined;
    }
    return hist.reduce((latest, current) =>
      new Date(current.creationTime) > new Date(latest.creationTime)
        ? current
        : latest,
    );
  }

  back() {
    this.router.navigateByUrl(
      "/withdrawal2?type=" + this.withdrawalDto.withdrawalType,
    );
  }

  getWithdrawalTypeString(withdrawalType: EwithdrawalTypeEnum): string {
    console.log(withdrawalType);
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
}
