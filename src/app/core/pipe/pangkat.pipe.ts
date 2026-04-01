import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'pangkat',
    standalone: true
})
export class PangkatPipe implements PipeTransform {
    transform(value: any): string {
        if (!value) return '';
        // Menukarkan semua underscore (_) kepada space
        return value.toString().replace(/_/g, ' ');
    }
}