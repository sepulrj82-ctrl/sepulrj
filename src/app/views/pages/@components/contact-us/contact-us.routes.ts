import { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () => import('./contact-us.component').then(c => c.ContactUsComponent),
    },
] as Routes;