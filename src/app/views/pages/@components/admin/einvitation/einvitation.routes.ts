import { Routes } from '@angular/router';
import { EInvitationListComponent } from './einvitation-list.component';
import { EInvitationDetailComponent } from './einvitation-detail.component';


export default [
  { path: '', component: EInvitationListComponent },
  { path: ':id', component: EInvitationDetailComponent },
] as Routes;
