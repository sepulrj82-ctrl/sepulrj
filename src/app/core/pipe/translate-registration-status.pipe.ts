import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'translateRegistrationStatus',
  standalone: true
})
export class TranslateRegistrationStatusPipe implements PipeTransform {

  private statusTranslations: { [key: string]: string } = {
    'Approved': 'Diluluskan',
    'New': 'Baru',
    'PendingApproval': 'Menunggu Kelulusan',
    'Rejected': 'Ditolak',
  };

  transform(value: string): string {
    return this.statusTranslations[value] || value;
  }
}
