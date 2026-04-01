import { Pipe, PipeTransform } from '@angular/core';
import {BankData} from "../dummy-datas/bank.data";

@Pipe({
  name: 'bankName',
  standalone: true
})
export class BankNamePipe implements PipeTransform {

  transform(bankId: number | string): string {
    const bank = BankData.bank.find(b => b.id === +bankId);
    return bank ? bank.name : '-';
  }

}
