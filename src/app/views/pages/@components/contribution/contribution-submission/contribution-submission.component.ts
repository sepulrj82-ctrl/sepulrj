import {Component, Input, OnInit} from "@angular/core";
import {DecimalPipe, NgIf} from "@angular/common";
import {ActivatedRoute, Router} from "@angular/router";
import {AuthService} from "../../../../../@services/auth-service";
import {SweetAlertService} from "../../../../../@services/sweet-alert.service";
import {Contribution, ContributionControllerService, ContributionHistory,} from "../../../../../@services/gen";
import {TranslatePipe} from "@ngx-translate/core";
import {ContributorService} from "../../../../../@services/contributor.service";
import {NgbAlert} from "@ng-bootstrap/ng-bootstrap";
import {CustomDatePipe} from "../../../@shared/custom-date-pipe/custom-date.pipe";

@Component({
  selector: "app-contribution-submission",
  standalone: true,
  imports: [DecimalPipe, TranslatePipe, NgIf, NgbAlert, CustomDatePipe],
  templateUrl: "./contribution-submission.component.html",
  styleUrl: "./contribution-submission.component.scss",
})
export class ContributionSubmissionComponent implements OnInit {
  @Input() contributionDto: Contribution;
  @Input() contributionType = "";
  @Input() amount = 0;
  @Input() submissionDate = new Date();
  contributionHistory: ContributionHistory;

  constructor(
    private router: Router,
    private authService: AuthService,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private cc: ContributionControllerService,
    private cs: ContributorService
  ) {
    this.route.queryParams.subscribe((params) => {
      const contributionUuid = params["contributionUuid"];

      if (contributionUuid != null) {
        this.getContribution(contributionUuid);
      }
    });
  }

  ngOnInit(): void {}

  getContribution(contributionUuid) {
    this.cc
      .getContributionByUuidGet(
        contributionUuid,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any }
      )
      .subscribe((res) => {
        this.contributionDto = res;
        this.contributionHistory = this.latestHistory;
      });
  }

  get latestHistory(): ContributionHistory | undefined {
    const hist = this.contributionDto?.['contributionHistories'];
    if (!hist?.length) {
      return undefined;
    }
    return hist.reduce((latest, current) =>
      new Date(current.creationTime) > new Date(latest.creationTime)
        ? current
        : latest
    );
  }

  backToMain() {
    if (this.contributionDto.contributionType === 'VOLUNTARY') {
      this.router.navigateByUrl("/contribution?type=VOLUNTARY");
    } else {
      this.router.navigateByUrl("/contribution?type=TCA");
    }
  }

}
