import { Injectable } from "@angular/core";
import {
  NgbDateParserFormatter,
  NgbDateStruct,
} from "@ng-bootstrap/ng-bootstrap";

@Injectable()
export class CustomDateParserFormatter extends NgbDateParserFormatter {
  readonly DELIMITER = "-";

  parse(value: string): NgbDateStruct | null {
    if (value) {
      const parts = value.trim().split(this.DELIMITER);
      if (parts.length === 3) {
        return {
          day: +parts[0],
          month: +parts[1],
          year: +parts[2],
        };
      }
    }
    return null;
  }

  format(date: NgbDateStruct | null): string {
    return date
      ? `${("0" + date.day).slice(-2)}${this.DELIMITER}${("0" + date.month).slice(-2)}${this.DELIMITER}${date.year}`
      : "";
  }
}
