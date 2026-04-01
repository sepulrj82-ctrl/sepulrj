import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgForOf, NgIf } from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../@shared/card/card/card.component";
import { CardContentComponent } from "../../@shared/card/card-content/card-content.component";
import { NgbDropdownModule } from "@ng-bootstrap/ng-bootstrap";
import {
  ContributorAccountDto,
  ContributorControllerService,
  ScabAccountStatement,
  UserDto,
} from "../../../../@services/gen";
import { ContributorService } from "../../../../@services/contributor.service";
import { SpinnerComponent } from "../../@shared/spinner/spinner.component";
import { AccountStatementComponent } from "./account-statement/account-statement.component";
import { ExportColumnModalComponent } from "@views/pages/@shared/export-column-modal/export-column-modal.component";
import { ExcelDownloadService } from "@services/excel-download.service";
import { SweetAlertService } from "@services/sweet-alert.service";
import { environment } from "@env/environment";

@Component({
  selector: "app-statement-report",
  standalone: true,
  imports: [
    FormsModule,
    NgForOf,
    TranslatePipe,
    BtnSpinnerComponent,
    CardComponent,
    CardContentComponent,
    NgbDropdownModule,
    SpinnerComponent,
    AccountStatementComponent,
    NgIf,
  ],
  templateUrl: "./statement-report.component.html",
  styleUrl: "./statement-report.component.scss",
})
export class StatementReportComponent implements OnInit {
  isLoading: boolean = false;
  filterYear: number;
  currentYear = new Date().getFullYear();
  years: number[] = [];
  accountStatement: ScabAccountStatement;
  contributorAccount: ContributorAccountDto;

  constructor(
    private contributorControllerService: ContributorControllerService,
    private cs: ContributorService,
    private sw: SweetAlertService,
    private excelDownloadService: ExcelDownloadService,
  ) {}

  ngOnInit() {
    this.filterYear = this.currentYear;
    this.getDateConfig();

    let contributorAccountFromLS = this.cs.getContributorAccountFromLS();
    this.contributorControllerService
      .getContributorAccountGet(null, contributorAccountFromLS.accountNo)
      .subscribe(
        (res) => {
          this.contributorAccount = res;
          this.getStatement(contributorAccountFromLS);
        },
        (error) => {},
      );
  }

  getDateConfig() {
    for (let i = 0; i <= 7; i++) {
      this.years.push(this.currentYear - i);
    }
  }

  onSearch() {
    if (this.isLoading) {
      return;
    }

    this.getStatement(this.cs.getContributorAccountFromLS());
  }

  onReset() {
    this.filterYear = this.currentYear;
    this.getStatement(this.cs.getContributorAccountFromLS());
  }

  getStatement(contributorAccount: ContributorAccountDto) {
    this.isLoading = true;
    this.contributorControllerService
      .getAccountStatementByAccountUuidGet(
        contributorAccount.accountUuid,
        this.filterYear,
      )
      .subscribe(
        (res) => {
          this.accountStatement = res;
          this.isLoading = false;
        },
        (error) => {},
      );
  }

  protected readonly UserDto = UserDto;

  exportPdf(): void {
    if (this.isLoading) {
      return;
    }

    const apiUrl = "/contributor/exportAccountStatementPdf2"; // make sure endpoint is PDF one

    this.isLoading = true;

    const now = new Date();

    // Convert to Malaysia timezone
    const malaysiaTime = new Date(
      now.toLocaleString("en-US", { timeZone: "Asia/Kuala_Lumpur" }),
    );

    // Extract and format parts
    const day = String(malaysiaTime.getDate()).padStart(2, "0");
    const month = String(malaysiaTime.getMonth() + 1).padStart(2, "0");
    const year = malaysiaTime.getFullYear();
    const hours = String(malaysiaTime.getHours()).padStart(2, "0");
    const minutes = String(malaysiaTime.getMinutes()).padStart(2, "0");
    const seconds = String(malaysiaTime.getSeconds()).padStart(2, "0");

    const formattedTime = `${day}-${month}-${year}_${hours}-${minutes}-${seconds}`;

    const filename = `Penyata_LTAT_${this.filterYear}_${formattedTime}.pdf`;

    let command = {
      accountUuid: this.cs.getContributorAccountFromLS().accountUuid,
      year: this.filterYear,
    };

    this.excelDownloadService
      .downloadFilePDF(apiUrl, command, filename)
      .subscribe(
        (blob: Blob) => {
          const isSafari = /^((?!chrome|android).)*safari/i.test(
            navigator.userAgent,
          );
          const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);

          if (isSafari && isIOS) {
            // ✅ Normal browsers: download directly
            const fileURL = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = fileURL;
            a.download = filename.endsWith(".pdf")
              ? filename
              : `${filename}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(fileURL);
          } else {
            // ✅ Normal browsers: download directly
            const fileURL = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = fileURL;
            a.download = filename.endsWith(".pdf")
              ? filename
              : `${filename}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(fileURL);
          }

          this.isLoading = false;
        },
        (error) => {
          this.sw.errorMessage("download");
          this.isLoading = false;
        },
      );
  }
}
