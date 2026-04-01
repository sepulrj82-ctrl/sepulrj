import { Routes } from "@angular/router";

export default [
    { path: '', redirectTo: 'statement-report', pathMatch: 'full' },
    {
        path: '',
        children: [
            {
                path: '',
                loadComponent: () => import('./statement-report.component').then(c => c.StatementReportComponent)
            },
        ]
    },
] as Routes;
