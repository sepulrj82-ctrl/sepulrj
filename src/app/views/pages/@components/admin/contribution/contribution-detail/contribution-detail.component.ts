import { Component, OnInit } from "@angular/core";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { DecimalPipe, NgClass, NgIf } from "@angular/common"; // Fix NG0303
import { TranslatePipe } from "@ngx-translate/core";
import {
  Contribution,
  ContributionControllerService,
} from "../../../../../../@services/gen";
import { ActivatedRoute, Router } from "@angular/router";
import { LangService } from "../../../../../../@services/lang.service";
import { CustomDatePipe } from "../../../../@shared/custom-date-pipe/custom-date.pipe";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";
import ContributionTypeEnum = Contribution.ContributionTypeEnum;

@Component({
  selector: "app-admin-contribution-detail",
  standalone: true,
  imports: [
    CardComponent,
    CardContentComponent,
    CardFooterComponent,
    CardHeaderComponent,
    TranslatePipe,
    NgClass,
    NgIf, // Selesaikan ralat ngIf kat console
    CustomDatePipe,
    DecimalPipe,
    BtnProcessComponent,
  ],
  templateUrl: "./contribution-detail.component.html",
  styleUrl: "./contribution-detail.component.scss",
})
export class ContributionDetailComponent implements OnInit {
  isLoading = false;
  contribution: any;
  uuid: string;

  constructor(
      private route: ActivatedRoute,
      private router: Router,
      protected langService: LangService,
      private cc: ContributionControllerService,
  ) {
    this.route.queryParams.subscribe((params) => {
      this.uuid = params["uuid"] ? params["uuid"] : null;
      this.getWithdrawal();
    });
  }

  ngOnInit(): void {}

  getWithdrawal() {
    this.isLoading = true;
    this.cc
        .getContributionByUuidGet(
            this.uuid,
            "body",
            false,
            { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
            (res: any) => {
              this.contribution = res;

              // LOGIK BARU: Guna existingAmount yang kita jumpa tadi!
              if (this.contribution?.revisionAction === 'stop') {
                if (res.existingAmount && res.existingAmount !== 0) {
                  this.contribution.amount = res.existingAmount;
                  console.log("Berjaya! Menggunakan existingAmount:", res.existingAmount);
                }
              }
              this.isLoading = false;
            },
            (error) => {
              this.isLoading = false;
            },
        );
  }

  getDisplayStatus(item: any) {
    switch (item.contributionStatus) {
      case "DRAFTED":
        return "contribution.listing.status.draft";
      case "SUBMITTED":
        return "contribution.listing.status.submitted";
      case "IN_PROCESS":
        return "contribution.listing.status.pending";
      case "REJECTED":
        return "contribution.listing.status.fail";
      case "SUCCESS":
        return "contribution.listing.status.success";
      case undefined:
      case null:
      case "":
        return "contribution.listing.status.pending";
      default:
        return "contribution.listing.status.pending";
    }
  }

  getBadgeClass(item: any): string {
    switch (item.contributionStatus) {
      case "DRAFTED":
      case "SUBMITTED":
        return "mw-color-info";
      case "IN_PROGRESS":
        return "bg-warning text-white";
      case "SUCCESS":
        return "mw-color-success";
      case "REJECTED":
        return "mw-color-danger";
      default:
        return "bg-warning text-white";
    }
  }

  getDisplayStatusLcms(item: any): string {
    switch (item) {
      case "ACCEPTED":
        return "admin.contribution.statusLCMS.accepted";
      case "APPROVED":
        return "admin.contribution.statusLCMS.accepted";
      case "REJECTED":
        return "admin.contribution.statusLCMS.rejected";
      case "REQUEST":
      case "REQUESTED":
      case "PROCESSING":
        return "admin.contribution.statusLCMS.requested";
      default:
        return "admin.contribution.statusLCMS.unknown"; // fallback/generic
    }
  }

  getTooltipStatusLcms(item: any): string {
    switch (item) {
      case "ACCEPTED":
        return "admin.contribution.statusLCMS.acceptedTooltip";
      case "APPROVED":
        return "admin.contribution.statusLCMS.acceptedTooltip";
      case "REJECTED":
        return "admin.contribution.statusLCMS.rejectedTooltip";
      case "REQUEST":
      case "REQUESTED":
        return "admin.contribution.statusLCMS.requestedTooltip";
      case "PROCESSING":
        return "admin.contribution.statusLCMS.processingTooltip";
      default:
        return "admin.contribution.statusLCMS.unknownTooltip"; // fallback/generic
    }
  }

  getBadgeClassLcms(item: any): string {
    switch (item) {
      case "ACCEPTED":
      case "APPROVED":
        return "mw-color-success";
      case "REQUEST":
      case "REQUESTED":
        return "mw-color-info";
      case "PROCESSING":
        return "bg-warning text-white";
      case "REJECTED":
        return "mw-color-danger";
      default:
        return "mw-color-danger"; // fallback
    }
  }

  getContributionTypeString(contributionType: ContributionTypeEnum): string {
    switch (contributionType) {
      case ContributionTypeEnum.Tca:
        return "Tambahan Caruman Ahli (TCA)";
      case ContributionTypeEnum.Voluntary:
        return "Caruman Sukarela";
      // Add here for other types in your enum
      default:
        return "Jenis Caruman Tidak Diketahui";
    }
  }

  getRevisionActionString(revisionAction: string): string {
    switch (revisionAction) {
      case "start": return "admin.contribution.detail.revisionActionType.start";
      case "amend": return "admin.contribution.detail.revisionActionType.amend";
      case "stop": return "admin.contribution.detail.revisionActionType.stop";
      case "resume": return "admin.contribution.detail.revisionActionType.resume";
      default: return "admin.contribution.detail.revisionActionType.unknown";
    }
  }

  back() {
    this.router.navigateByUrl("/admin/contribution/list");
  }
}