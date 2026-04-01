import { Routes } from '@angular/router';

export default [
    {
        path: '',
        loadComponent: () => import('./faq.component').then(c => c.FaqComponent),
    },
] as Routes;