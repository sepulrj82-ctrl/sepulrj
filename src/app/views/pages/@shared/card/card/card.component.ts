import {AfterContentInit, Component, ContentChild, ElementRef, Input} from '@angular/core';
import {NgClass, NgIf} from "@angular/common";
import {BtnSpinnerComponent} from "../../btn-spinner/btn-spinner.component";
import {CardHeaderComponent} from "../card-header/card-header.component";
import {CardFooterComponent} from "../card-footer/card-footer.component";
import {SpinnerComponent} from "../../spinner/spinner.component";

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [
    NgClass,
    BtnSpinnerComponent,
    NgIf,
    SpinnerComponent
  ],
  templateUrl: './card.component.html',
  styleUrl: './card.component.scss'
})
export class CardComponent implements AfterContentInit {
  @Input() className: string = ''; // Allows custom classes if needed
  @Input() isLoading: boolean = false;

  @ContentChild(CardHeaderComponent) headerComponent!: CardHeaderComponent;
  @ContentChild(CardFooterComponent) footerComponent!: CardFooterComponent;

  hasHeader: boolean = false;
  hasFooter: boolean = false;

  ngAfterContentInit() {
    this.hasHeader = !!this.headerComponent;
    this.hasFooter = !!this.footerComponent;
  }
}
