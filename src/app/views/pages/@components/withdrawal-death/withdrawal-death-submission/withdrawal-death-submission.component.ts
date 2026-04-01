import { Component, Input, OnInit } from "@angular/core";
import { DatePipe } from "@angular/common";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { AuthService } from "@services/auth-service";
import { SweetAlertService } from "@services/sweet-alert.service";
import {
  WithdrawalDeath,
  WithdrawalHistory,
  WithdrawalPublicControllerService,
} from "@services/gen";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import { animate, style, transition, trigger } from "@angular/animations";
import { LangService } from "@services/lang.service";

@Component({
  selector: "app-withdrawal-submission",
  standalone: true,
    imports: [DatePipe, RouterLink, TranslatePipe],
  templateUrl: "./withdrawal-death-submission.component.html",
  styleUrl: "./withdrawal-death-submission.component.scss",
  animations: [
    trigger("fadeSlideIn", [
      transition(":enter", [
        style({ opacity: 0, transform: "translateY(30px)" }),
        animate(
          "700ms cubic-bezier(.5,-0.01,0,1.01)",
          style({ opacity: 1, transform: "none" }),
        ),
      ]),
    ]),
    trigger("pulse", [transition("* => *", [animate("1.5s", style({}))])]),
  ],
})
export class WithdrawalDeathSubmissionComponent implements OnInit {
  @Input() referenceNo = "";
  @Input() withdrawalType = "";
  @Input() amount = 0;
  @Input() submissionDate = new Date();

  withdrawalDto: WithdrawalDeath;
  withdrawalHistory: WithdrawalHistory;

  constructor(
    private router: Router,
    private authService: AuthService,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private withdrawalControllerService: WithdrawalPublicControllerService,
    private tl: TranslateService,
    protected langService: LangService,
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
      .getWithdrawalByUuid3Get(
        idParam,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.withdrawalDto = res;
          this.withdrawalHistory = this.latestHistory;
        },
        (err) => {
          if (err.error.errorCode === "FW000") {
            this.router.navigateByUrl("/");
          }
        },
      );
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
    this.router.navigateByUrl("/withdrawal-submission-beneficiary-menu");
  }

  getDisplayStatus(status) {
    const withdrawalStatus = status;
    if (withdrawalStatus) {
      if (withdrawalStatus === "PAID") {
        return "Dibayar";
      } else if (withdrawalStatus === "SUCCESS") {
        return "Diluluskan - Dalam Proses Bayaran";
      } else if (withdrawalStatus === "REJECTED") {
        return "Tidak Berjaya";
      } else {
        return "Dalam Proses"; // generic status
      }
    } else {
      return "Dalam Proses"; // generic status
    }
  }
}
