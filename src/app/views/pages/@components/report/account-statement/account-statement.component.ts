import {Component, Input} from '@angular/core';
import {ContributorAccountDto, ScabAccountStatement} from "../../../../../@services/gen";
import {DatePipe, DecimalPipe} from "@angular/common";
import {CustomDatePipe} from "../../../@shared/custom-date-pipe/custom-date.pipe";
import {TranslatePipe} from "@ngx-translate/core";

@Component({
  selector: 'app-account-statement',
  standalone: true,
    imports: [
        DecimalPipe,
        DatePipe,
        CustomDatePipe,
        TranslatePipe
    ],
  templateUrl: './account-statement.component.html',
  styleUrl: './account-statement.component.scss'
})
export class AccountStatementComponent {

  @Input() model: ScabAccountStatement = {};
  @Input() contributorAccount: ContributorAccountDto = {};

  removeLastChar(noAskar: string) {
    if (noAskar) {
      return noAskar.slice(0, -1);  // Remove the last character
    }
    return '';
  }
}
