import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

import {IdleService} from "../../../@services/idle.service";
import {AuthService} from "../../../@services/auth-service";
import {LangService} from "../../../@services/lang.service";
import {LocalStorageService} from "../../../@services/local-storage.service";

@Component({
selector: 'app-sticky-navbar',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  templateUrl: './sticky-navbar.component.html',
  styleUrl: './sticky-navbar.component.scss'
})

export class StickyNavbarComponent {
  typeLogin: any;

  constructor(public router: Router,
     private idleService: IdleService,
     private authService: AuthService,
     private langService: LangService,
     private ls: LocalStorageService,
  ) {
    this.typeLogin = this.authService.getLoginType();

  }

    /**
     * Logout
     */
    onLogout(e: Event) {
        e.preventDefault();
        this.idleService.stopIdle();
        this.ls.clear();
        setTimeout(() => {
            if(this.typeLogin === 'kiosk'){
                this.router.navigate(["/auth/kiosk-login"]);
            }else{
                this.router.navigate(["/auth/login"]);
            }
            
        }, 50);
    }
}
