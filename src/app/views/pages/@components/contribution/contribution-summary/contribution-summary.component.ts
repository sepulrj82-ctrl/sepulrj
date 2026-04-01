import {Component, OnInit} from "@angular/core";
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import {CommonModule, NgClass, NgIf,} from "@angular/common";
import {TranslatePipe} from "@ngx-translate/core";
import {SpinnerComponent} from "../../../@shared/spinner/spinner.component";
import {ActivatedRoute, Router} from "@angular/router";
import {BtnProcessComponent} from "../../../@shared/btn-process/btn-process.component";
import {LangService} from "../../../../../@services/lang.service";
import {NgbTooltipModule} from "@ng-bootstrap/ng-bootstrap";
import {CustomDatePipe} from "../../../@shared/custom-date-pipe/custom-date.pipe";
import html2pdf from 'html2pdf.js';
import {
  AdditionalMembersContribution, Contribution, ContributionControllerService,
  ContributorAccountDto,
  UserDto,
  VoluntaryContribution
} from "../../../../../@services/gen";

@Component({
  selector: "app-contribution-summary",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NgIf,
    TranslatePipe,
    FormsModule,
    SpinnerComponent,
    NgbTooltipModule,
    NgClass,
    CommonModule,
    BtnProcessComponent,
    CustomDatePipe,

  ],
  templateUrl: "./contribution-summary.component.html",
  styleUrl: "./contribution-summary.component.scss"
})
export class ContributionSummaryComponent implements OnInit {
  uuid: string;
  currentStep = 1;
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  isConfirmed = true;
  isConfirmed2 = true;
  userDto: UserDto;
  accountNo: string;
  contributorAccount: ContributorAccountDto;
  contribution: AdditionalMembersContribution | VoluntaryContribution;
  selectedAction = "";

  constructor(
      private router: Router,
      private route: ActivatedRoute,
      private cc: ContributionControllerService,
      public langService: LangService
  ) {
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.uuid = params["uuid"] ? params["uuid"] : null;
      if (this.uuid) {
        this.getContribution();
      } else {
        this.initContribution();
      }
    });
  }

  initContribution() {
    this.contribution = {
      amount: 0.0,
      selectedDate: "",
    } as AdditionalMembersContribution;
  }

  getContribution() {
    this.isLoading = true;
    this.cc.getContributionByUuidGet(this.uuid).subscribe(
        (res) => {
          this.isLoading = false;
          this.contribution = res;
          this.uuid = this.contribution.uuid;
          this.contributorAccount = res.contributorAccount;
          this.selectedAction = res.revisionAction;
        },
        (error) => {
          this.isLoading = false;
        }
    );
  }

  backToMain() {
    const contributionType = this.contribution.contributionType;
    this.router.navigateByUrl("/contribution?type=" + contributionType);
  }

  reApplyContribution() {
    const contributionType = this.contribution.contributionType;
    this.router.navigateByUrl("/contribution/start?type=" + contributionType,
    );
  }

  isContributionDisabled(): boolean {
    if (this.contribution.contributionStatus !== "REJECTED") {
      return true;
    }
    return false;
  }

  downloadPdf(): void {
    const pageElement = document.getElementById('summaryContribution');

    if (!pageElement) {
      console.error('Printable page content not found.');
      return;
    }

    let pageType;
    if (this.contribution.contributionType === "TCA") {
      pageType = "TCA"
    } else {
      pageType = "CARUMAN_SUKARELA"
    }
    const opt = {
      margin:       0.1,             // Page margin in inches
      filename:     this.contribution.referenceNo + '_PERMOHONAN_' + pageType + '.pdf', // PDF filename
      image:        { type: 'jpeg', quality: 0.98 }, // Image format & quality
      html2canvas:  {
        scale: 2,      // High-resolution rendering
        useCORS: true, // Allow Cross-Origin Requests for images
      },
      jsPDF:        { unit: 'in', format: 'a4', orientation: 'portrait' } // PDF settings (A4, portrait)
    };

    html2pdf()
        .set(opt)
        .from(pageElement)
        .save();  // Automatically triggers download
  }



  getDisplayContributionStatus(item: Contribution) {
    switch (item.contributionStatus) {
      case "DRAFTED":
        return "contribution.listing.status.draft";
      case "REJECTED":
        return "contribution.listing.status.fail";
      case "SUCCESS":
        return "contribution.listing.status.success";
      case "SUBMITTED":
        return "contribution.listing.status.pending";
      default:
        return "contribution.listing.status.pending";
    }
  }

  getContributionBadgeClass(item: Contribution): string {
    switch (item.contributionStatus) {
      case "DRAFTED":
        return "mw-color-info";
      case "REJECTED":
        return "mw-color-danger";
      case "SUCCESS":
        return "mw-color-success";
      case "SUBMITTED":
        return "bg-warning text-white";
      default:
        return "bg-warning text-white";
    }
  }
}
