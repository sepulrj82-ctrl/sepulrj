import { Pipe, PipeTransform } from '@angular/core';
import { formatDate } from '@angular/common';
import {LangService} from "../../../../@services/lang.service";

@Pipe({
    name: 'customDate',
    pure: false, // required to re-evaluate on locale change
    standalone: true
})
export class CustomDatePipe implements PipeTransform {
    constructor(private langService: LangService) {}

    transform(value: any, format: string = 'MMMM yyyy'): string | null {
        const locale = this.langService.currentLocale === 'Malay' ? 'ms' : 'en';
        return formatDate(value, format, locale);
    }
}
