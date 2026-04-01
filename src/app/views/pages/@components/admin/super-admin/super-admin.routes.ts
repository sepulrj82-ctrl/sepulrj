import { Routes } from '@angular/router';
import { SuperAdminComponent } from './super-admin.component';
import { LcmsSyncComponent } from './lcms-sync/lcms-sync.component';

export const superAdminRoutes: Routes = [
  {
    path: '',
    component: SuperAdminComponent,
    children: [
      {
        path: '',
        redirectTo: 'lcms-sync',
        pathMatch: 'full'
      },
      {
        path: 'lcms-sync',
        component: LcmsSyncComponent,
        data: { title: 'LCMS Sync' }
      }
    ]
  }
];

export default superAdminRoutes;