import { Routes } from "@angular/router";

export default [
    { path: '', redirectTo: 'unit-trust', pathMatch: 'full' },
    {
        path: '',
        children: [
            {
                path: '',
                loadComponent: () => import('./unit-trust-list/unit-trust-list.component').then(c => c.UnitTrustListComponent)
            },
            {
                path: 'detail',
                loadComponent: () => import('./unit-trust-view/unit-trust-view.component').then(c => c.UnitTrustViewComponent)
            }
        ]
    },
] as Routes;
