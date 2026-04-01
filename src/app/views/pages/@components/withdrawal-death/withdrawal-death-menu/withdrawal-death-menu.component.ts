import {Component, OnInit} from "@angular/core";
import {NgClass, NgForOf, NgStyle} from "@angular/common";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";
import {Router} from "@angular/router";
import {TranslatePipe} from "@ngx-translate/core";

@Component({
  selector: "app-withdrawal-death-menu",
  standalone: true,
  imports: [NgForOf, SpinnerComponent, NgStyle, TranslatePipe, NgClass],
  templateUrl: "./withdrawal-death-menu.component.html",
  styleUrl: "./withdrawal-death-menu.component.scss",
})
export class WithdrawalDeathMenuComponent implements OnInit {
  isLoading = false;
  items = [];

  constructor(private router: Router) {}

  ngOnInit() {
    this.initItem();
  }

  initItem() {
    this.items = [
      {
        title: "withdrawal2.death.menuItem1",
        imageUrl:
          "https://images.unsplash.com/photo-1592326871020-04f58c1a52f3?q=80&w=3277&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal-beneficiary",
      },
      {
        title: "withdrawal2.death.menuItem2",
        imageUrl:
          "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=3540&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal-submission-beneficiary-search",
      },
    ];
  }

  openPage(route) {
    this.router.navigateByUrl(route);
  }

  backToLogin() {
    this.router.navigate(['/auth/login']);
  }
}
